process.env.SQS_CODING_JUDGE_QUEUE_URL = 'http://localhost/test-coding-judge-queue';

import { randomUUID } from 'crypto';
import { Question, CodingQuestion } from '../../src/models';
import { QuestionGenerationAgent } from '../../src/services/agents/QuestionGenerationAgent';
import { CodingQuestionGenerationAgent } from '../../src/services/agents/CodingQuestionGenerationAgent';
import { createQuestionRejected, createCodingQuestionRejected } from '../../src/types/messageTypes';
import { connectTestDb, dropTestDb, createRequest } from '../helpers/db';

const generateCompletion = jest.fn();
jest.mock('../../src/providers/llm', () => ({ getLLMProvider: () => ({ generateCompletion }) }));
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => ({ sendMessage: jest.fn().mockResolvedValue('msg-id') }) }));

const asMessage = (body: unknown) => ({ messageId: 'm', receiptHandle: 'r', body: body as Record<string, unknown> });

describe('a question rewritten after the judge rejected it', () => {
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('replaces the old answer when the new version is another type', async () => {
    const { requestId, generationId } = await createRequest(1);
    const questionId = randomUUID();
    const old = { content: 'Which one?', type: 'mcq' as const, difficulty: 'easy' as const, concept: 'ATP', explanation: 'E', options: [{ text: 'ATP', isCorrect: true }, { text: 'Water', isCorrect: false }] };
    await Question.create({ generationId, requestId, questionId, status: 'rejected', order: 0, ...old });
    const rewritten = { content: 'Explain why.', type: 'short_answer', difficulty: 'medium', concept: 'Calvin cycle', explanation: 'E2', correctAnswer: 'No ATP.' };
    generateCompletion.mockResolvedValue({ content: JSON.stringify({ questions: [rewritten] }) });

    const score = { requirementsAlignment: 50, researchAccuracy: 50, difficultyMatch: 50, uniqueness: 50, clarityGrammar: 50, industryStandardsComparison: 50, overallScore: 50 };
    const research = { existingQuestions: [], topicCoverage: {}, difficultyAnalysis: { recommendedDistribution: {}, benchmarks: [] }, sources: [], rawContent: '' };
    await new QuestionGenerationAgent().processMessage(asMessage(createQuestionRejected(
      requestId, questionId, 1, generationId, old,
      { issues: [], requiredChanges: [], qualityGaps: [], suggestions: [] }, score,
      { conversationId: 'c1', messages: [], contextConfirmed: true },
      { topic: 'Photosynthesis', useCase: 'Quiz', difficultyLevel: 'easy', outputFormats: ['json'], questionsPerFile: 1, questionTypes: ['mcq'] },
      research
    )));

    expect(await Question.findOne({ questionId }).lean()).toMatchObject({ ...rewritten, options: [] });
  });

  it('saves the new input and output format of a coding problem with its new tests', async () => {
    const { requestId, generationId } = await createRequest(1);
    const questionId = randomUUID();
    const code = { c: 'int main(){}', cpp: 'int main(){}', java: 'public class Main{public static void main(String[] a){}}', javascript: 'x', python: 'print(3)' };
    const old = {
      question_id: 'sum-1', slug: 'sum', title: 'Sum', difficulty: 'Easy' as const, content: 'Add two numbers.', topic_tags: ['math'], constraints: [],
      testCases: [{ id: 1, input: '1 2\n', expectedOutput: '3\n' }], starterCode: code, solutionCode: code, inputFormat: 'a b', outputFormat: 'a+b',
    };
    await CodingQuestion.create({ generationId, requestId, questionId, status: 'rejected', order: 0, ...old });
    const rewritten = { ...old, difficulty: 'Medium', topic_tags: ['arrays'], testCases: [{ id: 1, input: '2\n1 2\n', expectedOutput: '3\n' }], inputFormat: 'n, then n numbers', outputFormat: 'their sum' };
    generateCompletion.mockResolvedValue({ content: JSON.stringify(rewritten) });

    const score = { jdAlignment: 50, uniqueness: 50, problemClarity: 50, testCaseQuality: 50, solutionCorrectness: 50, difficultyMatch: 50, overallScore: 50 };
    await new CodingQuestionGenerationAgent().processMessage(asMessage(createCodingQuestionRejected(
      requestId, questionId, 1, generationId, old, { issues: [], requiredChanges: [], suggestions: [] }, score,
      { companies: [], targetRole: 'dev', experienceLevel: 'mid', requiredSkills: ['Arrays'], preferredLanguages: [], problemDomains: [], difficultyLevel: 'auto', questionsCount: 1 },
      { existingProblems: [], commonPatterns: [], difficultyBenchmarks: {}, coverageGaps: [], testCaseFormats: [], sources: [], rawContent: '' }
    )));

    expect(await CodingQuestion.findOne({ questionId }).lean()).toMatchObject({
      difficulty: 'Medium', topic_tags: ['arrays'], inputFormat: 'n, then n numbers', outputFormat: 'their sum',
    });
  });
});
