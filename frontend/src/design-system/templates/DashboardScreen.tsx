'use client';

import { useState } from 'react';
import { Code2, FileText, Plus, Search } from 'lucide-react';
import { Button } from '../components/Button';
import { SegmentedControl } from '../components/Choice';
import { StatGroup } from '../components/Card';
import { EmptyState } from '../components/Misc';
import { AppShell, PageBody, PageHeader, type ShellUser } from '../patterns/AppShell';
import { GenerationTable, PipelineCard, StartCard, type GenerationSummary } from '../patterns/Generation';
import type { PipelineStage } from '../components/Progress';

export interface DashboardScreenProps {
  user: ShellUser;
  generations: GenerationSummary[];
  /** Stages for each live generation, by id. */
  liveStages: Record<string, PipelineStage[]>;
}

/** Signed-in home: what's running, totals, start buttons and history. */
export function DashboardScreen({ user, generations, liveStages }: DashboardScreenProps) {
  const [filter, setFilter] = useState<'all' | 'text' | 'coding'>('all');
  const live = generations.filter((g) => liveStages[g.id]);
  const rows = generations.filter((g) => !liveStages[g.id] && (filter === 'all' || g.kind === filter));
  const approved = generations.reduce((n, g) => n + g.approved, 0);

  return (
    <AppShell active="dashboard" user={user}>
      <PageBody>
        <PageHeader
          title="Dashboard"
          description={live.length ? `${live.length} generation${live.length > 1 ? 's' : ''} running now.` : 'Generate, review and export assessment questions.'}
          actions={
            <>
              <label className="hidden h-10 w-60 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-fg-muted focus-within:border-brand md:flex">
                <Search className="h-4 w-4" aria-hidden />
                <input aria-label="Search generations" placeholder="Search generations" className="min-w-0 flex-1 bg-transparent text-sm text-fg placeholder:text-fg-muted/80 focus:outline-none" />
              </label>
              <Button leftIcon={<Plus className="h-4 w-4" />} className="flex-1 sm:flex-none">
                New generation
              </Button>
            </>
          }
        />

        {live.length > 0 && (
          <section aria-labelledby="live-h" className="flex flex-col gap-3">
            <h2 id="live-h" className="sr-only">Running now</h2>
            <div className="grid gap-4 xl:grid-cols-2">
              {live.map((g) => (
                <PipelineCard key={g.id} generation={g} stages={liveStages[g.id]} facts={g.kind === 'coding' ? [{ label: 'languages passing', value: 5 }] : [{ label: 'in review', value: 1 }]} />
              ))}
            </div>
          </section>
        )}

        <StatGroup
          stats={[
            { label: 'Generations', value: generations.length, note: '3 this week' },
            { label: 'Approved questions', value: approved, note: '94% pass the judge first time', noteTone: 'success' },
            { label: 'Running', value: live.length, note: '1 text · 1 coding' },
            { label: 'Avg. judge score', value: <>8.4<span className="text-base text-fg-muted"> / 10</span></>, note: 'Last 30 days' },
          ]}
        />

        <section aria-label="Start a generation" className="grid gap-4 md:grid-cols-2">
          <StartCard href="/generate" icon={<FileText className="h-5 w-5" />} title="Text questions from your material" description="Paste notes or a chapter. MCQ, short and long answer, true/false, fill in the blank." />
          <StartCard href="/generate-coding" tone="success" icon={<Code2 className="h-5 w-5" />} title="Coding questions from a job description" description="Problems with test cases and solutions in Python, JavaScript, Java, C++ and C." />
        </section>

        <section aria-labelledby="recent-h" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="recent-h" className="font-heading text-lg font-semibold text-fg">Recent generations</h2>
            <SegmentedControl
              label="Filter by type"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'text', label: 'Text' },
                { value: 'coding', label: 'Coding' },
              ]}
            />
          </div>
          {rows.length ? (
            <GenerationTable rows={rows} onRetry={() => undefined} />
          ) : (
            <EmptyState icon={<FileText className="h-5 w-5" />} title="Nothing here yet" description="Your finished generations will show up here." action={<Button leftIcon={<Plus className="h-4 w-4" />}>New generation</Button>} />
          )}
        </section>
      </PageBody>
    </AppShell>
  );
}
