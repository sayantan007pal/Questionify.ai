import { describe, expect, it } from '@jest/globals';
import { dashboardStats, filterRows, generationHref, isRunning, liveFacts, relativeTime, toGenerationSummary, type ListedGeneration } from './generationSummary';

const now = new Date('2026-12-12T12:00:00Z');

const text = (over: Partial<ListedGeneration> = {}): ListedGeneration => ({
  id: 't1',
  userId: 'u1',
  status: 'completed',
  requirements: { topic: 'Photosynthesis', useCase: 'Practice quiz', difficultyLevel: 'medium', outputFormats: ['pdf'], questionsPerFile: 8, questionTypes: ['mcq'] },
  extractedTopics: [],
  progress: 100,
  questionCategory: 'educational',
  createdAt: '2026-12-12T11:00:00Z',
  updatedAt: '2026-12-12T11:58:00Z',
  ...over,
});

const coding = (over: Partial<ListedGeneration> = {}): ListedGeneration =>
  text({
    id: 'c1',
    status: 'generating',
    questionCategory: 'coding',
    requirements: { topic: 'Backend Engineer', useCase: 'Coding Interview', difficultyLevel: 'auto', outputFormats: ['json'], questionsPerFile: 3, questionTypes: [] },
    jdRequirements: { targetRole: 'Backend Engineer', companies: ['Acme'], experienceLevel: 'mid', questionsCount: 3 },
    ...over,
  });

describe('toGenerationSummary', () => {
  it('maps a text generation, with counts from its progress', () => {
    expect(toGenerationSummary(text(), { status: 'completed', questionStats: { total: 9, approved: 8 } }, now)).toEqual({
      id: 't1',
      kind: 'text',
      title: 'Photosynthesis',
      subtitle: 'Practice quiz · Medium',
      status: 'completed',
      approved: 8,
      total: 8,
      updated: '2 min ago',
      href: '/generate/t1/results',
      errorMessage: undefined,
    });
  });

  it('maps a coding generation from its JD', () => {
    const s = toGenerationSummary(coding(), { status: 'generating', questionStats: { total: 2, approved: 1 } }, now);
    expect(s).toMatchObject({ kind: 'coding', title: 'Backend Engineer — Acme', subtitle: 'Mid level · 3 problems', status: 'generating', approved: 1, total: 3, href: '/generate-coding/c1/progress' });
  });

  it('never titles a generation "Auto-detect"', () => {
    const auto = { ...text().requirements, topic: 'Auto-detect', difficultyLevel: 'auto' as const };
    expect(toGenerationSummary(text({ requirements: auto, extractedTopics: ['Cells', 'Light'] }), undefined, now)).toMatchObject({ title: 'Cells, Light', subtitle: 'Practice quiz · Auto difficulty' });
    expect(toGenerationSummary(text({ requirements: auto }), undefined, now)).toMatchObject({ title: 'Practice quiz', subtitle: 'Auto difficulty' });
  });

  it('prefers the polled status and shows the error of a failed run', () => {
    const s = toGenerationSummary(text({ status: 'generating' }), { status: 'failed', errorMessage: 'Model timed out' }, now);
    expect(s).toMatchObject({ status: 'failed', errorMessage: 'Model timed out', approved: 0, href: '/generate/t1/results' });
    expect(toGenerationSummary(text({ errorMessage: 'old' }), undefined, now).errorMessage).toBeUndefined();
  });

  it('keeps a finished status over stale tracking', () => {
    expect(toGenerationSummary(text({ status: 'failed', errorMessage: 'Queue down' }), { status: 'researching' }, now)).toMatchObject({ status: 'failed', errorMessage: 'Queue down' });
  });
});

describe('generationHref', () => {
  it('sends each status to its page', () => {
    expect(['pending', 'clarifying', 'researching', 'generating', 'completed', 'failed', 'odd'].map((s) => generationHref('text', 'x', s))).toEqual([
      '/generate/x/review',
      '/generate/x/review',
      '/generate/x/progress',
      '/generate/x/progress',
      '/generate/x/results',
      '/generate/x/results',
      '/generate/x',
    ]);
    expect(['pending', 'generating', 'completed', 'failed'].map((s) => generationHref('coding', 'x', s))).toEqual([
      '/generate-coding/x/progress',
      '/generate-coding/x/progress',
      '/generate-coding/x/results',
      '/generate-coding/x/results',
    ]);
  });
});

describe('relativeTime', () => {
  // Local times, so calendar days and dates hold in every timezone.
  const at = (year: number, day: number, hour: number) => new Date(year, 11, day, hour);
  const noon = at(2026, 12, 12);

  it('reads like a person would say it', () => {
    expect(relativeTime('2026-12-12T11:59:40Z', now)).toBe('Just now');
    expect(relativeTime('2026-12-12T09:00:00Z', now)).toBe('3 h ago');
    expect(relativeTime(at(2026, 11, 10).toISOString(), noon)).toBe('Yesterday');
    expect(relativeTime(at(2026, 6, 12).toISOString(), noon)).toBe('Dec 6');
    expect(relativeTime(at(2025, 6, 12).toISOString(), noon)).toBe('Dec 6, 2025');
  });

  it('says Yesterday by calendar day, not by hours', () => {
    expect(relativeTime(at(2026, 10, 3).toISOString(), at(2026, 12, 1))).toBe('Dec 10');
    expect(relativeTime(at(2026, 11, 1).toISOString(), at(2026, 12, 23))).toBe('Yesterday');
  });
});

describe('isRunning, liveFacts, filterRows, dashboardStats', () => {
  const rows = [
    toGenerationSummary(text(), { status: 'completed', questionStats: { total: 8, approved: 8 } }, now),
    toGenerationSummary(coding(), { status: 'generating', questionStats: { total: 2, approved: 1 } }, now),
  ];

  it('polls only runs that agents are working on', () => {
    expect((['researching', 'generating', 'judging', 'executing', 'pending', 'clarifying', 'completed', 'failed'] as const).map(isRunning)).toEqual([true, true, true, true, false, false, false, false]);
  });

  it('lists only real, non-zero counts', () => {
    expect(liveFacts({ status: 'generating', questionStats: { total: 4, approved: 1, reviewing: 2, executing: 0 } })).toEqual([{ label: 'in review', value: 2 }]);
    expect(liveFacts(undefined)).toEqual([]);
  });

  it('filters by type and search', () => {
    expect(filterRows(rows, 'coding', '').map((r) => r.id)).toEqual(['c1']);
    expect(filterRows(rows, 'all', '  photo ').map((r) => r.id)).toEqual(['t1']);
    expect(filterRows(rows, 'text', 'acme')).toEqual([]);
  });

  it('labels numbers that only cover the loaded rows', () => {
    expect(dashboardStats(rows, 2).map((s) => [s.label, s.value, s.note])).toEqual([
      ['Generations', 2, undefined],
      ['Approved questions', 9, undefined],
      ['Running', 1, '0 text · 1 coding'],
      ['Completed', 1, undefined],
    ]);
    expect(dashboardStats(rows, 30)[1].note).toBe('Last 2 generations');
  });
});
