import type { PipelineStatus } from '@/design-system/components/Badge';
import type { JudgeCriterion } from '@/design-system/patterns/Code';
import type { CodeExecutionResult, CodingLanguage, CodingQuestion, LanguageCode } from '@/types';

/** A Judge0 run of one language. The API also says how far through the test cases it got. */
export type RunResult = CodeExecutionResult & { testsRun?: number; testsPassed?: number };

type Evaluation = CodingQuestion['evaluationHistory'][number];

/** Where /generate-coding/[id] sends you: results once any problem exists or the run has ended, else progress. */
export function codingRunPath(
  id: string,
  data: { status?: string; hasGeneratedQuestions?: boolean; questionStats?: { approved?: number; total?: number } },
): string {
  const hasQuestions = !!data.hasGeneratedQuestions || (data.questionStats?.approved ?? 0) > 0 || (data.questionStats?.total ?? 0) > 0;
  const ended = data.status === 'completed' || data.status === 'failed';
  return `/generate-coding/${id}/${hasQuestions || ended ? 'results' : 'progress'}`;
}

/** Languages that actually have code; CodeBlock shows a tab for each. */
export function presentCode(code?: Partial<LanguageCode>): Partial<Record<CodingLanguage, string>> {
  return Object.fromEntries(Object.entries(code ?? {}).filter(([, v]) => typeof v === 'string' && v.trim() !== ''));
}

const RUN_LABEL: Record<CodeExecutionResult['status'], string> = {
  accepted: 'Passed',
  wrong_answer: 'Wrong answer',
  runtime_error: 'Runtime error',
  compilation_error: 'Compile error',
  time_limit_exceeded: 'Time limit',
  skipped: 'Skipped',
  pending: 'Pending',
};

/** A Judge0 status as the StatusBadge's dot and word. */
export function runStatus(status: CodeExecutionResult['status']): { status: PipelineStatus; label: string } {
  const badge: PipelineStatus = status === 'accepted' ? 'approved' : status === 'skipped' || status === 'pending' ? 'pending' : 'failed';
  return { status: badge, label: RUN_LABEL[status] ?? status };
}

/** Passed/failed per language for CodeBlock's tab dots. Skipped and pending runs get no dot. */
export function codeResults(results: RunResult[]): Partial<Record<CodingLanguage, 'passed' | 'failed'>> {
  const out: Partial<Record<CodingLanguage, 'passed' | 'failed'>> = {};
  for (const r of results) {
    if (r.status === 'skipped' || r.status === 'pending') continue;
    out[r.language as CodingLanguage] = r.status === 'accepted' ? 'passed' : 'failed';
  }
  return out;
}

/**
 * Result per test case across every language run so far. Judge0 stops a language at its first
 * failing case, so cases after it were not run by that language. A case fails if any language failed it.
 * A compile error is the language's fault, not the first case's, so it marks no case.
 */
export function testResults(count: number, results: RunResult[]): ('passed' | 'failed' | undefined)[] {
  return Array.from({ length: count }, (_, i) => {
    let passed = false;
    for (const r of results) {
      if (r.testsRun === undefined || r.status === 'skipped' || r.status === 'pending' || r.status === 'compilation_error') continue;
      const ok = r.testsPassed ?? (r.status === 'accepted' ? r.testsRun : 0);
      if (i < ok) passed = true;
      else if (r.status !== 'accepted' && i === r.testsRun - 1) return 'failed';
    }
    return passed ? 'passed' : undefined;
  });
}

/** The coding judge's criteria and weights (backend CodingJudgeAgent). Scores arrive 0–100. */
const CRITERIA: [keyof Evaluation['judgeScore'], string, number][] = [
  ['jdAlignment', 'JD alignment', 25],
  ['uniqueness', 'Uniqueness', 20],
  ['problemClarity', 'Problem clarity', 15],
  ['testCaseQuality', 'Test case quality', 15],
  ['solutionCorrectness', 'Solution correctness', 15],
  ['difficultyMatch', 'Difficulty match', 10],
];

/** One evaluation as JudgeScore props, on its 0–10 scale. */
export function judgeView(e: Evaluation): { overall: number; criteria: JudgeCriterion[]; decision: 'approved' | 'rejected' } {
  return {
    overall: (e.judgeScore?.overallScore ?? 0) / 10,
    criteria: CRITERIA.map(([key, label, weight]) => ({ label, weight, score: (e.judgeScore?.[key] ?? 0) / 10 })),
    decision: e.judgeDecision,
  };
}

/** The latest judge score of a problem, 0–10, if it has been judged. */
export function latestJudgeScore(q: Pick<CodingQuestion, 'evaluationHistory'>): number | undefined {
  const last = q.evaluationHistory?.[q.evaluationHistory.length - 1];
  return last?.judgeScore ? last.judgeScore.overallScore / 10 : undefined;
}

/** The results page's stats: approved problems, problems the judge sent back for a rewrite, and the approved problems' mean judge score. */
export function runStats(questions: Pick<CodingQuestion, 'status' | 'currentVersion' | 'evaluationHistory'>[]) {
  const approved = questions.filter((q) => q.status === 'approved');
  const scores = approved.map((q) => latestJudgeScore(q)).filter((s): s is number => s !== undefined);
  return {
    approved: approved.length,
    rewritten: questions.filter((q) => (q.currentVersion ?? 1) > 1).length,
    judgeScore: scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '–',
  };
}
