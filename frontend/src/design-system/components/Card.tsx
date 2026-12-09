import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** `none` for cards that hold a table or list edge to edge. */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  as?: 'div' | 'section' | 'article';
}

const pads = { none: '', sm: 'p-3', md: 'p-4 sm:p-5', lg: 'p-5 sm:p-6' };

/** A white surface with a hairline border. The base of most blocks. */
export function Card({ padding = 'md', as: Tag = 'div', className, ...props }: CardProps) {
  return <Tag className={cn('rounded-xl border border-line bg-surface', pads[padding], className)} {...props} />;
}

export function CardHeader({ title, description, actions, className, level = 2 }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string; /** Heading level: 2 under a page title, 3 inside a section. */ level?: 2 | 3 }) {
  const H = level === 2 ? 'h2' : 'h3';
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 flex-col gap-1">
        <H className="font-heading text-base font-semibold text-fg">{title}</H>
        {description && <p className="text-sm text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- Stats */

export interface Stat {
  label: string;
  value: ReactNode;
  /** A short line under the value. */
  note?: ReactNode;
  noteTone?: 'muted' | 'success' | 'danger';
}

/**
 * Numbers in a hairline grid: 4 across on desktop, 2 on phones.
 * Use `compact` for 3 small stats on a mobile header.
 */
export function StatGroup({ stats, compact, className }: { stats: Stat[]; compact?: boolean; className?: string }) {
  return (
    <dl
      className={cn(
        'grid gap-px overflow-hidden rounded-xl border border-line bg-line',
        compact ? 'grid-cols-3' : 'grid-cols-2 lg:grid-cols-4',
        className,
      )}
    >
      {stats.map((s) => (
        <div key={s.label} className={cn('flex flex-col bg-surface', compact ? 'gap-0.5 px-3 py-2.5' : 'gap-1.5 px-4 py-4 sm:px-5')}>
          <dt className={cn('text-fg-muted', compact ? 'text-xs' : 'text-[13px]')}>{s.label}</dt>
          <dd className={cn('font-heading font-semibold tracking-tight text-fg', compact ? 'text-lg' : 'text-2xl sm:text-[30px] sm:leading-9')}>{s.value}</dd>
          {s.note && !compact && (
            <dd className={cn('text-xs', s.noteTone === 'success' ? 'text-success-fg' : s.noteTone === 'danger' ? 'text-danger-fg' : 'text-fg-muted')}>{s.note}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
