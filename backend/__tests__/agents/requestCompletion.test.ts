import { randomUUID } from 'crypto';
import { RequestTracking, Question } from '../../src/models';
import { completionStatus } from '../../src/services/agents/requestCompletion';
import { QuestionGenerationAgent } from '../../src/services/agents/QuestionGenerationAgent';
import { AgentWorker, giveUp } from '../../src/workers/AgentWorker';
import { aiAgentService } from '../../src/services/ai';
import { createResearchComplete } from '../../src/types/messageTypes';
import { connectTestDb, dropTestDb, createRequest, tracking, generation } from '../helpers/db';

const sendMessage = jest.fn();
const receiveMessages = jest.fn();
jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({ sendMessage, receiveMessages, deleteMessage: jest.fn() }),
}));

jest.setTimeout(30000);

describe('completionStatus', () => {
  it.each([
    [0, 0, 0, null], // nothing expected yet: never "done"
    [2, 0, 5, null], // still in progress
    [5, 0, 5, 'complete'],
    [4, 1, 5, 'partial'],
    [0, 3, 3, 'partial'],
    [6, 0, 5, 'complete'], // duplicate approval must not break completion
  ])('approved=%i stuck=%i total=%i -> %s', (approved, stuck, total, expected) => {
    expect(completionStatus(approved, stuck, total)).toBe(expected);
  });
});

describe('a request never hangs', () => {
  const question = {
    content: 'Where does the Calvin cycle take place?',
    type: 'mcq' as const,
    difficulty: 'easy' as const,
    concept: 'Calvin cycle',
    explanation: 'In the stroma.',
    options: [{ text: 'Stroma', isCorrect: true }, { text: 'Nucleus', isCorrect: false }],
  };

  const researchComplete = (requestId: string, generationId: string, count: number) => ({
    messageId: 'm1',
    receiptHandle: 'r1',
    body: createResearchComplete(
      requestId,
      generationId,
      { conversationId: 'c1', messages: [], contextConfirmed: true },
      { topic: 'Photosynthesis', useCase: 'Quiz', difficultyLevel: 'easy', outputFormats: ['json'], questionsPerFile: count, questionTypes: ['mcq'] },
      { existingQuestions: [], topicCoverage: {}, difficultyAnalysis: { recommendedDistribution: {}, benchmarks: [] }, sources: [], rawContent: '' }
    ) as unknown as Record<string, unknown>,
  });

  beforeAll(connectTestDb);
  afterAll(dropTestDb);
  beforeEach(() => {
    sendMessage.mockReset().mockResolvedValue('msg-id');
    jest.restoreAllMocks();
  });

  it('marks request and generation failed when no question can be generated', async () => {
    const { requestId, generationId } = await createRequest(1);
    jest.spyOn(aiAgentService, 'synthesizeQuestions').mockRejectedValue(new Error('LLM down'));

    await new QuestionGenerationAgent().processMessage(researchComplete(requestId, generationId, 1));

    expect((await tracking(requestId))?.status).toBe('failed');
    expect((await generation(generationId))?.status).toBe('failed');
  });

  it('completes when the judge approved everything before the generator lowered the total', async () => {
    const { requestId, generationId } = await createRequest(2);
    jest
      .spyOn(aiAgentService, 'synthesizeQuestions')
      .mockResolvedValueOnce({ questions: [question] } as never)
      .mockRejectedValue(new Error('LLM down'));
    // The judge approves the question as soon as it is published, before generation ends
    sendMessage.mockImplementation(async () => {
      await RequestTracking.updateOne({ requestId }, { $inc: { approvedQuestions: 1 } });
      return 'msg-id';
    });

    await new QuestionGenerationAgent().processMessage(researchComplete(requestId, generationId, 2));

    const t = await tracking(requestId);
    expect(t?.totalQuestions).toBe(1);
    expect(t?.status).toBe('complete');
    expect((await generation(generationId))?.status).toBe('completed');
  });

  it('fails the request when a whole-request message fails on its last delivery', async () => {
    const { requestId, generationId } = await createRequest(2);

    await giveUp({ messageId: 'm', receiptHandle: 'r', body: { messageType: 'RESEARCH_REQUEST', requestId } }, new Error('search down'));

    expect((await tracking(requestId))?.status).toBe('failed');
    const g = await generation(generationId);
    expect(g?.status).toBe('failed');
    expect(g?.errorMessage).toContain('search down');
  });

  it('counts a question as stuck when a per-question message fails on its last delivery', async () => {
    const { requestId, generationId } = await createRequest(2, { approvedQuestions: 1 });
    const questionId = randomUUID();
    await Question.create({ generationId, requestId, questionId, status: 'reviewing', order: 0, ...question });

    await giveUp({ messageId: 'm', receiptHandle: 'r', body: { messageType: 'QUESTION_GENERATED', requestId, questionId } }, new Error('judge down'));

    expect((await Question.findOne({ questionId }).lean())?.status).toBe('rejected');
    const t = await tracking(requestId);
    expect(t?.stuckQuestions).toBe(1);
    expect(t?.status).toBe('partial');
    expect((await generation(generationId))?.status).toBe('completed');
  });

  it('only gives up on the last delivery, not on earlier retries', async () => {
    const { requestId } = await createRequest(1);
    const agent = { name: 'Failing', processMessage: jest.fn().mockRejectedValue(new Error('boom')), shutdown: jest.fn() };
    const worker = new AgentWorker(agent as never, 'http://localhost/test-queue');
    const poll = () => (worker as unknown as { pollAndProcess(): Promise<void> }).pollAndProcess();
    const msg = (receiveCount: number) => [{ messageId: 'm', receiptHandle: 'r', receiveCount, body: { messageType: 'RESEARCH_REQUEST', requestId } }];

    receiveMessages.mockResolvedValueOnce(msg(1));
    await poll();
    expect((await tracking(requestId))?.status).toBe('generating');

    receiveMessages.mockResolvedValueOnce(msg(5));
    await poll();
    expect((await tracking(requestId))?.status).toBe('failed');
  });
});

describe('judges use the shared completion check', () => {
  const { JudgeAgent } = require('../../src/services/agents/JudgeAgent');
  const { CodingJudgeAgent } = require('../../src/services/agents/CodingJudgeAgent');
  const judges = [
    ['JudgeAgent', (id: string, ok: boolean) => new JudgeAgent()['updateRequestTracking'](id, ok, 1)],
    ['CodingJudgeAgent', (id: string, ok: boolean) => new CodingJudgeAgent()['updateRequestTracking'](id, ok)],
  ] as const;

  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it.each(judges)('%s completes the request on the last approval', async (_, judge) => {
    const { requestId, generationId } = await createRequest(2, { approvedQuestions: 1 });
    await judge(requestId, true);
    expect((await tracking(requestId))?.status).toBe('complete');
    expect((await generation(generationId))?.status).toBe('completed');
  });

  it.each(judges)('%s leaves a failed request failed when a late result arrives', async (_, judge) => {
    const { requestId } = await createRequest(1, { status: 'failed' });
    await judge(requestId, true);
    expect((await tracking(requestId))?.status).toBe('failed');
  });
});
