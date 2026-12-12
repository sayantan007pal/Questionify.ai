import type { PipelineStatus } from '@/design-system/components/Badge';
import type { PipelineStage, StageState } from '@/design-system/components/Progress';
import type { GenerationTracking } from '@/types';

/** Generation, run and coding-question statuses from the API, as the design system's status badge. */
const STATUS: Record<string, PipelineStatus> = {
  pending: 'pending',
  clarifying: 'clarifying',
  jd_analyzing: 'researching',
  researching: 'researching',
  generating: 'generating',
  regenerating: 'generating',
  reviewing: 'judging',
  executing: 'executing',
  completed: 'completed',
  complete: 'completed',
  partial: 'completed',
  approved: 'approved',
  rejected: 'rejected',
  failed: 'failed',
};

export const toPipelineStatus = (status?: string): PipelineStatus => STATUS[status ?? ''] ?? 'pending';

const STAGE_STATE: Record<string, StageState> = { pending: 'pending', in_progress: 'active', completed: 'done', failed: 'failed' };
const stageState = (s?: string): StageState => STAGE_STATE[s ?? ''] ?? 'pending';

/** Adds "3/8" and a percentage to an active stage that counts toward a total. */
function counted(stage: PipelineStage, done = 0, total = 0): PipelineStage {
  if (stage.state !== 'active' || total <= 0) return stage;
  return { ...stage, detail: `${done}/${total}`, progress: Math.round((Math.min(done, total) / total) * 100) };
}

/** Which agent is working when only the generation's status is known. */
const STATUS_STEP: Record<string, number> = { researching: 0, generating: 1, reviewing: 2 };

/**
 * The agent pipeline of a generation: research → generate → judge, with coding runs starting at jd.
 * `tracking` comes from the text progress or coding status endpoint; without it the stages are
 * inferred from `status` alone.
 */
export function pipelineStages(kind: 'text' | 'coding', status: string, tracking?: GenerationTracking | null): PipelineStage[] {
  const s = tracking?.stages;
  let stages: PipelineStage[];

  if (tracking && s) {
    const total = tracking.totalQuestions || s.generation?.totalExpected || 0;
    stages = [
      { label: 'research', state: stageState(s.research?.status) },
      counted({ label: 'generate', state: stageState(s.generation?.status) }, s.generation?.generated, s.generation?.totalExpected),
      counted({ label: 'judge', state: stageState(s.review?.status) }, s.review?.approved, total),
    ];
  } else {
    const step = STATUS_STEP[status] ?? -1;
    stages = ['research', 'generate', 'judge'].map((label, i) => ({
      label,
      state: step < 0 ? 'pending' : i < step ? 'done' : i === step ? 'active' : 'pending',
    }));
  }

  if (kind === 'coding') {
    // JD analysis has no tracked stage of its own: it is over once research has started.
    stages.unshift({ label: 'jd', state: stages.some((st) => st.state !== 'pending') ? 'done' : 'active' });
  }

  if (toPipelineStatus(status) === 'completed') return stages.map(({ label }) => ({ label, state: 'done' }));

  if (status === 'failed') {
    // Mark where the run stopped; nothing after it is still working.
    const tracked = stages.findIndex((st) => st.state === 'failed');
    const firstOpen = stages.findIndex((st) => st.state !== 'done');
    const at = tracked >= 0 ? tracked : firstOpen >= 0 ? firstOpen : stages.length - 1;
    return stages.map((st, i) => (i === at ? { label: st.label, state: 'failed' } : st.state === 'active' ? { label: st.label, state: 'pending' } : st));
  }

  return stages;
}
