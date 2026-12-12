'use client';

import { useId, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Code2, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { AppFrame } from '@/components/AppFrame';
import { Button } from '@/design-system/components/Button';
import { Card, CardHeader } from '@/design-system/components/Card';
import { ChipGroup, RadioCardGroup, SegmentedControl } from '@/design-system/components/Choice';
import { Select, TagInput, TextArea, TextField } from '@/design-system/components/Field';
import { Stepper } from '@/design-system/components/Misc';
import { PageBody, PageHeader } from '@/design-system/patterns/AppShell';
import { DEFAULT_QUESTION_COUNT, MAX_QUESTION_COUNT, MIN_QUESTION_COUNT, parseQuestionCountInput } from '@/lib/questionCountInput';
import { useAppDispatch } from '@/store/hooks';
import { createCodingGeneration } from '@/store/slices/codingGenerationSlice';
import { createGeneration } from '@/store/slices/generationSlice';
import type { CodingDifficulty, DifficultyLevel, ExperienceLevel, QuestionType } from '@/types';
import {
  CODING_COUNT_DEFAULT,
  CODING_COUNT_MAX,
  CODING_COUNT_MIN,
  SOURCE_MAX,
  SOURCE_MIN,
  codingMissing,
  codingRequest,
  parseCodingCount,
  textRequest,
} from './generateRequest';

type Mode = 'text' | 'coding';

const HREF: Record<Mode, string> = { text: '/generate', coding: '/generate-coding' };

const icon = 'h-[18px] w-[18px]';

/** Set while a create request is in flight; blocks leaving the form and double submits. */
type Busy = { submitting: boolean; setSubmitting: (b: boolean) => void };

/** Step 1 of a generation, shared by /generate (text) and /generate-coding (coding). */
export function GenerateForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const text = mode === 'text';
  const [submitting, setSubmitting] = useState(false);

  return (
    <AppFrame active={mode} mobileTitle="New generation" mobileBackHref="/dashboard">
      <PageBody width="narrow">
        <div className="flex flex-col gap-4">
          {/* The coding flow has no clarify chat: it goes straight to generation. */}
          <Stepper steps={text ? ['Source', 'Clarify', 'Generate'] : ['Source', 'Generate']} current={0} />
          <PageHeader
            title="New generation"
            description={
              text
                ? 'Paste your material and say what you need. A short chat with the AI comes next.'
                : 'Describe the role and, if you have one, paste the job description. We write problems to match.'
            }
          />
        </div>

        <SegmentedControl<Mode>
          label="Question kind"
          size="md"
          fullWidth
          value={mode}
          onChange={(m) => {
            if (m !== mode) router.replace(HREF[m]);
          }}
          options={[
            { value: 'text', label: 'Text questions', disabled: submitting },
            { value: 'coding', label: 'Coding questions', disabled: submitting },
          ]}
        />

        {text ? <TextForm submitting={submitting} setSubmitting={setSubmitting} /> : <CodingForm submitting={submitting} setSubmitting={setSubmitting} />}
      </PageBody>
    </AppFrame>
  );
}

/** Cancel plus the form's primary button; `note` says what still blocks it and is announced as it changes. */
function Actions({ note, busy, disabled, onSubmit, children }: { note?: string; busy: boolean; disabled: boolean; onSubmit: () => void; children: ReactNode }) {
  const router = useRouter();
  const noteId = useId();
  return (
    <div>
      {/* Always rendered (not display:none) so screen readers announce changes to it. */}
      <p id={noteId} aria-live="polite" className="mb-3 text-sm text-fg-muted empty:mb-0 sm:text-right">
        {note}
      </p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {/* The create can't be undone, so there is nothing to cancel once it is sent. */}
        <Button variant="ghost" size="lg" disabled={busy} onClick={() => router.push('/dashboard')}>
          Cancel
        </Button>
        <Button size="lg" loading={busy} disabled={disabled} aria-describedby={note ? noteId : undefined} onClick={onSubmit} rightIcon={<ArrowRight className={icon} aria-hidden />}>
          {children}
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Text */

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'mcq', label: 'Multiple choice' },
  { value: 'short_answer', label: 'Short answer' },
  { value: 'long_answer', label: 'Long answer' },
  { value: 'true_false', label: 'True/False' },
  { value: 'fill_blank', label: 'Fill in the blank' },
];

const DIFFICULTY: { value: DifficultyLevel; label: string; description: string }[] = [
  { value: 'auto', label: 'Auto', description: 'The AI decides' },
  { value: 'easy', label: 'Easy', description: 'Recall and understanding' },
  { value: 'medium', label: 'Medium', description: 'Application and analysis' },
  { value: 'hard', label: 'Hard', description: 'Evaluation and synthesis' },
];

function TextForm({ submitting, setSubmitting }: Busy) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [source, setSource] = useState('');
  const [topic, setTopic] = useState('');
  const [useCase, setUseCase] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('auto');
  const [types, setTypes] = useState<QuestionType[]>(['mcq', 'short_answer']);
  // `count` is the last valid value; `countInput` may be empty while typing.
  const [count, setCount] = useState(DEFAULT_QUESTION_COUNT);
  const [countInput, setCountInput] = useState(String(DEFAULT_QUESTION_COUNT));
  const [instructions, setInstructions] = useState('');

  const tooShort = source.length < SOURCE_MIN;
  const tooLong = source.length > SOURCE_MAX;

  const submit = async () => {
    if (!source.trim()) {
      toast.error('Please paste your source content');
      return;
    }
    setSubmitting(true);
    try {
      const generation = await dispatch(
        createGeneration(
          textRequest({
            sourceContent: source,
            topic,
            useCase,
            difficulty,
            questionTypes: types,
            questionsCount: count,
            additionalInstructions: instructions,
          }),
        ),
      ).unwrap();
      toast.success('Generation created! Proceeding to requirements review...');
      router.push(`/generate/${generation.id}/review`);
      // Stays "submitting" until the next page mounts, so it can't be sent twice.
    } catch {
      toast.error('Failed to create generation');
      setSubmitting(false);
    }
  };

  return (
    <>
      <Card padding="lg" as="section" className="flex flex-col gap-5">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <FileText className={`${icon} text-brand-fg`} aria-hidden />
              Source material
            </span>
          }
          description="Lecture notes, a textbook chapter, an article — 50 to 100,000 characters."
        />
        <TextArea
          label="Source material"
          hideLabel
          rows={8}
          showCount
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="Paste your source content here…"
          hint={source.length > 0 && tooShort ? `Add at least ${SOURCE_MIN} characters.` : 'Tip: more context gives more varied questions.'}
          error={tooLong ? `${source.length.toLocaleString()} characters. Keep it to 100,000 or fewer.` : undefined}
        />
      </Card>

      <Card padding="lg" as="section" className="flex flex-col gap-5">
        <CardHeader title="Requirements" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Topic" labelNote="optional" maxLength={200} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Operating systems" />
          <TextField label="Use" labelNote="optional" value={useCase} onChange={(e) => setUseCase(e.target.value)} placeholder="e.g. Final exam, quiz, practice test" />
        </div>
        <RadioCardGroup label="Difficulty" value={difficulty} onChange={setDifficulty} options={DIFFICULTY} />
        <ChipGroup label="Question types" options={QUESTION_TYPES} value={types} onChange={setTypes} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Number of questions"
            type="number"
            inputMode="numeric"
            min={MIN_QUESTION_COUNT}
            max={MAX_QUESTION_COUNT}
            value={countInput}
            onChange={(e) => {
              const raw = e.target.value;
              setCountInput(raw);
              setCount((c) => parseQuestionCountInput(raw, c));
            }}
            onBlur={() => setCountInput(String(count))}
            hint={`${MIN_QUESTION_COUNT}–${MAX_QUESTION_COUNT}`}
          />
        </div>
        <TextArea
          label="Anything else?"
          labelNote="optional"
          rows={3}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="Any specific requirements or preferences"
        />
      </Card>

      <Actions busy={submitting} disabled={tooShort || tooLong} onSubmit={submit}>
        Continue to clarify
      </Actions>
    </>
  );
}

/* ---------------------------------------------------------------- Coding */

const EXPERIENCE: { value: ExperienceLevel; label: string }[] = [
  { value: 'junior', label: 'Junior (0–2 years)' },
  { value: 'mid', label: 'Mid level (2–5 years)' },
  { value: 'senior', label: 'Senior (5–8 years)' },
  { value: 'lead', label: 'Lead / Staff (8+ years)' },
];

const CODING_DIFFICULTY: { value: CodingDifficulty | 'auto'; label: string }[] = [
  { value: 'auto', label: 'Auto (based on the role)' },
  { value: 'Easy', label: 'Easy' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Hard', label: 'Hard' },
];

const SKILLS = [
  'Arrays', 'Strings', 'Hash Tables', 'Linked Lists', 'Trees', 'Graphs',
  'Dynamic Programming', 'Sorting', 'Searching', 'Recursion', 'Backtracking',
  'Greedy', 'Two Pointers', 'Sliding Window', 'Binary Search', 'BFS', 'DFS',
];

const DOMAINS = [
  'Arrays & Strings', 'Dynamic Programming', 'Graphs & Trees', 'Sorting & Searching', 'Recursion & Backtracking',
  'Greedy Algorithms', 'Hash Maps & Sets', 'Two Pointers', 'Sliding Window', 'Binary Search',
];

const LANGUAGES = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
];

const asOptions = (xs: string[]) => xs.map((x) => ({ value: x, label: x }));

function CodingForm({ submitting, setSubmitting }: Busy) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [jdText, setJdText] = useState('');
  const [companies, setCompanies] = useState<string[]>([]);
  const [targetRole, setTargetRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('mid');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(['python', 'javascript']);
  const [problemDomains, setProblemDomains] = useState<string[]>([]);
  const [difficultyLevel, setDifficultyLevel] = useState<CodingDifficulty | 'auto'>('auto');
  const [count, setCount] = useState(CODING_COUNT_DEFAULT);
  const [countInput, setCountInput] = useState(String(CODING_COUNT_DEFAULT));

  const customSkills = requiredSkills.filter((s) => !SKILLS.includes(s));
  const missing = codingMissing(targetRole, requiredSkills);

  const submit = async () => {
    setSubmitting(true);
    try {
      const generation = await dispatch(
        createCodingGeneration(
          codingRequest(jdText, {
            companies,
            targetRole,
            experienceLevel,
            requiredSkills,
            preferredLanguages,
            problemDomains,
            difficultyLevel,
            questionsCount: count,
          }),
        ),
      ).unwrap();
      toast.success('Coding generation created! Redirecting...');
      router.push(`/generate-coding/${generation.id}/progress`);
    } catch {
      toast.error('Failed to create coding generation');
      setSubmitting(false);
    }
  };

  return (
    <>
      <Card padding="lg" as="section" className="flex flex-col gap-5">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Code2 className={`${icon} text-success-fg`} aria-hidden />
              Job description
            </span>
          }
          description="Optional. We use it alongside the role and skills below."
        />
        <TextArea
          label="Job description"
          hideLabel
          rows={8}
          showCount
          value={jdText}
          onChange={(e) => setJdText(e.target.value)}
          placeholder="Paste the job description here…"
        />
      </Card>

      <Card padding="lg" as="section" className="flex flex-col gap-5">
        <CardHeader title="Requirements" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="e.g. Backend engineer" />
          <Select
            label="Experience level"
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
            options={EXPERIENCE}
          />
          <TextField
            label="Number of problems"
            type="number"
            inputMode="numeric"
            min={CODING_COUNT_MIN}
            max={CODING_COUNT_MAX}
            value={countInput}
            onChange={(e) => {
              const raw = e.target.value;
              setCountInput(raw);
              setCount((c) => parseCodingCount(raw, c));
            }}
            onBlur={() => setCountInput(String(count))}
            hint={`${CODING_COUNT_MIN} to ${CODING_COUNT_MAX}.`}
          />
          <Select
            label="Difficulty"
            value={difficultyLevel}
            onChange={(e) => setDifficultyLevel(e.target.value as CodingDifficulty | 'auto')}
            options={CODING_DIFFICULTY}
          />
        </div>
        <ChipGroup
          label="Solution languages"
          options={LANGUAGES}
          value={preferredLanguages}
          onChange={(next) => {
            if (next.length > 0) setPreferredLanguages(next); // keep at least one
          }}
        />
        <TagInput label="Target companies" labelNote="optional" value={companies} onChange={setCompanies} placeholder="e.g. Google" hint="Press Enter to add each company." />
        <ChipGroup label="Required skills" options={asOptions(SKILLS)} value={requiredSkills} onChange={setRequiredSkills} />
        <TagInput
          label="Other skills"
          value={customSkills}
          onChange={(next) => setRequiredSkills(Array.from(new Set([...requiredSkills.filter((s) => SKILLS.includes(s)), ...next])))}
          placeholder="e.g. Tries"
          hint="Not in the list? Type it and press Enter."
        />
        <ChipGroup label="Problem domains" labelNote="optional" options={asOptions(DOMAINS)} value={problemDomains} onChange={setProblemDomains} />
      </Card>

      <Actions note={missing.join(' ') || undefined} busy={submitting} disabled={missing.length > 0} onSubmit={submit}>
        Generate problems
      </Actions>
    </>
  );
}
