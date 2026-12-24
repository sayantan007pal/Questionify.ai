'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Loader2, RefreshCw, Settings2 } from 'lucide-react';
import { AppFrame } from '@/components/AppFrame';
import { StatusBadge, questionTypeLabel } from '@/design-system/components/Badge';
import { Button, IconButton } from '@/design-system/components/Button';
import { Card, StatGroup } from '@/design-system/components/Card';
import { ChipGroup } from '@/design-system/components/Choice';
import { TextArea } from '@/design-system/components/Field';
import { EmptyState } from '@/design-system/components/Misc';
import { PageBody, PageHeader } from '@/design-system/patterns/AppShell';
import { ExportBar, ExportButtons, FORMAT_LABELS } from '@/design-system/patterns/Export';
import { QuestionCard } from '@/design-system/patterns/QuestionCard';
import { filesAPI } from '@/lib/api';
import { toPipelineStatus } from '@/lib/pipeline';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { pollProgress } from '@/store/slices/generationSlice';
import {
  bulkRegenerateQuestions,
  deleteQuestion,
  fetchQuestionsByGeneration,
  fetchQuestionsIncremental,
  regenerateQuestion,
  updateQuestion,
} from '@/store/slices/questionsSlice';
import type { OutputFormat, Question, QuestionType } from '@/types';
import { generationTitle } from '../../../dashboard/generationSummary';
import { questionText } from '../flow';
import { FailedNotice, GenerationNotFound, PageLoading, useGeneration } from '../shared';

const FORMATS: OutputFormat[] = ['pdf', 'docx', 'json', 'csv', 'txt'];

/** An open edit or regenerate form, which takes the place of its question card. */
type Panel = { id: string; mode: 'edit' | 'regenerate'; text: string };

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { generation, missing } = useGeneration(id);
  const allQuestions = useAppSelector((s) => s.questions.questions);

  const [filter, setFilter] = useState<string[]>(['all']);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState<OutputFormat>();
  const [fetched, setFetched] = useState(false);

  const status = generation?.status;
  const running = !!status && status !== 'completed' && status !== 'failed';
  const canExport = status === 'completed';
  // The backend only accepts new requirements for a failed run (or one not started yet).
  const canEdit = status === 'failed';
  const reviewHref = `/generate/${id}/review`;

  useEffect(() => {
    setFetched(false);
    dispatch(fetchQuestionsByGeneration(id)).finally(() => setFetched(true));
  }, [dispatch, id]);

  // While the run continues, new questions are merged in without disturbing the list.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      dispatch(pollProgress(id));
      dispatch(fetchQuestionsIncremental(id));
    }, 5000);
    return () => clearInterval(timer);
  }, [dispatch, id, running]);

  // The store may still hold the questions of the generation viewed before this one.
  const questions = useMemo(() => allQuestions.filter((q) => q.generationId === id), [allQuestions, id]);
  const counts = useMemo(() => {
    const c: Partial<Record<QuestionType, number>> = {};
    questions.forEach((q) => (c[q.type] = (c[q.type] ?? 0) + 1));
    return c;
  }, [questions]);

  if (!generation) {
    return (
      <AppFrame active="history" mobileTitle="Results" mobileBackHref="/dashboard">
        <PageBody>{missing ? <GenerationNotFound /> : <PageLoading />}</PageBody>
      </AppFrame>
    );
  }

  const shown = filter[0] === 'all' ? questions : questions.filter((q) => q.type === filter[0]);
  const req = generation.requirements;
  const difficulty = req?.difficultyLevel === 'auto' ? 'Auto difficulty' : req?.difficultyLevel?.replace(/^./, (c) => c.toUpperCase());
  const subtitle = [`${questions.length} question${questions.length === 1 ? '' : 's'}`, difficulty, req?.useCase]
    .filter(Boolean)
    .join(' · ');
  const stats = generation.questionStats;

  const liveStatus = `${questions.length} question${questions.length === 1 ? '' : 's'}${running ? ', run in progress' : canExport ? ', run completed, export ready' : ''}`;

  const markBusy = (ids: string[], on: boolean) => setBusyIds((b) => (on ? [...b, ...ids] : b.filter((x) => !ids.includes(x))));

  const toggleSelecting = () => {
    setSelecting((s) => !s);
    setSelected([]);
  };

  const exportAs = async (format: OutputFormat) => {
    if (exporting) return;
    setExporting(format);
    try {
      const res = await filesAPI.generate({ generationId: id, formats: [format] });
      const file = res.data?.data?.files?.[0];
      const url: string | undefined = file?.id && (await filesAPI.getDownloadUrl(file.id)).data?.data?.downloadUrl;
      if (!url) throw new Error('No download URL');
      if (url.includes('/api/files/') && url.includes('/stream')) {
        // Local storage streams the file through the API, which needs the session token.
        const response = await fetch(url, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
        if (!response.ok) throw new Error('Download failed');
        const href = URL.createObjectURL(await response.blob());
        const a = Object.assign(document.createElement('a'), { href, download: file.fileName || `questions.${format}` });
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(href);
        toast.success(`${FORMAT_LABELS[format]} file downloaded!`);
      } else {
        // S3 signed URL.
        window.open(url, '_blank');
        toast.success(`${FORMAT_LABELS[format]} file ready for download`);
      }
    } catch {
      toast.error('Failed to generate file');
    } finally {
      setExporting(undefined);
    }
  };

  /** Closes the edit or regenerate form and puts focus back on the card that replaces it. */
  const closePanel = (qid: string) => {
    setPanel((p) => (p?.id === qid ? null : p));
    // Only if focus went with the form, not if the user has moved on meanwhile.
    setTimeout(() => document.activeElement === document.body && document.querySelector<HTMLElement>(`#q-${qid} button`)?.focus());
  };

  const copy = (q: Question) =>
    navigator.clipboard.writeText(questionText(q)).then(
      () => toast.success('Copied to clipboard'),
      () => toast.error('Could not copy the question'),
    );

  const remove = async (q: Question, n: number) => {
    if (!window.confirm(`Delete Q${n}? This cannot be undone.`)) return;
    try {
      await dispatch(deleteQuestion(q.id)).unwrap();
      setSelected((s) => s.filter((x) => x !== q.id));
      toast.success('Question deleted');
    } catch {
      toast.error('Failed to delete question');
    }
  };

  const savePanel = async () => {
    if (!panel) return;
    const { id: qid, mode, text } = panel;
    if (mode === 'edit') {
      if (!text.trim()) return toast.error('The question cannot be empty');
      setSaving(true);
      try {
        await dispatch(updateQuestion({ id: qid, data: { content: text } })).unwrap();
        closePanel(qid);
        toast.success('Question updated');
      } catch {
        toast.error('Failed to update question');
      } finally {
        setSaving(false);
      }
      return;
    }
    // Regenerating takes a while: close the form and show progress on the card.
    closePanel(qid);
    markBusy([qid], true);
    try {
      await dispatch(regenerateQuestion({ id: qid, feedback: text.trim() || undefined })).unwrap();
      toast.success('Question regenerated');
    } catch (e) {
      toast.error(typeof e === 'string' ? e : 'Failed to regenerate question');
    } finally {
      markBusy([qid], false);
    }
  };

  const regenerateSelected = async () => {
    const ids = selected;
    setSelecting(false);
    setSelected([]);
    markBusy(ids, true);
    try {
      await toast.promise(dispatch(bulkRegenerateQuestions({ generationId: id, questionIds: ids })).unwrap(), {
        loading: `Regenerating ${ids.length} question${ids.length === 1 ? '' : 's'}…`,
        success: `${ids.length} question${ids.length === 1 ? '' : 's'} regenerated`,
        error: (e) => (typeof e === 'string' ? e : 'Failed to regenerate questions'),
      });
    } catch {
      // Some may have been rewritten before the failure.
      dispatch(fetchQuestionsIncremental(id));
    } finally {
      markBusy(ids, false);
    }
  };

  return (
    <AppFrame
      active="history"
      mobileTitle="Results"
      mobileBackHref="/dashboard"
      hideBottomNav={canExport || selecting}
      mobileActions={canEdit && <IconButton label="Edit requirements" size="lg" icon={<Settings2 className="h-5 w-5" />} onClick={() => router.push(reviewHref)} />}
    >
      <PageBody className={canExport || selecting ? 'pb-28 sm:pb-8' : undefined}>
        <PageHeader
          eyebrow={`text · ${status}`}
          title={<span className="[overflow-wrap:anywhere]">{generationTitle(generation, 'text')}</span>}
          description={subtitle}
          actions={canExport && <ExportButtons formats={FORMATS} onExport={exportAs} busy={exporting} />}
        />

        {status === 'failed' && <FailedNotice message={generation.errorMessage} />}
        {running && (
          <Card className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusBadge status={toPipelineStatus(status)} />
            <span className="text-sm text-fg-muted">
              {stats?.approved ?? 0} ready · {(stats?.generating ?? 0) + (stats?.reviewing ?? 0)} processing
              {req?.questionsPerFile ? ` / ~${req.questionsPerFile} targeted` : ''}. New questions appear here as they arrive; export opens when the run completes.
            </span>
          </Card>
        )}

        {questions.length > 0 && (
          <StatGroup
            compact
            className="sm:max-w-md"
            stats={[
              { label: 'Questions', value: questions.length },
              { label: 'Approved', value: questions.filter((q) => q.status === 'approved').length },
              { label: 'Edited', value: questions.filter((q) => q.isEdited).length },
            ]}
          />
        )}

        <div className="flex flex-wrap items-end justify-between gap-3">
          {questions.length > 0 && (
            <ChipGroup
              label="Filter by type"
              hideLabel
              mode="single"
              scroll
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All', meta: questions.length },
                ...(Object.keys(counts) as QuestionType[]).map((t) => ({ value: t, label: questionTypeLabel(t), meta: counts[t] })),
              ]}
            />
          )}
          <div className="flex gap-2">
            {selecting && selected.length > 0 && (
              <Button variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />} className="hidden sm:inline-flex" onClick={regenerateSelected}>
                Regenerate {selected.length}
              </Button>
            )}
            {questions.length > 0 && (
              <Button variant="ghost" className={canExport || selecting ? 'hidden sm:inline-flex' : 'h-11 sm:h-10'} onClick={toggleSelecting}>
                {selecting ? 'Done' : 'Select'}
              </Button>
            )}
            {canEdit && (
              <Button variant="ghost" leftIcon={<Settings2 className="h-4 w-4" />} className="hidden lg:inline-flex" onClick={() => router.push(reviewHref)}>
                Edit requirements
              </Button>
            )}
          </div>
        </div>

        {!fetched && questions.length === 0 ? (
          <div className="flex justify-center py-12" role="status">
            <Loader2 className="h-6 w-6 animate-spin text-fg-muted" aria-hidden />
            <span className="sr-only">Loading questions</span>
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            title={running ? 'No questions yet' : 'No questions found'}
            description={running ? 'Questions appear here as they pass the judge.' : undefined}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {shown.map((q) => {
              const n = questions.indexOf(q) + 1;
              if (panel?.id === q.id) {
                const edit = panel.mode === 'edit';
                return (
                  <Card key={q.id} id={`q-${q.id}`} as="article" className="flex flex-col gap-3 [overflow-wrap:anywhere]">
                    {!edit && <p className="text-[15px] font-medium leading-relaxed text-fg">{q.content}</p>}
                    <TextArea
                      label={edit ? `Edit question ${n}` : `What should change in Q${n}?`}
                      labelNote={edit ? undefined : 'optional'}
                      hint={edit ? undefined : 'Leave empty for a fresh take on the same concept.'}
                      rows={edit ? 5 : 3}
                      autoFocus
                      value={panel.text}
                      onChange={(e) => setPanel({ ...panel, text: e.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                      <Button variant="ghost" className="h-11 sm:h-10" onClick={() => closePanel(q.id)}>
                        Cancel
                      </Button>
                      <Button variant="secondary" className="h-11 sm:h-10" loading={saving} onClick={savePanel}>
                        {edit ? 'Save' : 'Regenerate'}
                      </Button>
                    </div>
                  </Card>
                );
              }
              return (
                <div key={q.id} id={`q-${q.id}`}>
                  <QuestionCard
                    question={q}
                    index={n}
                    defaultExpanded={q.id === questions[0]?.id || busyIds.includes(q.id)}
                    selectable={selecting}
                    selected={selected.includes(q.id)}
                    onSelectedChange={(on) => setSelected((s) => (on ? [...s, q.id] : s.filter((x) => x !== q.id)))}
                    onEdit={() => setPanel({ id: q.id, mode: 'edit', text: q.content })}
                    onRegenerate={() => setPanel({ id: q.id, mode: 'regenerate', text: '' })}
                    onCopy={copy}
                    onDelete={() => remove(q, n)}
                    regenerating={busyIds.includes(q.id)}
                  />
                </div>
              );
            })}
          </div>
        )}
        <p className="sr-only" role="status">
          {liveStatus}
        </p>
      </PageBody>
      {selecting ? (
        // Phone: the selection's actions stay in reach while the user scrolls and ticks cards.
        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 sm:hidden">
          <Button variant="secondary" size="lg" className="flex-1" onClick={toggleSelecting}>
            Cancel
          </Button>
          <Button size="lg" className="flex-[2]" disabled={!selected.length} leftIcon={<RefreshCw className="h-[18px] w-[18px]" />} onClick={regenerateSelected}>
            Regenerate {selected.length}
          </Button>
        </div>
      ) : (
        canExport && <ExportBar formats={FORMATS} onExport={exportAs} busy={exporting} secondary={{ label: 'Select', onClick: toggleSelecting }} />
      )}
    </AppFrame>
  );
}
