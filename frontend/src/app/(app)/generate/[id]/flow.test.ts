import { describe, expect, it } from '@jest/globals';
import { generationHref, progressCounts, questionText } from './flow';

describe('generationHref', () => {
  it('sends each status to its step', () => {
    expect(generationHref('g1', 'pending')).toBe('/generate/g1/review');
    expect(generationHref('g1', 'clarifying')).toBe('/generate/g1/review');
    expect(generationHref('g1', 'researching')).toBe('/generate/g1/progress');
    expect(generationHref('g1', 'generating')).toBe('/generate/g1/progress');
    expect(generationHref('g1', 'completed')).toBe('/generate/g1/results');
    expect(generationHref('g1', 'failed')).toBe('/generate/g1/results');
    expect(generationHref('g1', 'something-new')).toBe('/generate/g1/progress');
  });

  it('sends coding generations to the coding flow', () => {
    expect(generationHref('g1', 'completed', 'coding')).toBe('/generate-coding/g1');
  });
});

describe('progressCounts', () => {
  it('counts queued and rewritten questions as being written', () => {
    // 1 regenerating question is only in total.
    const stats = { total: 7, approved: 2, generating: 1, reviewing: 1, rejected: 1, pending: 1 };
    expect(progressCounts(stats, 8)).toEqual({ total: 8, approved: 2, reviewing: 1, writing: 3, rejected: 1 });
  });

  it('never shows a total below the questions that exist', () => {
    expect(progressCounts({ total: 9, approved: 9, generating: 0, reviewing: 0, rejected: 0, pending: 0 }, 8).total).toBe(9);
  });

  it('is all zeros before the first poll', () => {
    expect(progressCounts(undefined, 0)).toEqual({ total: 0, approved: 0, reviewing: 0, writing: 0, rejected: 0 });
  });
});

describe('questionText', () => {
  it('lists lettered options and the answer', () => {
    const q = { content: 'Pick one', options: [{ text: 'A1', isCorrect: false }, { text: 'B1', isCorrect: true }], correctAnswer: 'B1' };
    expect(questionText(q)).toBe('Pick one\nA. A1\nB. B1\nAnswer: B1');
  });

  it('falls back when there is no answer', () => {
    expect(questionText({ content: 'Explain' })).toBe('Explain\n\nAnswer: N/A');
  });
});
