import { QuestionGenerationAgent } from '../../src/services/agents/QuestionGenerationAgent';
import { createResearchComplete } from '../../src/types/messageTypes';
import { connectTestDb, dropTestDb, createRequest } from '../helpers/db';

const generateCompletion = jest.fn();
jest.mock('../../src/providers/llm', () => ({ getLLMProvider: () => ({ generateCompletion }) }));
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => ({ sendMessage: jest.fn().mockResolvedValue('msg-id') }) }));

describe('writing a question', () => {
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it("gives the AI the user's own text and what they said in the chat", async () => {
    const { requestId, generationId } = await createRequest(1);
    const question = { content: 'Q?', type: 'short_answer', difficulty: 'easy', concept: 'Calvin cycle', explanation: 'E', correctAnswer: 'A' };
    generateCompletion.mockResolvedValue({ content: JSON.stringify({ questions: [question] }) });

    const body = createResearchComplete(
      requestId,
      generationId,
      { conversationId: 'c1', messages: [{ role: 'user', content: 'For first year nursing students', timestamp: new Date().toISOString() }], contextConfirmed: true },
      { topic: 'Photosynthesis', useCase: 'Quiz', difficultyLevel: 'easy', outputFormats: ['json'], questionsPerFile: 1, questionTypes: ['short_answer'] },
      { existingQuestions: [], topicCoverage: {}, difficultyAnalysis: { recommendedDistribution: {}, benchmarks: [] }, sources: [], rawContent: '' }
    ) as unknown as Record<string, unknown>;
    await new QuestionGenerationAgent().processMessage({ messageId: 'm', receiptHandle: 'r', body });

    const prompt = generateCompletion.mock.calls[0][0];
    expect(prompt).toContain('Photosynthesis converts light energy into chemical energy in plants and algae.'); // the source text saved by createRequest
    expect(prompt).toContain('user: For first year nursing students');
  });
});
