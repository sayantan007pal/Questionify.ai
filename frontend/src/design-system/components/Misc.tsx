import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ---------------------------------------------------------------- Logo */

export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-fg font-heading text-base font-semibold text-canvas" aria-hidden>
        Q
      </span>
      {compact ? <span className="sr-only">Questionify</span> : <span className="font-heading text-[17px] font-semibold tracking-tight text-fg">Questionify</span>}
    </span>
  );
}

/* --------------------------------------------------------------- Avatar */

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={cn('inline-flex flex-none items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-fg', size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-8 w-8 text-xs')}
      aria-hidden
    >
      {initials}
    </span>
  );
}

/* ----------------------------------------------------------- EmptyState */

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-xl border border-dashed border-line px-6 py-12 text-center', className)}>
      {icon && <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2 text-fg-muted">{icon}</div>}
      <div className="flex max-w-sm flex-col gap-1">
        <h3 className="font-heading text-base font-semibold text-fg">{title}</h3>
        {description && <p className="text-sm text-fg-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------------------------------------- Stepper */

export interface StepperProps {
  steps: string[];
  /** Index of the current step. */
  current: number;
  className?: string;
}

/** Input → Review → Generate. Labels hide on phones except the current one. */
export function Stepper({ steps, current, className }: StepperProps) {
  return (
    <ol className={cn('flex items-center gap-2', className)} aria-label="Progress">
      {steps.map((s, i) => {
        const done = i < current;
        const on = i === current;
        return (
          <li key={s} className="flex items-center gap-2" aria-current={on ? 'step' : undefined}>
            <span
              className={cn(
                'flex h-6 w-6 flex-none items-center justify-center rounded-full font-code text-xs font-medium',
                done && 'bg-success text-white dark:text-canvas',
                on && 'bg-brand text-brand-on',
                !done && !on && 'bg-surface-2 text-fg-muted',
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
            </span>
            <span className={cn('text-[13px]', on ? 'font-medium text-fg' : 'hidden text-fg-muted sm:inline')}>{s}</span>
            {i < steps.length - 1 && <span className="h-px w-4 bg-line sm:w-8" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
