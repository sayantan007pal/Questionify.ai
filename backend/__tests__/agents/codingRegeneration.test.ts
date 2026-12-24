const generateCompletion = jest.fn();
jest.mock('../../src/providers/llm', () => ({ getLLMProvider: () => ({ generateCompletion }) }));
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => ({ sendMessage: jest.fn() }) }));

import { CodingQuestionGenerationAgent } from '../../src/services/agents/CodingQuestionGenerationAgent';

const code = { c: 'int main(){}', cpp: 'int main(){}', java: 'public class Main{public static void main(String[] a){}}', javascript: 'x', python: 'print(3)' };
const complete = {
  title: 'Sum', difficulty: 'Easy', content: 'Add two numbers.', topic_tags: ['math'], constraints: [],
  testCases: [{ id: 1, input: '1 2\n', expectedOutput: '3\n' }],
  starterCode: code, solutionCode: code, inputFormat: 'a b', outputFormat: 'a+b',
};
const agent = new CodingQuestionGenerationAgent() as unknown as {
  validateAndFixQuestion(raw: unknown): unknown;
  regenerateWithFeedback(...args: unknown[]): Promise<{ title: string }>;
};

describe('coding question validation', () => {
  it('keeps a complete question', () => {
    expect(agent.validateAndFixQuestion(complete)).toMatchObject({ title: 'Sum' });
  });

  it('drops a question with a missing solution or a test without expected output', () => {
    expect(agent.validateAndFixQuestion({ ...complete, solutionCode: { ...code, cpp: '' } })).toBeNull();
    expect(agent.validateAndFixQuestion({ ...complete, solutionCode: { ...code, c: 'int solve(int n){return n;}' } })).toBeNull();
    expect(agent.validateAndFixQuestion({ ...complete, solutionCode: undefined })).toBeNull();
    expect(agent.validateAndFixQuestion({ ...complete, testCases: [{ id: 1, input: '1 2\n' }] })).toBeNull();
  });
});

describe('coding regeneration', () => {
  const score = { jdAlignment: 80, uniqueness: 80, problemClarity: 80, testCaseQuality: 80, solutionCorrectness: 20, difficultyMatch: 80, overallScore: 70 };
  const feedback = { issues: [{ category: 'solution_error', severity: 'high', description: 'python solution: wrong_answer on test 1' }], requiredChanges: [], suggestions: [] };
  const jd = { targetRole: 'dev', problemDomains: ['math'] };
  const research = { existingProblems: [] };

  it('tells the model the full question format, so the reply has solutions and expected outputs', async () => {
    generateCompletion.mockResolvedValue({ content: JSON.stringify({ ...complete, title: 'Sum v2' }) });

    const regenerated = await agent.regenerateWithFeedback(complete, feedback, score, jd, research);

    const prompt = generateCompletion.mock.calls[0][0] as string;
    expect(prompt).toContain('"solutionCode"');
    expect(prompt).toContain('"expectedOutput"');
    expect(prompt).toContain('int main() reads stdin');
    expect(prompt).toContain('python solution: wrong_answer on test 1');
    expect(regenerated.title).toBe('Sum v2');
  });

  it('shows the model the solutions and tests it has to repair', async () => {
    generateCompletion.mockClear().mockResolvedValue({ content: JSON.stringify(complete) });

    await agent.regenerateWithFeedback(complete, feedback, score, jd, research);

    const prompt = generateCompletion.mock.calls[0][0] as string;
    expect(prompt).toContain(JSON.stringify(complete.solutionCode));
    expect(prompt).toContain(JSON.stringify(complete.testCases));
  });
});
