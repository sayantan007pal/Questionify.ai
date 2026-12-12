'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Code2, FileText, Loader2, Plus, RefreshCw } from 'lucide-react';
import { AppFrame } from '@/components/AppFrame';
import { Button } from '@/design-system/components/Button';
import { StatGroup } from '@/design-system/components/Card';
import { SegmentedControl } from '@/design-system/components/Choice';
import { EmptyState } from '@/design-system/components/Misc';
import { PageBody, PageHeader } from '@/design-system/patterns/AppShell';
import { GenerationTable, PipelineCard, StartCard } from '@/design-system/patterns/Generation';
import { pipelineStages } from '@/lib/pipeline';
import { ButtonLink } from './ButtonLink';
import { dashboardStats, filterRows, liveFacts, TYPE_OPTIONS, type TypeFilter } from './generationSummary';
import { SearchBox } from './SearchBox';
import { useGenerations } from './useGenerations';

/** Signed-in home: what's running, totals, start cards and the most recent generations. */
export default function DashboardPage() {
  const [filter, setFilter] = useState<TypeFilter>('all');
  const [query, setQuery] = useState('');
  const { rows, pagination, error, reload, retry, retrying, announcement } = useGenerations(1);
  const liveRef = useRef<HTMLElement>(null);
  const [restarted, setRestarted] = useState(false);

  // A restarted run leaves the table, and its focused Retry button, for a card in the live section.
  useEffect(() => {
    if (!restarted) return;
    liveRef.current?.focus();
    setRestarted(false);
  }, [restarted]);

  const live = rows?.filter((r) => r.running) ?? [];
  const finished = rows?.filter((r) => !r.running).map((r) => r.summary) ?? [];
  const shown = filterRows(finished, filter, query);

  return (
    <AppFrame active="dashboard">
      <PageBody>
        <PageHeader
          title="Dashboard"
          description={live.length ? `${live.length} generation${live.length > 1 ? 's' : ''} running now.` : 'Generate, review and export assessment questions.'}
          actions={
            <>
              <SearchBox value={query} onChange={setQuery} />
              <ButtonLink href="/generate" className="h-11 flex-1 sm:h-10 sm:flex-none">
                <Plus className="h-4 w-4" aria-hidden />
                New generation
              </ButtonLink>
            </>
          }
        />
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>

        {live.length > 0 && (
          <section ref={liveRef} tabIndex={-1} aria-labelledby="live-h" className="flex flex-col gap-3 focus:outline-none">
            <h2 id="live-h" className="sr-only">Running now</h2>
            <div className="grid gap-4 xl:grid-cols-2">
              {live.map(({ gen, progress, summary }) => (
                <PipelineCard
                  key={summary.id}
                  generation={summary}
                  stages={pipelineStages(summary.kind, progress?.status ?? gen.status, progress?.tracking)}
                  facts={liveFacts(progress)}
                />
              ))}
            </div>
          </section>
        )}

        {rows && rows.length > 0 && <StatGroup stats={dashboardStats(rows.map((r) => r.summary), pagination?.total ?? rows.length)} />}

        <section aria-label="Start a generation" className="grid gap-4 md:grid-cols-2">
          <StartCard href="/generate" icon={<FileText className="h-5 w-5" />} title="Text questions from your material" description="Paste notes or a chapter. MCQ, short and long answer, true/false, fill in the blank." />
          <StartCard href="/generate-coding" tone="success" icon={<Code2 className="h-5 w-5" />} title="Coding questions from a job description" description="Problems with test cases and solutions in Python, JavaScript, Java, C++ and C." />
        </section>

        <section aria-labelledby="recent-h" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <h2 id="recent-h" className="font-heading text-lg font-semibold text-fg">Recent generations</h2>
              <Link href="/generations" className="hidden text-sm font-medium text-brand-fg hover:underline sm:inline">
                View all
              </Link>
            </div>
            <SegmentedControl label="Filter by type" value={filter} onChange={setFilter} options={TYPE_OPTIONS} />
          </div>
          {error ? (
            <EmptyState
              title="Couldn't load your generations"
              description={error}
              action={<Button variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={reload}>Try again</Button>}
            />
          ) : !rows ? (
            <div role="status" className="flex justify-center py-12" aria-busy="true">
              <Loader2 className="h-6 w-6 animate-spin text-fg-muted" aria-hidden />
              <span className="sr-only">Loading generations</span>
            </div>
          ) : shown.length ? (
            <GenerationTable rows={shown} onRetry={async (id) => setRestarted(await retry(id))} canRetry={(r) => r.kind === 'text'} retryingIds={retrying} />
          ) : (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title={rows.length ? 'Nothing to show' : 'No generations yet'}
              description={
                finished.length ? 'No recent generations match this search or type.' : rows.length ? 'Your finished generations will show up here.' : 'Start one above: text questions from your material, or coding questions from a job description.'
              }
            />
          )}
        </section>
      </PageBody>
    </AppFrame>
  );
}
