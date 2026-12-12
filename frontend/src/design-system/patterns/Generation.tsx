import Link from 'next/link';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge, StatusBadge, type PipelineStatus } from '../components/Badge';
import { Button } from '../components/Button';
import { PipelineStages, ProgressBar, type PipelineStage, type ProgressTone } from '../components/Progress';

export type GenerationKind = 'text' | 'coding';

export interface GenerationSummary {
  id: string;
  kind: GenerationKind;
  title: string;
  /** e.g. "Mid-term exam · Medium". */
  subtitle: string;
  status: PipelineStatus;
  approved: number;
  total: number;
  /** Already formatted, e.g. "2 min ago". */
  updated: string;
  href: string;
  errorMessage?: string;
}

const toneFor = (s: PipelineStatus): ProgressTone =>
  s === 'completed' || s === 'approved' ? 'success' : s === 'failed' || s === 'rejected' ? 'danger' : s === 'judging' || s === 'executing' ? 'warning' : 'brand';

/* -------------------------------------------------------- PipelineCard */

export interface PipelineCardProps {
  generation: GenerationSummary;
  stages: PipelineStage[];
  /** Extra counts under the pipeline, e.g. "1 in review". */
  facts?: { label: string; value: string | number }[];
}

/** A running generation, with each agent's progress. Shown on the dashboard while work is live. */
export function PipelineCard({ generation: g, stages, facts }: PipelineCardProps) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-code text-[11px] uppercase tracking-wide text-fg-muted">
            {g.kind} · {g.id}
          </span>
          <h3 className="truncate text-base font-semibold text-fg">{g.title}</h3>
        </div>
        <StatusBadge status={g.status} />
      </div>
      <PipelineStages stages={stages} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-fg-muted">
        <span>
          <b className="font-semibold text-fg">{g.approved}</b> of {g.total} approved
        </span>
        {facts?.map((f) => (
          <span key={f.label}>
            <b className="font-semibold text-fg">{f.value}</b> {f.label}
          </span>
        ))}
        <Link href={g.href} className="ml-auto inline-flex h-11 items-center gap-1 font-medium text-brand-fg hover:underline sm:h-8">
          Watch live <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

/* ----------------------------------------------------- GenerationTable */

export interface GenerationTableProps {
  rows: GenerationSummary[];
  onRetry?: (id: string) => void;
  /** Which failed rows offer Retry; every failed row when omitted. */
  canRetry?: (row: GenerationSummary) => boolean;
  /** Ids whose restart is in flight: their Retry shows a spinner and can't be pressed again. */
  retryingIds?: string[];
  className?: string;
}

/**
 * Generation history. A table from 768px up; a stacked list on phones,
 * so titles, status and progress never squeeze into each other.
 */
export function GenerationTable({ rows, onRetry, canRetry, retryingIds, className }: GenerationTableProps) {
  return (
    <div className={cn('overflow-hidden rounded-xl border border-line bg-surface', className)}>
      {/* Desktop / tablet */}
      <table className="hidden w-full table-fixed text-sm md:table">
        <thead>
          <tr className="border-b border-line-subtle text-left text-xs font-medium uppercase tracking-[0.04em] text-fg-muted">
            <th scope="col" className="w-[32%] px-5 py-2.5 font-medium">Topic</th>
            <th scope="col" className="w-[10%] px-2 py-2.5 font-medium">Type</th>
            <th scope="col" className="w-[15%] px-2 py-2.5 font-medium">Status</th>
            <th scope="col" className="w-[20%] px-2 py-2.5 font-medium">Progress</th>
            <th scope="col" className="w-[12%] px-2 py-2.5 font-medium">Updated</th>
            <th scope="col" className="w-[11%] px-2 py-2.5"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-line-subtle last:border-0 hover:bg-surface-2/50">
              <td className="px-5 py-3.5">
                <Link href={r.href} className="flex min-w-0 flex-col gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                  <span className="truncate font-medium text-fg">{r.title}</span>
                  <span className={cn('truncate text-xs', r.errorMessage ? 'text-danger-fg' : 'text-fg-muted')}>{r.errorMessage ?? r.subtitle}</span>
                </Link>
              </td>
              <td className="px-2"><Badge mono>{r.kind}</Badge></td>
              <td className="px-2"><StatusBadge status={r.status} /></td>
              <td className="px-2">
                <div className="flex items-center gap-2.5">
                  <ProgressBar className="flex-1" value={r.total ? (r.approved / r.total) * 100 : 0} tone={toneFor(r.status)} label={`${r.title} progress`} />
                  <span className="w-11 font-code text-xs text-fg-muted">{r.approved}/{r.total}</span>
                </div>
              </td>
              <td className="px-2 text-fg-muted">{r.updated}</td>
              <td className="px-2 pr-4 text-right">
                {r.status === 'failed' && onRetry && (canRetry?.(r) ?? true) ? (
                  <Button size="sm" variant="secondary" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} loading={retryingIds?.includes(r.id)} aria-label={`Retry ${r.title}`} onClick={() => onRetry(r.id)}>
                    Retry
                  </Button>
                ) : (
                  <Link href={r.href} aria-label={`Open ${r.title}`} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-surface-2 hover:text-fg">
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Phone */}
      <ul className="divide-y divide-line-subtle md:hidden">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={r.href} className="flex flex-col gap-2.5 px-4 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand active:bg-surface-2">
              <div className="flex items-center justify-between gap-3">
                <StatusBadge status={r.status} />
                <span className="text-xs text-fg-muted">{r.updated}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="font-medium leading-snug text-fg [overflow-wrap:anywhere]">{r.title}</span>
                <span className={cn('text-xs [overflow-wrap:anywhere]', r.errorMessage ? 'text-danger-fg' : 'text-fg-muted')}>{r.errorMessage ?? r.subtitle}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Badge mono>{r.kind}</Badge>
                <ProgressBar className="flex-1" value={r.total ? (r.approved / r.total) * 100 : 0} tone={toneFor(r.status)} label={`${r.title} progress`} />
                <span className="font-code text-xs text-fg-muted">{r.approved}/{r.total}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------- StartCard */

/** A large link that starts a new generation of one kind. */
export function StartCard({ href, icon, title, description, tone = 'brand' }: { href: string; icon: React.ReactNode; title: string; description: string; tone?: 'brand' | 'success' }) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-fg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:p-5"
    >
      <span className={cn('flex h-10 w-10 flex-none items-center justify-center rounded-[10px]', tone === 'brand' ? 'bg-brand-soft text-brand-fg' : 'bg-success-soft text-success-fg')}>{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[15px] font-semibold text-fg">{title}</span>
        <span className="text-sm leading-relaxed text-fg-muted">{description}</span>
      </span>
      <ChevronRight className="mt-0.5 h-[18px] w-[18px] flex-none text-fg-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}
