'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Loader2, Plus, RefreshCw } from 'lucide-react';
import { AppFrame } from '@/components/AppFrame';
import { Button } from '@/design-system/components/Button';
import { SegmentedControl } from '@/design-system/components/Choice';
import { EmptyState } from '@/design-system/components/Misc';
import { PageBody, PageHeader } from '@/design-system/patterns/AppShell';
import { GenerationTable } from '@/design-system/patterns/Generation';
import { ButtonLink } from '../dashboard/ButtonLink';
import { filterRows, TYPE_OPTIONS, type TypeFilter } from '../dashboard/generationSummary';
import { SearchBox } from '../dashboard/SearchBox';
import { useGenerations } from '../dashboard/useGenerations';

/** Every generation, text and coding, newest first, a page at a time. */
export default function HistoryPage() {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<TypeFilter>('all');
  const [query, setQuery] = useState('');
  const { rows, pagination, error, reload, retry, retrying, announcement } = useGenerations(page);
  const listRef = useRef<HTMLElement>(null);

  const shown = filterRows(rows?.map((r) => r.summary) ?? [], filter, query);
  const totalPages = pagination?.totalPages ?? 1;

  return (
    <AppFrame active="history">
      <PageBody>
        <PageHeader
          title="History"
          description="Every text and coding generation, newest first."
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

        <section ref={listRef} tabIndex={-1} aria-labelledby="gens-h" className="flex flex-col gap-3 focus:outline-none">
          <h2 id="gens-h" className="sr-only">Generations</h2>
          <SegmentedControl label="Filter by type" value={filter} onChange={setFilter} options={TYPE_OPTIONS} />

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
            <GenerationTable
              rows={shown}
              // The restarted row's Retry button turns into a link; keep focus in the list.
              onRetry={async (id) => (await retry(id)) && listRef.current?.focus()}
              canRetry={(r) => r.kind === 'text'}
              retryingIds={retrying}
            />
          ) : rows.length ? (
            <EmptyState icon={<FileText className="h-5 w-5" />} title="Nothing to show" description="No generations on this page match this search or type." />
          ) : (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No generations yet"
              description="Make text questions from your material, or coding questions from a job description."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <ButtonLink href="/generate" variant="secondary" className="h-11 sm:h-10">Text questions</ButtonLink>
                  <ButtonLink href="/generate-coding" variant="secondary" className="h-11 sm:h-10">Coding questions</ButtonLink>
                </div>
              }
            />
          )}

          {totalPages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-3">
              <Button variant="secondary" className="h-11 lg:h-10" leftIcon={<ChevronLeft className="h-4 w-4" />} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm text-fg-muted">
                Page {page} of {totalPages}
              </span>
              <Button variant="secondary" className="h-11 lg:h-10" rightIcon={<ChevronRight className="h-4 w-4" />} disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </nav>
          )}
        </section>
      </PageBody>
    </AppFrame>
  );
}
