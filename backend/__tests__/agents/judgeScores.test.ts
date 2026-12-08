import { requireScores } from '../../src/services/agents/judgeScores';
import { JudgeAgent } from '../../src/services/agents/JudgeAgent';
import { CodingJudgeAgent } from '../../src/services/agents/CodingJudgeAgent';

const generateCompletion = jest.fn();
jest.mock('../../src/providers/llm', () => ({ getLLMProvider: () => ({ generateCompletion }) }));

const KEYS = ['a', 'b'] as const;

describe('requireScores', () => {
  it('returns the scores, clamped to 0-100', () => {
    expect(requireScores({ a: 90, b: '105' }, KEYS)).toEqual({ a: 90, b: 100 });
  });

  it('throws instead of guessing when a score is missing', () => {
    expect(() => requireScores({ a: 90 }, KEYS)).toThrow('missing scores: b');
    expect(() => requireScores(undefined, KEYS)).toThrow('missing scores: a, b');
    expect(() => requireScores({ a: 'high', b: 50 }, KEYS)).toThrow('missing scores: a');
  });
});

describe('judges never invent scores', () => {
  const question = { content: 'Q?', type: 'mcq', difficulty: 'easy', concept: 'c', options: [] };
  const requirements = { topic: 't', useCase: 'u', difficultyLevel: 'easy', outputFormats: [], questionsPerFile: 1, questionTypes: ['mcq'] };
  const research = { existingQuestions: [], topicCoverage: {}, difficultyAnalysis: { recommendedDistribution: {}, benchmarks: [] }, sources: [], rawContent: '' };
  const evaluateText = () =>
    (new JudgeAgent() as unknown as { evaluateQuestion(...a: unknown[]): Promise<unknown> }).evaluateQuestion(question, requirements, research);

  const codingQuestion = { title: 't', difficulty: 'Easy', topic_tags: [], content: 'c', constraints: [], testCases: [], starterCode: {}, solutionCode: {}, inputFormat: '', outputFormat: '' };
  const evaluateCoding = () =>
    (new CodingJudgeAgent() as unknown as { evaluateQuestion(...a: unknown[]): Promise<unknown> }).evaluateQuestion(
      codingQuestion, { targetRole: 'dev', experienceLevel: 'mid', requiredSkills: ['arrays'], problemDomains: [], difficultyLevel: 'auto', questionsCount: 1 }, { existingProblems: [] }, 0
    );

  beforeEach(() => generateCompletion.mockReset());

  it.each([
    ['text judge', evaluateText],
    ['coding judge', evaluateCoding],
  ])('%s: an AI failure is an error, not an 80/100 score', async (_name, evaluate) => {
    generateCompletion.mockRejectedValue(new Error('429 rate limited'));
    await expect(evaluate()).rejects.toThrow('429 rate limited');
  });

  it.each([
    ['text judge', evaluateText],
    ['coding judge', evaluateCoding],
  ])('%s: a reply with missing scores is an error', async (_name, evaluate) => {
    generateCompletion.mockResolvedValue({ content: '{"scores": {}, "decision": "approved"}' });
    await expect(evaluate()).rejects.toThrow('missing scores');
  });

  it('text judge: a complete reply is used as is', async () => {
    const scores = { requirementsAlignment: 91, researchAccuracy: 88, difficultyMatch: 90, uniqueness: 87, clarityGrammar: 95, industryStandardsComparison: 86 };
    generateCompletion.mockResolvedValue({ content: '```json\n' + JSON.stringify({ scores, decision: 'approved' }) + '\n```' });
    await expect(evaluateText()).resolves.toMatchObject({ scores, decision: 'approved' });
  });
});
