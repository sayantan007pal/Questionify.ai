import { randomUUID } from 'crypto';
import { connectTestDb, dropTestDb, createRequest, tracking } from '../helpers/db';

process.env.SQS_CODING_FEEDBACK_QUEUE_URL = 'http://localhost/test-coding-feedback-queue';

const generateCompletion = jest.fn();
const sendMessage = jest.fn().mockResolvedValue('msg-id');
jest.mock('../../src/providers/llm', () => ({ getLLMProvider: () => ({ generateCompletion }) }));
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => ({ sendMessage }) }));

const { CodingJudgeAgent } = require('../../src/services/agents/CodingJudgeAgent');
const { judge0Service } = require('../../src/services/code/Judge0Service');
const { createCodingQuestionGenerated } = require('../../src/types/messageTypes');

const perfect = { jdAlignment: 95, uniqueness: 95, problemClarity: 95, testCaseQuality: 95, solutionCorrectness: 95, difficultyMatch: 95 };
const code = { c: 'c', cpp: 'cpp', java: 'java', javascript: 'js', python: 'py' };
const question = {
  question_id: 'q1', title: 'Sum', difficulty: 'Easy', slug: 'sum', topic_tags: ['math'], content: 'Add two numbers.',
  constraints: [], testCases: [{ id: 1, input: '1 2', expectedOutput: '3' }, { id: 2, input: '0 1', expectedOutput: '1' }],
  starterCode: code, solutionCode: code, inputFormat: 'a b', outputFormat: 'a+b',
};
const jd = { companies: [], targetRole: 'dev', experienceLevel: 'mid', requiredSkills: ['math'], preferredLanguages: [], problemDomains: [], difficultyLevel: 'auto', questionsCount: 1 };
const research = { existingProblems: [], commonPatterns: [], difficultyBenchmarks: {}, coverageGaps: [], testCaseFormats: [], sources: [], rawContent: '' };
const run = (status: string, extra = {}) => ({ language: 'python', status, ...extra });

describe('coding judge and the reference solution', () => {
  beforeAll(connectTestDb);
  afterAll(dropTestDb);
  beforeEach(() => {
    sendMessage.mockClear();
    generateCompletion.mockResolvedValue({ content: JSON.stringify({ scores: perfect, decision: 'approved' }) });
    jest.spyOn(judge0Service, 'isEnabled').mockReturnValue(true);
  });

  async function judge(results: unknown[]) {
    jest.spyOn(judge0Service, 'executeAllSolutions').mockResolvedValue(results);
    const { requestId, generationId } = await createRequest(1);
    const body = createCodingQuestionGenerated(requestId, generationId, randomUUID(), question, jd, research);
    await new CodingJudgeAgent().processMessage({ messageId: 'm', body });
    return tracking(requestId);
  }

  it('rejects a top-scored question whose solution fails a test, and says which', async () => {
    const t = await judge([run('wrong_answer', { testsRun: 2, expectedOutput: '1', actualOutput: '21' }), run('accepted')]);

    expect(t).toMatchObject({ approvedQuestions: 0, rejectedQuestions: 1 });
    const rejection = sendMessage.mock.calls.find(([url]) => url.includes('coding-feedback'))?.[1];
    expect(rejection.payload.feedback.issues[0]).toMatchObject({
      category: 'solution_error',
      severity: 'high',
      description: 'python solution: wrong_answer on test 2 (expected 1, got 21)',
    });
  });

  it('approves when every run passes or was skipped', async () => {
    const t = await judge([run('accepted'), run('skipped')]);
    expect(t).toMatchObject({ approvedQuestions: 1, rejectedQuestions: 0 });
  });
});
