import { randomUUID } from 'crypto';
import { RequestTracking, Question } from '../../src/models';
import { completionStatus } from '../../src/services/agents/requestCompletion';
import { QuestionGenerationAgent } from '../../src/services/agents/QuestionGenerationAgent';
import { ResearchAgent } from '../../src/services/agents/ResearchAgent';
import { JudgeAgent } from '../../src/services/agents/JudgeAgent';
import { JDAnalysisAgent } from '../../src/services/agents/JDAnalysisAgent';
import { CodingResearchAgent } from '../../src/services/agents/CodingResearchAgent';
import { CodingQuestionGenerationAgent } from '../../src/services/agents/CodingQuestionGenerationAgent';
import { CodingJudgeAgent } from '../../src/services/agents/CodingJudgeAgent';
import { AgentWorker, giveUp } from '../../src/workers/AgentWorker';
import { aiAgentService } from '../../src/services/ai';
import { NonRetryableError } from '../../src/utils/AppError';
import { createResearchComplete } from '../../src/types/messageTypes';
import { connectTestDb, dropTestDb, createRequest, tracking, generation } from '../helpers/db';

const sendMessage = jest.fn();
const receiveMessages = jest.fn();
const deleteMessage = jest.fn();
const retrySoon = jest.fn();
jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({ sendMessage, receiveMessages, deleteMessage, retrySoon }),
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

  it('stops asking the AI once its daily limit is used up, and tells the user why', async () => {
    const { requestId, generationId } = await createRequest(3);
    const synthesize = jest.spyOn(aiAgentService, 'synthesizeQuestions').mockRejectedValue(new NonRetryableError('Daily limit used up', 429));
    receiveMessages.mockResolvedValueOnce([{ ...researchComplete(requestId, generationId, 3), receiveCount: 1 }]);

    const worker = new AgentWorker(new QuestionGenerationAgent(), 'http://localhost/test-queue');
    await (worker as unknown as { pollAndProcess(): Promise<void> }).pollAndProcess();

    expect(synthesize).toHaveBeenCalledTimes(1);
    expect(await generation(generationId)).toMatchObject({ status: 'failed', errorMessage: expect.stringContaining('Daily limit used up') });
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
    expect(retrySoon).toHaveBeenCalledTimes(1);

    receiveMessages.mockResolvedValueOnce(msg(5));
    await poll();
    expect((await tracking(requestId))?.status).toBe('failed');
    expect(retrySoon).toHaveBeenCalledTimes(1);
    expect(deleteMessage).not.toHaveBeenCalled(); // kept in the queue as dead, for inspection
  });

  it.each([
    ['RESEARCH_REQUEST', () => new ResearchAgent()],
    ['RESEARCH_COMPLETE', () => new QuestionGenerationAgent()],
    ['QUESTION_GENERATED', () => new JudgeAgent()],
    ['JD_ANALYSIS_REQUEST', () => new JDAnalysisAgent()],
    ['JD_ANALYSIS_COMPLETE', () => new CodingResearchAgent()],
    ['CODING_RESEARCH_COMPLETE', () => new CodingQuestionGenerationAgent()],
    ['CODING_QUESTION_GENERATED', () => new CodingJudgeAgent()],
  ])('closes the request at once when a %s message cannot be read', async (messageType, agent) => {
    const { requestId, generationId } = await createRequest(1);
    const body = { messageType, requestId, questionId: randomUUID(), payload: null };
    receiveMessages.mockResolvedValueOnce([{ messageId: 'm', receiptHandle: 'r', receiveCount: 1, body }]);

    await (new AgentWorker(agent() as never, 'http://localhost/test-queue') as unknown as { pollAndProcess(): Promise<void> }).pollAndProcess();

    expect(deleteMessage).toHaveBeenCalledTimes(1);
    expect(await generation(generationId)).toMatchObject({ status: 'failed', errorMessage: expect.stringContaining('internal error') });
  });
});

describe('judge decisions and stuck questions are counted once', () => {
  const { recordJudgement, recordQuestionStuck } = require('../../src/services/agents/requestCompletion');

  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('completes the request on the last approval', async () => {
    const { requestId, generationId } = await createRequest(2, { approvedQuestions: 1 });
    await recordJudgement(requestId, 'q2', 1, true);
    expect((await tracking(requestId))?.status).toBe('complete');
    expect((await generation(generationId))?.status).toBe('completed');
  });

  it('fails a run in which no question was approved, so the user can retry it', async () => {
    const { requestId, generationId } = await createRequest(1);
    await recordQuestionStuck(requestId, 'q1');
    expect(await generation(generationId)).toMatchObject({ status: 'failed', errorMessage: expect.stringContaining('No question passed') });
  });

  it('leaves a failed request failed when a late result arrives', async () => {
    const { requestId } = await createRequest(1, { status: 'failed' });
    await recordJudgement(requestId, 'q1', 1, true);
    expect((await tracking(requestId))?.status).toBe('failed');
  });

  it('a redelivered judge message does not finish the request early', async () => {
    const { requestId } = await createRequest(3);
    await recordJudgement(requestId, 'q1', 1, true);
    await recordJudgement(requestId, 'q1', 1, true); // same attempt delivered again
    await recordJudgement(requestId, 'q2', 1, true);
    expect(await tracking(requestId)).toMatchObject({ approvedQuestions: 2, status: 'generating' });

    await recordJudgement(requestId, 'q3', 1, false);
    await recordJudgement(requestId, 'q3', 2, true); // a new attempt is a new decision
    expect(await tracking(requestId)).toMatchObject({ approvedQuestions: 3, rejectedQuestions: 1, status: 'complete' });
  });

  it('a question marked stuck twice counts once', async () => {
    const { requestId } = await createRequest(2);
    await recordQuestionStuck(requestId, 'q1');
    await recordQuestionStuck(requestId, 'q1');
    expect(await tracking(requestId)).toMatchObject({ stuckQuestions: 1, status: 'generating' });
  });
});
