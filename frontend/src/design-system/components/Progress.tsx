import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ProgressTone = 'brand' | 'success' | 'warning' | 'danger';

const fills: Record<ProgressTone, string> = {
  brand: 'bg-brand',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

export interface ProgressBarProps {
  /** 0–100. */
  value: number;
  label: string;
  tone?: ProgressTone;
  size?: 'sm' | 'md';
  /** Show the label above the bar instead of only to screen readers. */
  showLabel?: boolean;
  className?: string;
}

export function ProgressBar({ value, label, tone = 'brand', size = 'sm', showLabel, className }: ProgressBarProps) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {showLabel && (
        <div className="flex justify-between text-xs text-fg-muted">
          <span>{label}</span>
          <span className="font-code">{Math.round(v)}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(v)}
        className={cn('w-full overflow-hidden rounded-full bg-surface-2', size === 'sm' ? 'h-1.5' : 'h-2.5')}
      >
        <div className={cn('h-full rounded-full transition-[width] duration-500', fills[tone])} style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------ Pipeline stages */

export type StageState = 'done' | 'active' | 'pending' | 'failed';

export interface PipelineStage {
  /** Agent name, e.g. "research", "generate", "judge". */
  label: string;
  state: StageState;
  /** 0–100 for an active stage. */
  progress?: number;
  /** e.g. "5/8". */
  detail?: string;
}

/**
 * The multi-agent pipeline as a row of segments — one per agent.
 * Shows where a generation is at a glance (from direction B · Workbench).
 */
export function PipelineStages({ stages, className }: { stages: PipelineStage[]; className?: string }) {
  return (
    <ol className={cn('grid gap-1.5', className)} style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }} aria-label="Pipeline">
      {stages.map((s) => {
        const pct = s.state === 'done' ? 100 : s.state === 'active' ? (s.progress ?? 50) : s.state === 'failed' ? 100 : 0;
        const fill = s.state === 'done' ? 'bg-success' : s.state === 'failed' ? 'bg-danger' : 'bg-brand';
        const text = s.state === 'done' ? 'text-success-fg' : s.state === 'active' ? 'text-brand-fg' : s.state === 'failed' ? 'text-danger-fg' : 'text-fg-muted';
        return (
          <li key={s.label} className="flex min-w-0 flex-col gap-1.5">
            <div className="h-1 overflow-hidden rounded-full bg-surface-2">
              <div className={cn('h-full rounded-full', fill, s.state === 'active' && 'animate-pulse')} style={{ width: `${pct}%` }} />
            </div>
            <span className={cn('flex items-center gap-1 truncate font-code text-[11px]', text)}>
              {s.state === 'done' && <Check className="h-3 w-3 flex-none" aria-hidden />}
              {s.state === 'failed' && <X className="h-3 w-3 flex-none" aria-hidden />}
              <span className="truncate">{s.label}</span>
              {s.detail && <span>{s.detail}</span>}
              <span className="sr-only">: {s.state}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
