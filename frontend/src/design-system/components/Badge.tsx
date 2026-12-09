import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import type { DifficultyLevel, QuestionType } from '@/types';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'violet';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-surface-2 text-fg-muted',
  brand: 'bg-brand-soft text-brand-fg',
  success: 'bg-success-soft text-success-fg',
  warning: 'bg-warning-soft text-warning-fg',
  danger: 'bg-danger-soft text-danger-fg',
  violet: 'bg-violet-soft text-violet-fg',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** Monospace, upper-case label — for ids and machine values. */
  mono?: boolean;
}

/** A small label for type, difficulty or state. */
export function Badge({ tone = 'neutral', mono, className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium leading-5',
        mono && 'font-code uppercase tracking-wide text-[11px]',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Every state a text or coding generation (or a coding question) can be in. */
export type PipelineStatus =
  | 'pending'
  | 'clarifying'
  | 'researching'
  | 'generating'
  | 'judging'
  | 'executing'
  | 'completed'
  | 'approved'
  | 'rejected'
  | 'failed';

const statusMap: Record<PipelineStatus, { label: string; dot: string; text: string; live?: boolean }> = {
  pending: { label: 'Queued', dot: 'bg-fg-muted', text: 'text-fg-muted' },
  clarifying: { label: 'Clarifying', dot: 'bg-violet', text: 'text-violet-fg', live: true },
  researching: { label: 'Researching', dot: 'bg-brand', text: 'text-brand-fg', live: true },
  generating: { label: 'Generating', dot: 'bg-brand', text: 'text-brand-fg', live: true },
  judging: { label: 'Judging', dot: 'bg-warning', text: 'text-warning-fg', live: true },
  executing: { label: 'Running tests', dot: 'bg-warning', text: 'text-warning-fg', live: true },
  completed: { label: 'Completed', dot: 'bg-success', text: 'text-success-fg' },
  approved: { label: 'Approved', dot: 'bg-success', text: 'text-success-fg' },
  rejected: { label: 'Rejected', dot: 'bg-danger', text: 'text-danger-fg' },
  failed: { label: 'Failed', dot: 'bg-danger', text: 'text-danger-fg' },
};

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  status: PipelineStatus;
  /** Override the default label. */
  label?: string;
}

/** A coloured dot and label. Live states pulse. */
export function StatusBadge({ status, label, className, ...props }: StatusBadgeProps) {
  const s = statusMap[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[13px] font-medium', s.text, className)} {...props}>
      <span className="relative flex h-2 w-2" aria-hidden>
        {s.live && <span className={cn('absolute inset-0 animate-ping rounded-full opacity-60', s.dot)} />}
        <span className={cn('relative h-2 w-2 rounded-full', s.dot)} />
      </span>
      {label ?? s.label}
    </span>
  );
}

const typeMap: Record<QuestionType, { label: string; short: string; tone: BadgeTone }> = {
  mcq: { label: 'Multiple choice', short: 'MCQ', tone: 'brand' },
  short_answer: { label: 'Short answer', short: 'Short', tone: 'violet' },
  long_answer: { label: 'Long answer', short: 'Long', tone: 'violet' },
  true_false: { label: 'True/False', short: 'T/F', tone: 'success' },
  fill_blank: { label: 'Fill in the blank', short: 'Blank', tone: 'warning' },
};

export const questionTypeLabel = (t: QuestionType) => typeMap[t].label;

export function QuestionTypeBadge({ type, short }: { type: QuestionType; short?: boolean }) {
  const t = typeMap[type];
  return <Badge tone={t.tone}>{short ? t.short : t.label}</Badge>;
}

export function DifficultyBadge({ level }: { level: DifficultyLevel | 'Easy' | 'Medium' | 'Hard' }) {
  const l = level.toLowerCase();
  return <Badge tone="neutral">{l === 'auto' ? 'Auto' : l.charAt(0).toUpperCase() + l.slice(1)}</Badge>;
}
