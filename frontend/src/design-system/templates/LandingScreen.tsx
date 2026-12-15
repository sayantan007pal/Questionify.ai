'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, Code2, Download, FileText, Pencil, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { QuestionType } from '@/types';
import { Badge, DifficultyBadge, QuestionTypeBadge, StatusBadge } from '../components/Badge';
import { Button, buttonClass } from '../components/Button';
import { ChipGroup } from '../components/Choice';
import { TextArea, TextField } from '../components/Field';
import { Logo } from '../components/Misc';
import { PipelineStages, type PipelineStage } from '../components/Progress';
import { ChatMessage } from '../patterns/Chat';
import { CodeBlock, JudgeScore } from '../patterns/Code';
import { FORMAT_LABELS } from '../patterns/Export';
import { PipelineCard, StartCard, type GenerationSummary } from '../patterns/Generation';
import { QuestionCard } from '../patterns/QuestionCard';
import { codingStages, mockConversation, mockGenerations, mockJudge, mockQuestions, mockStarterCode, textStages } from '../mocks';

/*
 * The public home page. Every picture of the product is the real design-system component with sample data
 * (the same samples as the app screens in docs/design/screens), so the page always matches the app.
 */

const noop = () => undefined;
// Product pictures are for looking at: `inert` keeps their buttons out of the tab order and the accessibility tree.
const still = { inert: '' } as Record<string, string>;

const display = '[text-wrap:balance] font-heading font-semibold tracking-[-0.035em] text-fg';
const h2 = cn(display, 'text-[clamp(32px,4.4vw,56px)] leading-[1.05]');
const eyebrow = 'font-code text-xs uppercase tracking-wide text-fg-muted';

const TYPES: QuestionType[] = ['mcq', 'true_false', 'fill_blank', 'short_answer', 'long_answer'];

const SUBJECTS: [string, 'text' | 'coding'][] = [
  ['Operating Systems', 'text'],
  ['Photosynthesis', 'text'],
  ['Backend Engineer — Acme', 'coding'],
  ['Linear Algebra', 'text'],
  ['Data Structures — Trees and Heaps', 'text'],
  ['Frontend Engineer — Globex', 'coding'],
  ['The French Revolution', 'text'],
  ['Organic Chemistry', 'text'],
  ['Data Engineer — Initech', 'coding'],
  ['Microeconomics', 'text'],
];

const osRun: GenerationSummary = {
  id: 'gen_7d02',
  kind: 'text',
  title: 'Operating Systems',
  subtitle: 'University mid-term exam · Medium',
  status: 'judging',
  approved: 6,
  total: 10,
  updated: 'Just now',
  href: '/register',
};
const osStages: PipelineStage[] = [
  { label: 'research', state: 'done' },
  { label: 'generate', state: 'active', progress: 80, detail: '8/10' },
  { label: 'judge', state: 'active', progress: 60, detail: '6/10' },
];

const FAQS = [
  { q: 'What can I use as a source?', a: 'Any text you can paste: lecture notes, a textbook chapter, an article. For coding problems, paste a job description.' },
  { q: 'How long does a run take?', a: 'Usually a few minutes. You can watch each agent work, and open the approved questions before the run ends.' },
  { q: 'Can I change a question?', a: 'Yes. Edit it yourself, or send it back to be rewritten. Rewrites go through the judge again.' },
  { q: 'Which formats can I export?', a: 'PDF, Word (DOCX), CSV, JSON and plain text.' },
  { q: 'Does it have a dark mode?', a: 'It follows your system setting. You can switch between light and dark in Settings.' },
];

/* ------------------------------------------------------- How it works */

function SourceScreen() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 shadow-overlay sm:p-5">
      <p className="font-heading text-lg font-semibold text-fg">New generation</p>
      <TextArea
        label="Source material"
        rows={4}
        readOnly
        value="Operating systems manage hardware and provide services to programs. A process is a program in execution; the scheduler decides which process runs next…"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Topic" readOnly value="Operating Systems" />
        <TextField label="Use" readOnly value="University mid-term exam" />
      </div>
      <ChipGroup
        label="Question types"
        options={TYPES.slice(0, 4).map((t) => ({ value: t, label: { mcq: 'Multiple choice', true_false: 'True/False', fill_blank: 'Fill in the blank', short_answer: 'Short answer', long_answer: 'Long answer' }[t] }))}
        value={['mcq', 'short_answer', 'true_false']}
        onChange={noop}
      />
      <Button size="lg" fullWidth rightIcon={<ArrowRight className="h-4 w-4" />}>
        Continue
      </Button>
    </div>
  );
}

function ClarifyScreen() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-canvas p-4 shadow-overlay sm:p-5">
      <div className="flex items-center justify-between">
        <span className={eyebrow}>Clarify</span>
        <Badge tone="success" mono>
          round 2/2 · AI ready
        </Badge>
      </div>
      {mockConversation.map((m, i) => (
        <ChatMessage key={i} message={m} userName="Demo User" />
      ))}
    </div>
  );
}

function WatchScreen() {
  return (
    <div className="flex flex-col gap-3">
      <div className="shadow-overlay">
        <PipelineCard generation={osRun} stages={osStages} facts={[{ label: 'with the judge', value: 2 }]} />
      </div>
      <p className="mt-1 text-[13px] font-semibold text-fg">Approved so far</p>
      <QuestionCard question={mockQuestions[2]} index={3} />
    </div>
  );
}

function ReviewScreen() {
  return (
    <div className="flex flex-col gap-3">
      <div className="shadow-overlay">
        <QuestionCard question={mockQuestions[1]} index={2} defaultExpanded onEdit={noop} onRegenerate={noop} onCopy={noop} />
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
        <span className="mr-auto px-1 text-sm font-semibold text-fg">Export 10 questions</span>
        {(['pdf', 'docx', 'csv', 'json', 'txt'] as const).map((f, i) => (
          <Button key={f} size="sm" variant={i === 0 ? 'primary' : 'secondary'} leftIcon={<Download className="h-3.5 w-3.5" />}>
            {FORMAT_LABELS[f]}
          </Button>
        ))}
      </div>
    </div>
  );
}

const STEPS = [
  { title: 'Give it a source', body: 'Paste notes, a chapter or a job description. Add a topic and what it is for, if you like.', Screen: SourceScreen },
  { title: 'Answer a couple of questions', body: 'An assistant checks who it is for and how deep to go. Two short rounds at most.', Screen: ClarifyScreen },
  { title: 'Watch the agents work', body: 'Research, writing and judging run live. Approved questions appear as they pass.', Screen: WatchScreen },
  { title: 'Review, edit, export', body: 'The AI drafts; you stay the editor. Change any question or send it back, then export the set.', Screen: ReviewScreen },
];

const STEP_MS = 6000;

/**
 * Laptop: a step list beside the step's screen. A line under the open step fills over 6 seconds, then the next step
 * opens; it pauses while the pointer or focus is in the list, stops for good once a step is picked, and never runs
 * for reduced-motion users (the animation that drives it is motion-safe only). Phone: each step shows its screen under it.
 */
function HowItWorks() {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const Shown = STEPS[active].Screen;
  return (
    <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
      <ol className="group flex flex-col gap-12 lg:gap-2">
        {STEPS.map(({ title, body, Screen }, i) => (
          <li key={title} className="flex flex-col gap-5">
            <button
              type="button"
              onClick={() => {
                setActive(i);
                setHeld(true);
              }}
              aria-current={i === active ? 'step' : undefined}
              aria-controls="how-screen"
              className={cn(
                'relative flex w-full gap-4 overflow-hidden rounded-xl border p-0 max-lg:border-transparent text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:p-5',
                i === active ? 'lg:border-line lg:bg-surface lg:shadow-overlay' : 'border-transparent lg:hover:bg-surface-2',
              )}
            >
              <span
                className={cn(
                  'flex h-9 w-9 flex-none items-center justify-center rounded-full font-code text-sm font-medium transition-colors',
                  i === active ? 'bg-brand text-brand-on' : 'bg-surface-2 text-fg-muted max-lg:bg-brand max-lg:text-brand-on',
                )}
                aria-hidden
              >
                {i + 1}
              </span>
              <span className="flex flex-col gap-1.5">
                <span className="font-heading text-xl font-semibold tracking-tight text-fg sm:text-2xl">{title}</span>
                <span className="text-[15px] leading-relaxed text-fg-muted">{body}</span>
              </span>
              {i === active && !held && (
                <span
                  key={active}
                  aria-hidden
                  onAnimationEnd={() => setActive((a) => (a + 1) % STEPS.length)}
                  className="absolute inset-x-0 bottom-0 hidden h-0.5 origin-left bg-brand motion-safe:animate-grow group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] lg:block"
                  style={{ animationDuration: `${STEP_MS}ms` }}
                />
              )}
            </button>
            <div className="rounded-2xl bg-surface-2 p-3 sm:p-5 lg:hidden" {...still}>
              <Screen />
            </div>
          </li>
        ))}
      </ol>
      <div id="how-screen" className="hidden min-h-[600px] items-center justify-center rounded-3xl bg-surface-2 p-8 lg:flex">
        <p className="sr-only" aria-live="polite">
          Step {active + 1} of {STEPS.length}: {STEPS[active].title}
        </p>
        <div key={active} className="w-full max-w-[520px] motion-safe:animate-fade-up" {...still}>
          <Shown />
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- Bento */

function Tile({ title, body, className, children }: { title: string; body: string; className?: string; children: ReactNode }) {
  return (
    <article className={cn('flex flex-col gap-5 overflow-hidden rounded-xl border border-line bg-surface p-5 sm:p-6', className)}>
      <div className="flex flex-col gap-1.5">
        <h3 className="font-heading text-xl font-semibold tracking-tight text-fg">{title}</h3>
        <p className="text-[15px] leading-relaxed text-fg-muted">{body}</p>
      </div>
      <div className="mt-auto" {...still}>
        {children}
      </div>
    </article>
  );
}

/* --------------------------------------------------------------- Page */

export interface LandingScreenProps {
  /** Where "Get started" goes. */
  signUpHref?: string;
  signInHref?: string;
}

/** The public home page: what Questionify does, how to use it, and the way in. */
export function LandingScreen({ signUpHref = '/register', signInHref = '/login' }: LandingScreenProps) {
  return (
    <div className="q-root min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-canvas/80 backdrop-blur-xl backdrop-saturate-150">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1240px] items-center gap-8 px-5 sm:px-8">
          <Link href="/" aria-label="Questionify home" className="flex h-11 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <Logo />
          </Link>
          <div className="hidden flex-1 gap-1 text-sm md:flex">
            {[
              ['#how', 'How it works'],
              ['#features', 'Features'],
              ['#judge', 'The judge'],
              ['#faq', 'FAQ'],
            ].map(([href, label]) => (
              <a key={href} href={href} className={cn(buttonClass('ghost'), 'px-3')}>
                {label}
              </a>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href={signInHref} className={cn(buttonClass('ghost'), 'hidden h-11 sm:inline-flex')}>
              Sign in
            </Link>
            <Link href={signUpHref} className={cn(buttonClass('primary'), 'h-11')}>
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero: the promise, then the product itself */}
        <section className="mx-auto flex max-w-[1240px] flex-col items-center px-5 pt-14 text-center sm:px-8 sm:pt-24">
          <StatusBadge status="judging" label="Research · generate · judge" className="mb-6 rounded-full border border-line bg-surface px-3 py-1 motion-safe:animate-fade-up" />
          <h1 className={cn(display, 'max-w-[1080px] text-[clamp(40px,6vw,80px)] leading-[1.02] motion-safe:animate-fade-up')}>
            <span className="block">Questions worth asking.</span>
            <span className="block text-fg-muted">Written, judged and ready in minutes.</span>
          </h1>
          <p className="mt-6 max-w-[620px] text-lg leading-relaxed text-fg-muted motion-safe:animate-fade-up sm:text-xl">
            Paste your notes, a chapter or a job description. Questionify researches the topic, writes the questions and has a judge check every one
            before you see it.
          </p>
          <div className="mt-8 flex w-full flex-col gap-3 motion-safe:animate-fade-up sm:w-auto sm:flex-row">
            <Link href={signUpHref} className={buttonClass('primary', 'lg')}>
              Get started <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <a href="#how" className={buttonClass('secondary', 'lg')}>
              See how it works <ArrowDown className="h-4 w-4" aria-hidden />
            </a>
          </div>
          <p className="mt-4 text-[13px] text-fg-muted">For teachers, trainers and hiring teams. No setup: paste and go.</p>

          <figure className="mt-14 w-full max-w-[1120px] motion-safe:animate-rise sm:mt-16">
            <div className="overflow-hidden rounded-2xl border border-line bg-canvas text-left shadow-overlay" {...still}>
              <div className="flex h-10 items-center gap-2 border-b border-line bg-surface px-4">
                <span className="h-2.5 w-2.5 rounded-full bg-line" />
                <span className="h-2.5 w-2.5 rounded-full bg-line" />
                <span className="h-2.5 w-2.5 rounded-full bg-line" />
                <span className="ml-3 truncate font-code text-xs text-fg-muted">questionify / dashboard</span>
              </div>
              <div className="grid gap-4 p-3 sm:p-6 md:grid-cols-2">
                <div className="flex flex-col gap-4">
                  <PipelineCard generation={mockGenerations[0]} stages={textStages} facts={[{ label: 'in review', value: 1 }]} />
                  <div className="hidden sm:block">
                    <PipelineCard generation={mockGenerations[1]} stages={codingStages} facts={[{ label: 'languages passing', value: 5 }]} />
                  </div>
                </div>
                <QuestionCard question={mockQuestions[0]} index={1} defaultExpanded />
              </div>
            </div>
            <figcaption className="sr-only">
              The Questionify dashboard: two runs in progress, with research, generation and judging shown live, and an approved multiple-choice question
              with its answer and explanation.
            </figcaption>
          </figure>
        </section>

        {/* Subjects marquee */}
        <section aria-label="Example question sets" className="mt-16 sm:mt-24">
          <p className="mb-5 text-center text-sm text-fg-muted">Any subject you can paste, any role you hire for</p>
          <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
            <ul className="flex w-max gap-3 motion-safe:animate-marquee hover:[animation-play-state:paused]">
              {[...SUBJECTS, ...SUBJECTS].map(([name, kind], i) => (
                <li
                  key={i}
                  aria-hidden={i >= SUBJECTS.length || undefined}
                  className="flex flex-none items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm text-fg"
                >
                  <Badge mono tone={kind === 'coding' ? 'success' : 'brand'}>
                    {kind}
                  </Badge>
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-[1240px] scroll-mt-16 px-5 pt-24 sm:px-8 sm:pt-32">
          <p className={eyebrow}>How it works</p>
          <h2 className={cn(h2, 'mt-3 max-w-[760px]')}>From source to question paper in four steps.</h2>
          <HowItWorks />
        </section>

        {/* Features bento */}
        <section id="features" className="mx-auto max-w-[1240px] scroll-mt-16 px-5 pt-24 sm:px-8 sm:pt-32">
          <p className={eyebrow}>Features</p>
          <h2 className={cn(h2, 'mt-3 max-w-[760px]')}>Everything a question set needs.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Tile
              className="md:col-span-2 lg:row-span-2"
              title="A judge scores every question"
              body="Each one is checked against your brief. Anything below the bar is sent back with notes and rewritten."
            >
              <JudgeScore overall={mockJudge.overall} criteria={mockJudge.criteria} decision="approved" attempt={2} />
            </Tile>
            <Tile className="md:col-span-2" title="Five question types, three levels" body="Mix the types you need and pick the difficulty, or let it decide.">
              <div className="flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <QuestionTypeBadge key={t} type={t} />
                ))}
                <DifficultyBadge level="Easy" />
                <DifficultyBadge level="Medium" />
                <DifficultyBadge level="Hard" />
              </div>
            </Tile>
            <Tile title="You stay the editor" body="Change any question, or send it back for a rewrite.">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" leftIcon={<Pencil className="h-3.5 w-3.5" />}>
                  Edit
                </Button>
                <Button size="sm" variant="secondary" leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
                  Regenerate
                </Button>
              </div>
            </Tile>
            <Tile title="Export anywhere" body="Print it, share it or load it into your LMS.">
              <div className="flex flex-wrap gap-1.5">
                {Object.values(FORMAT_LABELS).map((f) => (
                  <Badge key={f} mono>
                    {f}
                  </Badge>
                ))}
              </div>
            </Tile>
            <Tile className="md:col-span-2" title="Coding problems that run" body="Solutions in five languages, run against the test cases before the judge sees them.">
              <CodeBlock code={mockStarterCode} title="Count Pairs With Target Sum" results={{ python: 'passed', javascript: 'passed', java: 'passed', cpp: 'passed', c: 'passed' }} />
            </Tile>
            <Tile className="md:col-span-2" title="Watch every agent work" body="Research, writing, test runs and judging, live, for text and coding runs alike.">
              <div className="flex flex-col gap-3">
                <PipelineCard generation={mockGenerations[1]} stages={codingStages} facts={[{ label: 'languages passing', value: 5 }]} />
                <PipelineCard generation={mockGenerations[2]} stages={[{ label: 'research', state: 'done' }, { label: 'generate', state: 'done' }, { label: 'judge', state: 'done' }]} />
              </div>
            </Tile>
          </div>
        </section>

        {/* The judge: a dark band in both themes, built on the dark tokens */}
        <section id="judge" className="mt-24 scroll-mt-16 bg-[#0D0F12] sm:mt-32 dark:bg-surface">
          <div className="dark">
            <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 py-20 text-fg sm:px-8 sm:py-28 lg:grid-cols-2 lg:gap-16">
              <div className="flex flex-col gap-5">
                <p className="font-code text-xs uppercase tracking-wide text-success-fg">The judge</p>
                <h2 className={h2}>Nothing reaches you unjudged.</h2>
                <p className="text-lg leading-relaxed text-fg-muted">
                  A separate agent reviews every question. It sends back the vague, the duplicated and the wrong, with a note on what to fix, and the
                  writer tries again. You only see what passed.
                </p>
                <PipelineStages stages={[{ label: 'research', state: 'done' }, { label: 'generate', state: 'done' }, { label: 'judge', state: 'done' }]} className="max-w-sm" />
              </div>
              <div className="flex flex-col gap-3" {...still}>
                <article className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 opacity-80">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-code text-xs text-fg-muted">Q1 · attempt 1</span>
                    <StatusBadge status="rejected" label="Sent back" />
                  </div>
                  <p className="text-[15px] text-fg line-through decoration-danger/60">Which scheduling algorithm is the fairest?</p>
                  <p className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger-fg">
                    Judge: &ldquo;Fairest&rdquo; has no single answer. Ask about a property you can check, such as starvation.
                  </p>
                </article>
                <div className="flex justify-center text-fg-muted" aria-hidden>
                  <ArrowDown className="h-4 w-4" />
                </div>
                <article className="flex flex-col gap-3 rounded-xl border border-success/40 bg-surface p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-code text-xs text-fg-muted">Q1 · attempt 2 · 8.4 / 10</span>
                    <StatusBadge status="approved" />
                  </div>
                  <p className="text-[15px] font-medium text-fg">{mockQuestions[0].content}</p>
                  <p className="text-[13px] text-success-fg">Answer: Shortest Job First</p>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* Who it is for */}
        <section className="mx-auto max-w-[1240px] px-5 pt-24 sm:px-8 sm:pt-32">
          <p className={eyebrow}>Two modes</p>
          <h2 className={cn(h2, 'mt-3 max-w-[760px]')}>For the classroom. And the interview room.</h2>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <StartCard
              href={signUpHref}
              icon={<FileText className="h-5 w-5" />}
              title="Text questions from your material"
              description="Paste notes or a chapter. MCQ, short and long answer, true/false, fill in the blank."
            />
            <StartCard
              href={signUpHref}
              tone="success"
              icon={<Code2 className="h-5 w-5" />}
              title="Coding questions from a job description"
              description="Problems with test cases and solutions in Python, JavaScript, Java, C++ and C."
            />
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-[840px] scroll-mt-16 px-5 pt-24 sm:px-8 sm:pt-32">
          <h2 className={cn(h2, 'mb-8')}>Questions about Questionify.</h2>
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            {FAQS.map((f) => (
              <details key={f.q} className="group border-b border-line last:border-b-0">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 text-base font-semibold text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="text-xl font-normal text-fg-muted transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="px-5 pb-5 text-[15px] leading-relaxed text-fg-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing call to action */}
        <section className="mx-auto flex max-w-[1240px] flex-col items-center px-5 py-24 text-center sm:px-8 sm:py-32">
          <h2 className={cn(display, 'max-w-[900px] text-[clamp(36px,5.2vw,68px)] leading-[1.04]')}>Your next question paper is a paste away.</h2>
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href={signUpHref} className={buttonClass('primary', 'lg')}>
              Create your account
            </Link>
            <Link href={signInHref} className={buttonClass('secondary', 'lg')}>
              Sign in
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 border-t border-line px-5 pb-8 pt-6 text-[13px] text-fg-muted sm:px-8">
        <Logo />
        <span className="mr-auto">AI-written questions, checked by AI.</span>
        <a href="#how" className="py-3 leading-5 hover:text-fg">
          How it works
        </a>
        <a href="#faq" className="py-3 leading-5 hover:text-fg">
          FAQ
        </a>
        <Link href={signInHref} className="py-3 leading-5 hover:text-fg">
          Sign in
        </Link>
      </footer>
    </div>
  );
}
