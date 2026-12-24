process.env.SQS_CODING_JUDGE_QUEUE_URL = 'http://localhost/test-coding-judge-queue';

import { CodingQuestionGenerationAgent } from '../../src/services/agents/CodingQuestionGenerationAgent';
import { createCodingResearchComplete } from '../../src/types/messageTypes';
import { connectTestDb, dropTestDb, createRequest, tracking } from '../helpers/db';

const generateCompletion = jest.fn();
jest.mock('../../src/providers/llm', () => ({ getLLMProvider: () => ({ generateCompletion }) }));
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => ({ sendMessage: jest.fn().mockResolvedValue('msg-id') }) }));

describe('progress of a coding run', () => {
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('shows problems as they are written, and generation as done only at the end', async () => {
    const { requestId, generationId } = await createRequest(2);
    const code = { c: 'int main(){}', cpp: 'int main(){}', java: 'public class Main{public static void main(String[] a){}}', javascript: 'x', python: 'print(3)' };
    const question = {
      question_id: 'sum-1', slug: 'sum', title: 'Sum', difficulty: 'Easy', content: 'Add two numbers.', topic_tags: ['math'], constraints: [],
      testCases: [{ id: 1, input: '1 2\n', expectedOutput: '3\n' }], starterCode: code, solutionCode: code, inputFormat: 'a b', outputFormat: 'a+b',
    };
    const whileWriting: unknown[] = [];
    generateCompletion.mockImplementation(async () => {
      whileWriting.push((await tracking(requestId))?.stages);
      return { content: JSON.stringify(question) };
    });

    const body = createCodingResearchComplete(
      requestId, generationId,
      { companies: [], targetRole: 'dev', experienceLevel: 'mid', requiredSkills: ['Arrays'], preferredLanguages: [], problemDomains: [], difficultyLevel: 'auto', questionsCount: 2 },
      { existingProblems: [], commonPatterns: [], difficultyBenchmarks: {}, coverageGaps: [], testCaseFormats: [], sources: [], rawContent: '' }
    ) as unknown as Record<string, unknown>;
    await new CodingQuestionGenerationAgent().processMessage({ messageId: 'm', receiptHandle: 'r', body });

    expect(whileWriting).toMatchObject([
      { research: { status: 'completed' }, generation: { status: 'in_progress', generated: 0, totalExpected: 2 } },
      { research: { status: 'completed' }, generation: { status: 'in_progress', generated: 1, totalExpected: 2 } },
    ]);
    expect((await tracking(requestId))?.stages.generation).toMatchObject({ status: 'completed', generated: 2, sentToJudge: 2 });
  });
});
