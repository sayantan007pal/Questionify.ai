import { randomUUID } from 'crypto';
import { CodingJudgeFeedbackSchema } from '../../src/types/codingQuestionTypes';
import { JudgeFeedbackSchema } from '../../src/types/messageTypes';
import { CodingQuestionGenerationAgent } from '../../src/services/agents/CodingQuestionGenerationAgent';
import { connectTestDb, dropTestDb, createRequest, tracking } from '../helpers/db';

jest.mock('../../src/providers/llm', () => ({ getLLMProvider: () => ({ generateCompletion: jest.fn() }) }));
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => ({ sendMessage: jest.fn() }) }));

describe('judge feedback written by the model', () => {
  // Seen in a real run: the coding judge labelled an issue 'uniqueness', and the whole rejection was dropped
  it('keeps an issue whose label is not one we know', () => {
    const issue = { category: 'uniqueness', description: 'Too close to a known problem', severity: 'critical' };
    const coding = CodingJudgeFeedbackSchema.parse({ issues: [issue], requiredChanges: [], suggestions: [] });
    expect(coding.issues[0]).toEqual({ category: 'format_issue', description: 'Too close to a known problem', severity: 'medium' });

    const text = JudgeFeedbackSchema.safeParse({ issues: [issue], requiredChanges: [], qualityGaps: [], suggestions: [] });
    expect(text.success && text.data.issues[0].description).toBe('Too close to a known problem');
  });
});

describe('a rejection message that cannot be read', () => {
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('counts the question as stuck, so the request still finishes', async () => {
    const { requestId } = await createRequest(1);
    const agent = new CodingQuestionGenerationAgent() as unknown as { handleQuestionRejected(m: unknown): Promise<void> };

    await agent.handleQuestionRejected({ body: { messageType: 'CODING_QUESTION_REJECTED', requestId, questionId: randomUUID() } });

    expect(await tracking(requestId)).toMatchObject({ stuckQuestions: 1, status: 'partial' });
  });
});
