'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Code2, Loader2 } from 'lucide-react';
import { AppFrame } from '@/components/AppFrame';
import { StatusBadge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card, StatGroup } from '@/design-system/components/Card';
import { EmptyState } from '@/design-system/components/Misc';
import { PageBody, PageHeader } from '@/design-system/patterns/AppShell';
import { ExportBar, ExportButtons } from '@/design-system/patterns/Export';
import { codingQuestionsAPI } from '@/lib/api';
import { toPipelineStatus } from '@/lib/pipeline';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCodingGenerationStatus } from '@/store/slices/codingGenerationSlice';
import { fetchCodingQuestions, fetchCodingQuestionsIncremental } from '@/store/slices/codingQuestionsSlice';
import { codingRunPath, runStats } from '../coding';
import { ProblemRow } from '../ProblemRow';
import { RunNotFound } from '../RunNotFound';
import { useRunTitle } from '../useRunTitle';

const POLL_MS = 8000;
const IN_PROGRESS = ['generating', 'reviewing', 'executing', 'regenerating'];

export default function CodingResultsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const id = useParams().id as string;
  const current = useAppSelector((s) => s.codingGeneration.currentGeneration);
  const { questions, isLoading } = useAppSelector((s) => s.codingQuestions);
  const [exporting, setExporting] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const runTitle = useRunTitle(id);

  // Only this run's data; the store may still hold the last run viewed.
  const gen = current?.generationId === id ? current : null;
  const status = gen?.status;
  const done = status === 'completed' || status === 'failed';

  useEffect(() => {
    if (!id) return;
    setNotFound(false);
    dispatch(fetchCodingGenerationStatus(id))
      .unwrap()
      .catch(() => setNotFound(true));
    dispatch(fetchCodingQuestions(id));
  }, [id, dispatch]);

  // While the run goes on, merge in new and changed problems without disturbing the list.
  useEffect(() => {
    if (!id || done || notFound) return;
    const timer = setInterval(() => {
      dispatch(fetchCodingGenerationStatus(id));
      dispatch(fetchCodingQuestionsIncremental(id));
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [id, done, notFound, dispatch]);

  const mine = questions.filter((q) => q.generationId === id);
  const shown = mine.filter((q) => q.status !== 'rejected').sort((a, b) => a.order - b.order);
  const canExport = mine.some((q) => q.status === 'approved');
  const pending = mine.filter((q) => IN_PROGRESS.includes(q.status)).length;
  const stats = gen?.questionStats;
  const summary = runStats(mine);
  const stopped = status === 'failed' ? `Generation stopped: ${gen?.errorMessage || 'an error occurred'}` : null;

  const onExport = async () => {
    setExporting(true);
    try {
      const response = await codingQuestionsAPI.exportQuestions(id, 'approved');
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `coding-questions-${id}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Questions exported successfully!');
    } catch {
      toast.error('Failed to export questions');
    } finally {
      setExporting(false);
    }
  };

  const generateMore = () => router.push('/generate-coding');

  if (notFound) {
    return (
      <AppFrame active="history" mobileTitle="Results" mobileBackHref="/generations">
        <PageBody width="narrow">
          <RunNotFound />
        </PageBody>
      </AppFrame>
    );
  }

  return (
    <AppFrame active="history" mobileTitle="Results" mobileBackHref="/generations" hideBottomNav={canExport}>
      <PageBody className={canExport ? 'pb-28 sm:pb-8' : undefined}>
        <PageHeader
          eyebrow="coding"
          title={gen?.jdRequirements?.targetRole || runTitle || 'Coding problems'}
          meta={status && <StatusBadge status={toPipelineStatus(status)} className="mt-1" />}
          actions={
            shown.length > 0 && (
              <>
                <Button variant="secondary" className="hidden sm:inline-flex" onClick={generateMore}>
                  Generate more
                </Button>
                {canExport && <ExportButtons formats={['json']} onExport={onExport} busy={exporting ? 'json' : undefined} />}
              </>
            )
          }
        />

        {mine.length > 0 && (
          <StatGroup
            compact
            className="sm:max-w-md"
            stats={[
              { label: 'Approved', value: summary.approved },
              { label: 'Rewritten', value: summary.rewritten },
              { label: 'Judge score', value: summary.judgeScore },
            ]}
          />
        )}

        {shown.length === 0 ? (
          isLoading || !gen ? (
            <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-fg-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading problems…
            </p>
          ) : (
            <EmptyState
              icon={<Code2 className="h-5 w-5" aria-hidden />}
              title={done ? 'No problems passed the judge' : 'No approved problems yet'}
              description={stopped ?? (done ? 'The judge sent back every problem in this run.' : 'Problems are still being written and judged.')}
              action={
                done ? (
                  <Button onClick={generateMore}>Generate more</Button>
                ) : (
                  // Progress sends you straight back here once any problem exists, so offer it only before that.
                  codingRunPath(id, gen).endsWith('/progress') && <Button onClick={() => router.push(`/generate-coding/${id}/progress`)}>View progress</Button>
                )
              }
            />
          )
        ) : (
          <div className="flex flex-col gap-3" aria-live="polite">
            {shown.map((q) => (
              <ProblemRow key={q.id} question={q} generationId={id} />
            ))}
            {stopped && (
              <Card role="alert" className="border-danger/40 bg-danger-soft text-sm text-danger-fg">
                {stopped}
              </Card>
            )}
            {gen && !done && pending === 0 && (
              <Card role="status" className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 flex-none animate-spin text-brand-fg" aria-hidden />
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-medium text-fg">More problems are being written…</p>
                  <p className="text-xs text-fg-muted">
                    {stats?.generating ?? 0} being written, {stats?.reviewing ?? 0} with the judge
                  </p>
                </div>
              </Card>
            )}
          </div>
        )}
      </PageBody>
      {canExport && <ExportBar formats={['json']} onExport={onExport} busy={exporting ? 'json' : undefined} secondary={{ label: 'Generate more', onClick: generateMore }} />}
    </AppFrame>
  );
}
