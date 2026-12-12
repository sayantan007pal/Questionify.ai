'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppFrame } from '@/components/AppFrame';
import { StatusBadge } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { Stepper } from '@/design-system/components/Misc';
import { PipelineStages, ProgressBar } from '@/design-system/components/Progress';
import { PageBody, PageHeader } from '@/design-system/patterns/AppShell';
import { QuestionCard } from '@/design-system/patterns/QuestionCard';
import { pipelineStages, toPipelineStatus } from '@/lib/pipeline';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { pollProgress } from '@/store/slices/generationSlice';
import { fetchQuestionsIncremental } from '@/store/slices/questionsSlice';
import { generationTitle } from '../../../dashboard/generationSummary';
import { progressCounts } from '../flow';
import { FailedNotice, GenerationNotFound, PageLoading, useGeneration } from '../shared';

export default function ProgressPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { generation, missing } = useGeneration(id);
  const questions = useAppSelector((s) => s.questions.questions);

  const status = generation?.status ?? 'pending';
  const running = !missing && status !== 'completed' && status !== 'failed';
  const approvedCount = generation?.questionStats?.approved ?? 0;
  const resultsHref = generation?.questionCategory === 'coding' ? `/generate-coding/${id}/results` : `/generate/${id}/results`;

  // Counts and stages come only from the progress endpoint: fetch them now, then every 8 s while the run continues.
  const loaded = !!generation;
  useEffect(() => {
    if (loaded) dispatch(pollProgress(id));
  }, [dispatch, id, loaded]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => dispatch(pollProgress(id)), 8000);
    return () => clearInterval(timer);
  }, [dispatch, id, running]);

  // Approved questions arrive while the run continues.
  useEffect(() => {
    if (approvedCount > 0) dispatch(fetchQuestionsIncremental(id));
  }, [dispatch, id, approvedCount]);

  useEffect(() => {
    if (status !== 'completed') return;
    const timer = setTimeout(() => router.replace(resultsHref), 1000);
    return () => clearTimeout(timer);
  }, [status, resultsHref, router]);

  if (!generation) {
    return (
      <AppFrame active="text" mobileTitle="Progress" mobileBackHref="/dashboard">
        <PageBody>{missing ? <GenerationNotFound /> : <PageLoading />}</PageBody>
      </AppFrame>
    );
  }

  const title = generationTitle(generation, 'text');
  const target = generation.tracking?.totalQuestions || generation.requirements?.questionsPerFile || 0;
  const counts = progressCounts(generation.questionStats, target);
  const approved = questions.filter((q) => q.generationId === id && q.status === 'approved');
  const failed = status === 'failed';

  const actions =
    status === 'completed' ? (
      <Button className="h-11 flex-1 sm:h-10 sm:flex-none" onClick={() => router.replace(resultsHref)}>
        View results
      </Button>
    ) : running && approvedCount > 0 ? (
      // Results handles a running run: edit, copy and regenerate what is approved so far.
      <Button variant="secondary" className="h-11 flex-1 sm:h-10 sm:flex-none" onClick={() => router.push(resultsHref)}>
        Open results
      </Button>
    ) : failed ? (
      <>
        <Button variant="secondary" className="h-11 flex-1 sm:h-10 sm:flex-none" onClick={() => router.push(`/generate/${id}/review`)}>
          Edit requirements
        </Button>
        <Button className="h-11 flex-1 sm:h-10 sm:flex-none" onClick={() => router.push('/generate')}>
          Start new generation
        </Button>
      </>
    ) : undefined;

  return (
    <AppFrame active="text" mobileTitle={title} mobileBackHref="/dashboard">
      <PageBody>
        <div className="flex flex-col gap-4">
          <Stepper steps={['Source', 'Clarify', 'Generate']} current={2} />
          <PageHeader
            eyebrow={target ? `text · ${target} questions` : 'text'}
            title={<span className="[overflow-wrap:anywhere]">{title}</span>}
            meta={<StatusBadge status={toPipelineStatus(status)} className="mt-1" />}
            actions={actions}
          />
        </div>

        {failed && <FailedNotice message={generation.errorMessage} />}

        <Card padding="lg" className="flex flex-col gap-5">
          {!failed && <ProgressBar value={generation.progress ?? 0} label="Overall progress" showLabel size="md" />}
          <PipelineStages stages={pipelineStages('text', status, generation.tracking)} />
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ['Approved', counts.approved, 'text-success-fg'],
                ['With the judge', counts.reviewing, 'text-warning-fg'],
                ['Being written', counts.writing, 'text-brand-fg'],
                ['Sent back', counts.rejected, 'text-danger-fg'],
              ] as const
            ).map(([label, value, tone]) => (
              <div key={label} className="flex flex-col gap-0.5 rounded-lg bg-surface-2 px-3 py-2.5">
                <dt className="text-xs text-fg-muted">{label}</dt>
                <dd className={`font-heading text-xl font-semibold ${tone}`}>
                  {value}
                  {counts.total > 0 && <span className="text-sm font-normal text-fg-muted"> / {counts.total}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <section aria-labelledby="arrived" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="arrived" className="font-heading text-lg font-semibold text-fg">
              Approved so far
            </h2>
            {running && <span className="text-sm text-fg-muted">Updates every few seconds</span>}
          </div>
          {/* Announce arrivals only: a live region around the cards would also read out a card being opened. */}
          <p className="sr-only" role="status">
            {approved.length} approved
          </p>
          <div className="flex flex-col gap-3">
            {approved.map((q, i) => (
              <QuestionCard key={q.id} question={q} index={i + 1} />
            ))}
            {running &&
              Array.from({ length: Math.min(2, Math.max(0, counts.total - approved.length)) }).map((_, i) => (
                <div key={i} className="h-[92px] animate-pulse rounded-xl border border-dashed border-line bg-surface/60" aria-hidden />
              ))}
            {!running && approvedCount === 0 && <p className="text-sm text-fg-muted">No questions were approved in this run.</p>}
          </div>
        </section>
      </PageBody>
    </AppFrame>
  );
}
