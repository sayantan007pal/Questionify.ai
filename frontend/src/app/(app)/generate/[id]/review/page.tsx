'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ArrowLeft, ChevronDown, Sparkles } from 'lucide-react';
import { AppFrame } from '@/components/AppFrame';
import { Badge, questionTypeLabel } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { ChipGroup, RadioCardGroup } from '@/design-system/components/Choice';
import { TextArea, TextField } from '@/design-system/components/Field';
import { Stepper } from '@/design-system/components/Misc';
import { PageBody } from '@/design-system/patterns/AppShell';
import { ChatComposer, ChatMessage, TypingIndicator } from '@/design-system/patterns/Chat';
import { FORMAT_LABELS } from '@/design-system/patterns/Export';
import { cn } from '@/lib/utils';
import { clampQuestionCount, DEFAULT_QUESTION_COUNT, MAX_QUESTION_COUNT, MIN_QUESTION_COUNT, parseQuestionCountInput } from '@/lib/questionCountInput';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchConversation, sendMessage, startClarification, startGeneration, updateRequirements } from '@/store/slices/generationSlice';
import type { DifficultyLevel, OutputFormat, QuestionType, Requirements } from '@/types';
import { generationHref } from '../flow';
import { GenerationNotFound, PageLoading, useGeneration } from '../shared';

/** The backend lets generation start after this many rounds, or earlier once the AI has full context. */
const REQUIRED_ROUNDS = 2;

const DIFFICULTIES: { value: DifficultyLevel; label: string; description: string }[] = [
  { value: 'auto', label: 'Auto-detect', description: 'AI determines difficulty' },
  { value: 'easy', label: 'Easy', description: 'Basic recall' },
  { value: 'medium', label: 'Medium', description: 'Application & analysis' },
  { value: 'hard', label: 'Hard', description: 'Evaluation & synthesis' },
];
const TYPES: QuestionType[] = ['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'];
const FORMATS: OutputFormat[] = ['pdf', 'docx', 'json', 'csv', 'txt'];
/** The backend only lets requirements change and generation start from these. */
const EDITABLE = ['pending', 'clarifying', 'failed'];

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const userName = useAppSelector((s) => s.auth.user?.name) || 'You';
  const { generation, missing } = useGeneration(id);
  const { conversation, clarificationStatus, readyToGenerate } = useAppSelector((s) => s.generation);

  // The store may still hold the chat of the generation viewed before this one.
  const loaded = conversation?.generationId === id;
  const messages = loaded ? conversation.messages : [];
  const ready = loaded && readyToGenerate;
  const rounds = loaded ? clarificationStatus?.roundsCompleted ?? 0 : 0;

  /** The message being sent, and how many messages the chat had before it. */
  const [pending, setPending] = useState<{ text: string; after: number } | null>(null);
  // Once the saved chat arrives it holds this message and the reply, so they must not show twice.
  const unsaved = pending && messages.length === pending.after;
  /** The AI's reply while it is still being written. */
  const [reply, setReply] = useState('');
  // If the AI's opening questions fail, the user can still write first: sending creates the conversation.
  const [openFailed, setOpenFailed] = useState(false);
  const waiting = !loaded && !openFailed;
  const [starting, setStarting] = useState(false);
  const [open, setOpen] = useState(false);
  const [req, setReq] = useState<Requirements | null>(null);
  const [countInput, setCountInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpenFailed(false);
    dispatch(fetchConversation(id))
      .unwrap()
      // No conversation yet: the AI opens one with its first questions.
      .catch(() =>
        dispatch(startClarification({ generationId: id, onText: setReply }))
          .unwrap()
          .catch((e) => {
            setOpenFailed(true);
            toast.error(typeof e === 'string' ? e : 'Could not start the clarification chat');
          })
          .finally(() => setReply('')),
      );
  }, [dispatch, id]);

  // A run that has started (or finished) can no longer be edited here.
  const status = generation?.status;
  useEffect(() => {
    if (status && !EDITABLE.includes(status)) router.replace(generationHref(id, status, generation?.questionCategory));
  }, [status, id, generation?.questionCategory, router]);

  useEffect(() => {
    if (!generation) return;
    const r = generation.requirements;
    const count = r?.questionsPerFile || DEFAULT_QUESTION_COUNT;
    setReq({
      topic: r?.topic ?? '',
      useCase: r?.useCase ?? '',
      difficultyLevel: r?.difficultyLevel ?? 'auto',
      questionTypes: r?.questionTypes ?? ['mcq', 'short_answer'],
      questionsPerFile: count,
      outputFormats: r?.outputFormats ?? ['pdf'],
      additionalInstructions: r?.additionalInstructions ?? '',
    });
    setCountInput(String(count));
  }, [generation]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, pending, reply]);

  useEffect(() => {
    if (ready) toast.success('Clarification complete. You can generate your questions now.');
  }, [ready]);

  const send = (message: string) => {
    setPending({ text: message, after: messages.length });
    return dispatch(sendMessage({ generationId: id, message, onText: setReply }))
      .unwrap()
      .catch((e) => {
        toast.error(typeof e === 'string' ? e : 'Failed to send message');
        throw e;
      })
      .finally(() => {
        setPending(null);
        setReply('');
      });
  };

  const set = (patch: Partial<Requirements>) => setReq((r) => (r ? { ...r, ...patch } : r));

  const start = async () => {
    if (!req) return;
    const problem = !req.questionTypes.length ? 'Please select at least one question type' : !req.outputFormats.length ? 'Please select at least one output format' : null;
    if (problem) {
      setOpen(true);
      toast.error(problem);
      return;
    }
    setStarting(true);
    try {
      const questionsPerFile = parseQuestionCountInput(countInput, req.questionsPerFile || DEFAULT_QUESTION_COUNT);
      setCountInput(String(questionsPerFile));
      await dispatch(updateRequirements({ id, requirements: { ...req, questionsPerFile } })).unwrap();
      await dispatch(startGeneration(id)).unwrap();
      toast.success('Generation started! Tracking progress...');
      // Replace: going back to a started run's chat would offer a Generate that can only fail.
      router.replace(`/generate/${id}/progress`);
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Failed to start generation');
    } finally {
      setStarting(false);
    }
  };

  if (!generation || !req) {
    return (
      <AppFrame active="text" mobileTitle="Clarify" mobileBackHref="/generate" hideBottomNav>
        <PageBody width="narrow">{missing ? <GenerationNotFound /> : <PageLoading />}</PageBody>
      </AppFrame>
    );
  }

  const summary = [
    `${req.questionsPerFile} question${req.questionsPerFile === 1 ? '' : 's'}`,
    DIFFICULTIES.find((d) => d.value === req.difficultyLevel)?.label,
    req.questionTypes.map(questionTypeLabel).join(', '),
    req.outputFormats.map((f) => FORMAT_LABELS[f]).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <AppFrame active="text" mobileTitle="Clarify" mobileBackHref="/generate" hideBottomNav>
      <PageBody width="narrow" className="pb-36 sm:pb-8">
        <div className="flex flex-col gap-4">
          <Stepper steps={['Source', 'Clarify', 'Generate']} current={1} />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-fg sm:text-[28px]">A few questions first</h1>
              <p className="text-sm text-fg-muted">Answer so the questions fit your class. You can skip once the AI is ready.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-code text-xs text-fg-muted">
                round {Math.min(rounds, REQUIRED_ROUNDS)}/{REQUIRED_ROUNDS}
              </span>
              {ready ? <Badge tone="success">AI ready</Badge> : <Badge tone="violet">Needs more context</Badge>}
            </div>
          </div>
        </div>

        <Card padding="none" className="flex flex-col">
          <div className="flex flex-col gap-5 p-4 sm:p-6" aria-live="polite" aria-busy={!!reply}>
            {messages.map((m, i) => (
              <ChatMessage key={i} message={m} userName={userName} />
            ))}
            {unsaved && <ChatMessage message={{ role: 'user', content: pending.text, timestamp: new Date().toISOString() }} userName={userName} />}
            {(unsaved || waiting) &&
              (reply ? <ChatMessage message={{ role: 'assistant', content: reply, timestamp: new Date().toISOString() }} /> : <TypingIndicator />)}
            <div ref={endRef} />
          </div>
          <div className="border-t border-line-subtle p-3 sm:p-4">
            <ChatComposer
              onSend={send}
              disabled={waiting || !!pending}
              hint={
                ready
                  ? 'You can keep chatting, or generate now.'
                  : openFailed && !loaded
                    ? 'The AI could not open the chat. Describe what you need and it will reply.'
                    : 'Enter sends · Shift + Enter for a new line'
              }
            />
          </div>
        </Card>

        <Card padding="none" as="section">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="requirements"
            className="flex w-full items-center gap-3 rounded-xl p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:px-6"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-heading text-base font-semibold text-fg">Requirements</span>
              <span className="text-sm text-fg-muted">{summary}</span>
            </span>
            <ChevronDown className={cn('h-5 w-5 flex-none text-fg-muted transition-transform', open && 'rotate-180')} aria-hidden />
          </button>
          <div id="requirements" hidden={!open} className={cn('flex-col gap-5 border-t border-line-subtle p-4 sm:p-6', open && 'flex')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Topic" value={req.topic} onChange={(e) => set({ topic: e.target.value })} />
              <TextField label="Use case" value={req.useCase} onChange={(e) => set({ useCase: e.target.value })} />
            </div>
            <RadioCardGroup label="Difficulty" options={DIFFICULTIES} value={req.difficultyLevel} onChange={(difficultyLevel) => set({ difficultyLevel })} />
            <div className="flex flex-col gap-1">
              <ChipGroup
                label="Question types"
                options={TYPES.map((t) => ({ value: t, label: questionTypeLabel(t) }))}
                value={req.questionTypes}
                onChange={(questionTypes) => set({ questionTypes })}
              />
              {!req.questionTypes.length && <p className="text-xs text-danger-fg">Pick at least one question type.</p>}
            </div>
            {!!generation.extractedTopics?.length && (
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-medium text-fg">Topics found in your source</span>
                <div className="flex flex-wrap gap-1.5">
                  {generation.extractedTopics.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </div>
              </div>
            )}
            <TextArea
              label="Additional instructions"
              labelNote="optional"
              rows={3}
              placeholder="Any specific requirements or preferences…"
              value={req.additionalInstructions ?? ''}
              onChange={(e) => set({ additionalInstructions: e.target.value })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <ChipGroup
                  label="File formats"
                  options={FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] }))}
                  value={req.outputFormats}
                  onChange={(outputFormats) => set({ outputFormats })}
                />
                {!req.outputFormats.length && <p className="text-xs text-danger-fg">Pick at least one format.</p>}
              </div>
              <TextField
                label="Questions per file"
                type="number"
                inputMode="numeric"
                min={MIN_QUESTION_COUNT}
                max={MAX_QUESTION_COUNT}
                value={countInput}
                hint={req.questionsPerFile > 1 ? `Will generate ${req.questionsPerFile} questions total` : 'Will generate 1 question'}
                onChange={(e) => {
                  setCountInput(e.target.value);
                  const parsed = parseInt(e.target.value, 10);
                  if (!Number.isNaN(parsed)) set({ questionsPerFile: clampQuestionCount(parsed) });
                }}
                onBlur={() => {
                  const n = parseQuestionCountInput(countInput, req.questionsPerFile || DEFAULT_QUESTION_COUNT);
                  set({ questionsPerFile: n });
                  setCountInput(String(n));
                }}
              />
            </div>
          </div>
        </Card>

        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 sm:static sm:justify-between sm:border-0 sm:bg-transparent sm:p-0">
          <Button variant="secondary" size="lg" leftIcon={<ArrowLeft className="h-[18px] w-[18px]" />} className="flex-1 sm:flex-none" onClick={() => router.push('/generate')}>
            <span className="sm:hidden">Back</span>
            <span className="hidden sm:inline">Back to source</span>
          </Button>
          <Button size="lg" disabled={!ready} loading={starting} leftIcon={<Sparkles className="h-[18px] w-[18px]" />} className="flex-[2] sm:flex-none" onClick={start}>
            Generate questions
          </Button>
        </div>
      </PageBody>
    </AppFrame>
  );
}
