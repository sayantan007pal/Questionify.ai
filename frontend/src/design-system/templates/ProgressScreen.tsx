'use client';

import type { Question } from '@/types';
import { StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PipelineStages, ProgressBar, type PipelineStage } from '../components/Progress';
import { Stepper } from '../components/Misc';
import { AppShell, PageBody, PageHeader, type ShellUser } from '../patterns/AppShell';
import { QuestionCard } from '../patterns/QuestionCard';

export interface ProgressScreenProps {
  user: ShellUser;
  title: string;
  stages: PipelineStage[];
  /** 0–100. */
  progress: number;
  counts: { approved: number; reviewing: number; generating: number; rejected: number; total: number };
  /** Approved so far — they appear while the run continues. */
  approved: Question[];
}

/** Step 3: the pipeline running live, with approved questions arriving as they pass the judge. */
export function ProgressScreen({ user, title, stages, progress, counts, approved }: ProgressScreenProps) {
  return (
    <AppShell active="text" user={user} mobileTitle={title} mobileBackHref="/dashboard">
      <PageBody>
        <div className="flex flex-col gap-4">
          <Stepper steps={['Source', 'Clarify', 'Generate']} current={2} />
          <PageHeader eyebrow="text · gen_8f21" title={title} meta={<StatusBadge status="generating" className="mt-1" />} actions={<Button variant="secondary" className="flex-1 sm:flex-none">Cancel run</Button>} />
        </div>

        <Card padding="lg" className="flex flex-col gap-5">
          <ProgressBar value={progress} label="Overall progress" showLabel size="md" />
          <PipelineStages stages={stages} />
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Approved', counts.approved, 'text-success-fg'],
              ['With the judge', counts.reviewing, 'text-warning-fg'],
              ['Being written', counts.generating, 'text-brand-fg'],
              ['Sent back', counts.rejected, 'text-danger-fg'],
            ].map(([l, v, c]) => (
              <div key={l as string} className="flex flex-col gap-0.5 rounded-lg bg-surface-2 px-3 py-2.5">
                <dt className="text-xs text-fg-muted">{l}</dt>
                <dd className={`font-heading text-xl font-semibold ${c}`}>
                  {v}
                  <span className="text-sm font-normal text-fg-muted"> / {counts.total}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <section aria-labelledby="arrived" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="arrived" className="font-heading text-lg font-semibold text-fg">Approved so far</h2>
            <span className="text-sm text-fg-muted">Updates every few seconds</span>
          </div>
          <div className="flex flex-col gap-3" aria-live="polite">
            {approved.map((q, i) => (
              <QuestionCard key={q.id} question={q} index={i + 1} />
            ))}
            {Array.from({ length: Math.max(0, counts.total - approved.length) }).slice(0, 2).map((_, i) => (
              <div key={i} className="h-[92px] animate-pulse rounded-xl border border-dashed border-line bg-surface/60" aria-hidden />
            ))}
          </div>
        </section>
      </PageBody>
    </AppShell>
  );
}
