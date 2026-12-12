import { describe, expect, it } from '@jest/globals';
import type { GenerationTracking } from '@/types';
import { pipelineStages, toPipelineStatus } from './pipeline';

const tracking = (stages: Partial<Record<'research' | 'generation' | 'review', Record<string, unknown>>>, totalQuestions = 8): GenerationTracking => ({
  requestId: 'r1',
  status: 'generating',
  totalQuestions,
  approvedQuestions: 0,
  stages: {
    clarification: { status: 'completed' },
    research: { status: 'pending' },
    generation: { status: 'pending' },
    review: { status: 'pending' },
    ...stages,
  } as GenerationTracking['stages'],
});

const states = (s: { state: string }[]) => s.map((x) => x.state);

describe('toPipelineStatus', () => {
  it('maps API statuses onto badge statuses', () => {
    expect(toPipelineStatus('reviewing')).toBe('judging');
    expect(toPipelineStatus('partial')).toBe('completed');
    expect(toPipelineStatus('jd_analyzing')).toBe('researching');
    expect(toPipelineStatus('something-new')).toBe('pending');
    expect(toPipelineStatus(undefined)).toBe('pending');
  });
});

describe('pipelineStages', () => {
  it('shows each tracked stage with its counts while running', () => {
    const t = tracking({
      research: { status: 'completed' },
      generation: { status: 'in_progress', generated: 5, totalExpected: 8 },
      review: { status: 'in_progress', approved: 4 },
    });
    expect(pipelineStages('text', 'generating', t)).toEqual([
      { label: 'research', state: 'done' },
      { label: 'generate', state: 'active', detail: '5/8', progress: 63 },
      { label: 'judge', state: 'active', detail: '4/8', progress: 50 },
    ]);
  });

  it('infers stages from the status when there is no tracking', () => {
    expect(states(pipelineStages('text', 'generating', null))).toEqual(['done', 'active', 'pending']);
    expect(states(pipelineStages('text', 'clarifying'))).toEqual(['pending', 'pending', 'pending']);
  });

  it('starts coding runs with the jd stage', () => {
    expect(pipelineStages('coding', 'pending', null).map((s) => `${s.label}:${s.state}`)).toEqual(['jd:active', 'research:pending', 'generate:pending', 'judge:pending']);
    expect(states(pipelineStages('coding', 'generating', tracking({ research: { status: 'in_progress' } })))).toEqual(['done', 'active', 'pending', 'pending']);
  });

  it('marks every stage done once the run is complete, even if tracking lags', () => {
    expect(states(pipelineStages('text', 'completed', tracking({ research: { status: 'completed' }, generation: { status: 'in_progress' } })))).toEqual(['done', 'done', 'done']);
  });

  it('marks where a failed run stopped and stops the stages after it', () => {
    const t = tracking({ research: { status: 'completed' }, generation: { status: 'in_progress' }, review: { status: 'in_progress' } });
    expect(states(pipelineStages('text', 'failed', t))).toEqual(['done', 'failed', 'pending']);
    expect(states(pipelineStages('coding', 'failed', null))).toEqual(['failed', 'pending', 'pending', 'pending']);
    expect(states(pipelineStages('text', 'failed', tracking({ research: { status: 'failed' } })))).toEqual(['failed', 'pending', 'pending']);
  });
});
