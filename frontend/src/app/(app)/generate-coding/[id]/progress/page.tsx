'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AlertCircle, Loader2 } from 'lucide-react';
import { AppFrame } from '@/components/AppFrame';
import { StatusBadge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Stepper } from '@/design-system/components/Misc';
import { PipelineStages, ProgressBar } from '@/design-system/components/Progress';
import { PageBody, PageHeader } from '@/design-system/patterns/AppShell';
import { pipelineStages, toPipelineStatus } from '@/lib/pipeline';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCodingGenerationStatus } from '@/store/slices/codingGenerationSlice';
import { fetchCodingQuestionsIncremental } from '@/store/slices/codingQuestionsSlice';
import { ProblemRow } from '../ProblemRow';
import { RunNotFound } from '../RunNotFound';
import { useRunTitle } from '../useRunTitle';

const POLL_MS = 8000;

export default function CodingGenerationProgressPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const id = useParams().id as string;
  const current = useAppSelector((s) => s.codingGeneration.currentGeneration);
  const questions = useAppSelector((s) => s.codingQuestions.questions);
  const runTitle = useRunTitle(id);
  const [notFound, setNotFound] = useState(false);

  // Only this run's data; the store may still hold the last run viewed.
  const gen = current?.generationId === id ? current : null;
  const status = gen?.status ?? 'pending';
  const failed = status === 'failed';
  const complete = status === 'completed';
  const stopped = failed || complete || notFound;

  useEffect(() => {
    if (!id) return;
    setNotFound(false);
    dispatch(fetchCodingGenerationStatus(id))
      .unwrap()
      .catch(() => setNotFound(true));
    dispatch(fetchCodingQuestionsIncremental(id));
  }, [id, dispatch]);

  useEffect(() => {
    if (!id || stopped) return;
    const timer = setInterval(() => {
      dispatch(fetchCodingGenerationStatus(id));
      dispatch(fetchCodingQuestionsIncremental(id));
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [id, stopped, dispatch]);

  useEffect(() => {
    if (!complete) return;
    // replace, so Back from results does not land here and bounce forward again
    const timer = setTimeout(() => router.replace(`/generate-coding/${id}/results`), 1500);
    return () => clearTimeout(timer);
  }, [complete, id, router]);

  const stats = gen?.questionStats;
  const total = gen?.tracking?.totalQuestions || gen?.jdRequirements?.questionsCount || stats?.total || 0;
  const approved = questions.filter((q) => q.generationId === id && q.status === 'approved').sort((a, b) => a.order - b.order);
  const title = runTitle || gen?.jdRequirements?.targetRole || 'Coding problems';
  const n = (k: keyof NonNullable<typeof stats>) => stats?.[k] ?? 0;
  // The template's four tiles; running tests counts as with the judge, rewrites and queued as being written.
  const counts: [string, number, string][] = [
    ['Approved', n('approved'), 'text-success-fg'],
    ['With the judge', n('reviewing') + n('executing'), 'text-warning-fg'],
    ['Being written', n('generating') + n('regenerating') + n('pending'), 'text-brand-fg'],
    ['Sent back', n('rejected'), 'text-danger-fg'],
  ];

  if (notFound) {
    return (
      <AppFrame active="coding" mobileTitle="Coding generation" mobileBackHref="/generations">
        <PageBody width="narrow">
          <RunNotFound />
        </PageBody>
      </AppFrame>
    );
  }

  return (
    <AppFrame active="coding" mobileTitle={title} mobileBackHref="/dashboard">
      <PageBody>
        <div className="flex flex-col gap-4">
          <Stepper steps={['Source', 'Generate']} current={1} />
          <PageHeader
            eyebrow={total > 0 ? `coding · ${total} problems` : 'coding'}
            title={title}
            description={failed || complete ? undefined : 'Writing problems from the job description. This may take a few minutes.'}
            meta={gen && <StatusBadge status={toPipelineStatus(status)} className="mt-1" />}
            actions={
              // Results handles a running run too: copy and export what is approved so far.
              !stopped &&
              approved.length > 0 && (
                <Button variant="secondary" className="h-11 flex-1 sm:h-10 sm:flex-none" onClick={() => router.push(`/generate-coding/${id}/results`)}>
                  Open results
                </Button>
              )
            }
          />
        </div>

        {failed && (
          <Card padding="lg" className="flex flex-col items-start gap-3 border-danger/40 bg-danger-soft" role="alert">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-danger-fg">
              <AlertCircle className="h-[18px] w-[18px]" aria-hidden />
              Generation failed
            </h2>
            <p className="text-sm text-fg">{gen?.errorMessage || 'An error occurred during generation.'}</p>
            <Button onClick={() => router.push('/generate-coding')}>Try again</Button>
          </Card>
        )}

        {complete && (
          <Card padding="lg" role="status" className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-fg">
              Done. {stats?.approved ?? 0} coding problems passed the judge. Opening results…
            </p>
            <Button onClick={() => router.push(`/generate-coding/${id}/results`)}>View problems</Button>
          </Card>
        )}

        <Card padding="lg" className="flex flex-col gap-5">
          {gen ? (
            <>
              <ProgressBar value={gen.progress ?? 0} label="Overall progress" showLabel size="md" tone={failed ? 'danger' : 'brand'} />
              <PipelineStages stages={pipelineStages('coding', status, gen.tracking)} />
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {counts.map(([label, value, tone]) => (
                  <div key={label} className="flex flex-col gap-0.5 rounded-lg bg-surface-2 px-3 py-2.5">
                    <dt className="text-xs text-fg-muted">{label}</dt>
                    <dd className={`font-heading text-xl font-semibold ${tone}`}>
                      {value}
                      {total > 0 && <span className="text-sm font-normal text-fg-muted"> / {total}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p role="status" className="flex items-center gap-2 text-sm text-fg-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading progress…
            </p>
          )}
        </Card>

        <section aria-labelledby="arrived" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id="arrived" className="font-heading text-lg font-semibold text-fg">
              Approved so far
            </h2>
            {!stopped && <span className="text-sm text-fg-muted">Updates every few seconds</span>}
          </div>
          <div className="flex flex-col gap-3" aria-live="polite">
            {approved.map((q) => (
              <ProblemRow key={q.id} question={q} generationId={id} />
            ))}
            {!stopped &&
              Array.from({ length: Math.max(0, total - approved.length) })
                .slice(0, 2)
                .map((_, i) => <div key={i} className="h-[92px] animate-pulse rounded-xl border border-dashed border-line bg-surface/60" aria-hidden />)}
            {failed && approved.length === 0 && <p className="text-sm text-fg-muted">No problems passed the judge before the run stopped.</p>}
          </div>
        </section>
      </PageBody>
    </AppFrame>
  );
}
