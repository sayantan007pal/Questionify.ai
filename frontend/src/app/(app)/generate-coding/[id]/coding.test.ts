import { describe, expect, it } from '@jest/globals';
import type { CodingQuestion } from '@/types';
import { codeResults, codingRunPath, judgeView, latestJudgeScore, presentCode, runStats, runStatus, testResults, type RunResult } from './coding';

type Evaluation = CodingQuestion['evaluationHistory'][number];

const evaluation = (overallScore: number, decision: 'approved' | 'rejected' = 'approved'): Evaluation => ({
  attemptNumber: 1,
  judgeDecision: decision,
  evaluatedAt: '2026-01-01T00:00:00Z',
  judgeScore: { jdAlignment: 80, uniqueness: 90, problemClarity: 85, testCaseQuality: 75, solutionCorrectness: 95, difficultyMatch: 70, overallScore },
});

describe('codingRunPath', () => {
  it('goes to progress while nothing exists yet', () => {
    expect(codingRunPath('g1', { status: 'generating', questionStats: { approved: 0, total: 0 } })).toBe('/generate-coding/g1/progress');
  });
  it('goes to results once a problem exists or the run has ended', () => {
    expect(codingRunPath('g1', { status: 'generating', questionStats: { total: 1 } })).toBe('/generate-coding/g1/results');
    expect(codingRunPath('g1', { status: 'generating', hasGeneratedQuestions: true })).toBe('/generate-coding/g1/results');
    expect(codingRunPath('g1', { status: 'failed' })).toBe('/generate-coding/g1/results');
    expect(codingRunPath('g1', { status: 'completed' })).toBe('/generate-coding/g1/results');
  });
});

describe('presentCode', () => {
  it('drops languages without code', () => {
    expect(presentCode({ python: 'print(1)', java: '', c: '  ' })).toEqual({ python: 'print(1)' });
    expect(presentCode(undefined)).toEqual({});
  });
});

describe('run results', () => {
  const runs: RunResult[] = [
    { language: 'python', status: 'accepted', testsRun: 4, testsPassed: 4 },
    { language: 'java', status: 'wrong_answer', testsRun: 2, testsPassed: 1 },
    { language: 'c', status: 'skipped' },
  ];

  it('labels each status with a dot and a word', () => {
    expect(runStatus('accepted')).toEqual({ status: 'approved', label: 'Passed' });
    expect(runStatus('time_limit_exceeded')).toEqual({ status: 'failed', label: 'Time limit' });
    expect(runStatus('skipped')).toEqual({ status: 'pending', label: 'Skipped' });
  });

  it('marks languages passed or failed, ignoring skipped runs', () => {
    expect(codeResults(runs)).toEqual({ python: 'passed', java: 'failed' });
  });

  it('fails a case any language failed and leaves never-run cases blank', () => {
    expect(testResults(4, runs)).toEqual(['passed', 'failed', 'passed', 'passed']);
    expect(testResults(3, [{ language: 'java', status: 'runtime_error', testsRun: 2, testsPassed: 1 }])).toEqual(['passed', 'failed', undefined]);
    expect(testResults(2, [])).toEqual([undefined, undefined]);
  });

  it('blames no case for a compile error or a run that never reached the cases', () => {
    const broken: RunResult[] = [
      { language: 'c', status: 'compilation_error', testsRun: 1, testsPassed: 0 },
      { language: 'cpp', status: 'runtime_error', error: 'Judge0 down' },
    ];
    expect(testResults(2, broken)).toEqual([undefined, undefined]);
    expect(testResults(2, [...broken, runs[0]])).toEqual(['passed', 'passed']);
  });
});

describe('judge scores', () => {
  it('maps 0–100 scores to the 0–10 JudgeScore scale with weights', () => {
    const v = judgeView(evaluation(84, 'rejected'));
    expect(v.overall).toBeCloseTo(8.4);
    expect(v.decision).toBe('rejected');
    expect(v.criteria[0]).toEqual({ label: 'JD alignment', score: 8, weight: 25 });
    expect(v.criteria.reduce((s, c) => s + (c.weight ?? 0), 0)).toBe(100);
  });

  it('takes the latest attempt, or nothing before the first', () => {
    expect(latestJudgeScore({ evaluationHistory: [evaluation(60), evaluation(90)] })).toBeCloseTo(9);
    expect(latestJudgeScore({ evaluationHistory: [] })).toBeUndefined();
  });

  it('sums up a run: approved, rewritten and the approved problems\' mean score', () => {
    const q = (status: CodingQuestion['status'], currentVersion: number, scores: number[]) => ({ status, currentVersion, evaluationHistory: scores.map((s) => evaluation(s)) });
    expect(runStats([q('approved', 1, [80]), q('approved', 2, [50, 90]), q('rejected', 3, [40]), q('generating', 1, [])])).toEqual({ approved: 2, rewritten: 2, judgeScore: '8.5' });
    expect(runStats([q('generating', 1, [])])).toEqual({ approved: 0, rewritten: 0, judgeScore: '–' });
  });
});
