'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, Check, PenLine, Search, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '../components/Misc';

/* The dark "Workbench" band stays dark in both themes; in dark mode it lifts to the surface colour so it still reads as a band. */
const BAND = 'bg-[#0D0F12] text-[#E8EAED] dark:bg-surface';
const BAND_MUTED = 'text-[#9AA0A9]';
const LIME = 'text-[#B8F35A]';

const pill = 'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas';
const pillPrimary = cn(pill, 'bg-brand font-semibold text-brand-on hover:bg-brand-hover');
const pillSecondary = cn(pill, 'border border-line bg-surface text-fg hover:bg-surface-2');

const eyebrow = 'font-code text-[13px] uppercase tracking-[0.06em] text-brand-fg';
const h2 = '[text-wrap:balance] font-heading text-[clamp(34px,4.6vw,64px)] font-bold leading-[1.02] tracking-[-0.04em] text-fg';

const AGENTS = [
  { n: '01', name: 'Research', icon: Search, tone: 'bg-brand-soft text-brand-fg', title: 'Reads before it writes.', body: 'Finds the topics that matter in your source and pulls in context from the web, so questions go past the surface.' },
  { n: '02', name: 'Generate', icon: PenLine, tone: 'bg-brand-soft text-brand-fg', title: 'Writes in your format.', body: 'Multiple choice, true or false, fill in the blank, short and long answer, at the difficulty you pick. Or coding problems with tests.' },
  { n: '03', name: 'Judge', icon: ShieldCheck, tone: 'bg-success-soft text-success-fg', title: 'Checks every one.', body: 'Scores each question. Weak ones go back to be rewritten; only approved questions reach you.' },
];

const STEPS = [
  { title: 'Give it a source', body: 'Paste notes, a chapter or a job description. Add a topic and what it is for, if you like.' },
  { title: 'Answer a couple of questions', body: 'An assistant checks the audience, the depth and what to leave out. Two short rounds at most.' },
  { title: 'Watch the agents work', body: 'Follow research, writing and judging live. Approved questions appear as they pass.' },
  { title: 'Review and export', body: 'Edit any question or send it back for a rewrite, then export the set.' },
];

const CRITERIA: [string, number][] = [
  ['JD alignment', 80],
  ['Uniqueness', 90],
  ['Problem clarity', 85],
  ['Test case quality', 75],
  ['Solution correctness', 95],
  ['Difficulty match', 70],
];

const FAQS = [
  { q: 'What can I use as a source?', a: 'Any text you can paste: lecture notes, a textbook chapter, an article. For coding problems, paste a job description.' },
  { q: 'How long does a run take?', a: 'Usually a few minutes. You can watch each agent work, and open the approved questions before the run ends.' },
  { q: 'Can I change a question?', a: 'Yes. Edit it yourself, or send it back to be rewritten. Rewrites go through the judge again.' },
  { q: 'Which formats can I export?', a: 'PDF, Word (DOCX), CSV, JSON and plain text.' },
  { q: 'Does it have a dark mode?', a: 'It follows your system setting. You can switch between light and dark in Settings.' },
];

const STEP_MS = 5000;

export interface LandingScreenProps {
  /** Move through "How it works" on its own until the visitor picks a step. Off for reduced-motion users. */
  autoplay?: boolean;
}

/** The public home page: what Questionify does, how to use it, and the way in. */
export function LandingScreen({ autoplay = true }: LandingScreenProps) {
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!autoplay || held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearInterval(timer);
  }, [autoplay, held]);

  return (
    <div className="q-root min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-canvas/80 backdrop-blur-xl backdrop-saturate-150">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1280px] items-center gap-8 px-5 sm:px-10">
          <Link href="/" aria-label="Questionify home" className="flex h-11 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <Logo />
          </Link>
          <div className="hidden flex-1 gap-7 text-sm text-fg-muted md:flex">
            <a href="#how" className="hover:text-fg">How it works</a>
            <a href="#modes" className="hover:text-fg">Text and coding</a>
            <a href="#judge" className="hover:text-fg">The judge</a>
            <a href="#faq" className="hover:text-fg">FAQ</a>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="hidden h-11 items-center px-4 text-sm font-medium text-fg hover:text-brand-fg sm:flex">
              Sign in
            </Link>
            <Link href="/register" className={cn(pillPrimary, 'h-11 px-5 text-sm')}>
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto flex max-w-[1280px] flex-col items-center px-5 pt-16 text-center sm:px-10 sm:pt-24">
          <p className="mb-7 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 font-code text-xs tracking-[0.04em] text-fg-muted motion-safe:animate-fade-up">
            <span className="h-[7px] w-[7px] rounded-full bg-success motion-safe:animate-pulse" aria-hidden />
            THREE AI AGENTS · ONE QUESTION SET
          </p>
          <h1 className="max-w-[1200px] [text-wrap:balance] font-heading text-[clamp(42px,6.2vw,88px)] font-bold leading-[0.98] tracking-[-0.045em] text-fg motion-safe:animate-fade-up">
            <span className="block">Questions worth asking.</span>
            <span className="block text-fg-muted">Written, judged and ready in minutes.</span>
          </h1>
          <p className="mt-7 max-w-[640px] text-lg leading-relaxed text-fg-muted motion-safe:animate-fade-up sm:text-xl">
            Paste your notes, a chapter or a job description. Questionify researches the topic, writes the questions and has a judge check every one before
            you see it.
          </p>
          <div className="mt-9 flex w-full flex-col items-stretch gap-3 motion-safe:animate-fade-up sm:w-auto sm:flex-row sm:items-center">
            <Link href="/register" className={cn(pillPrimary, 'h-[52px] px-7 text-base')}>
              Get started
            </Link>
            <a href="#how" className={cn(pillSecondary, 'h-[52px] px-6 text-base')}>
              See how it works <ArrowDown className="h-4 w-4" aria-hidden />
            </a>
          </div>
          <p className="mt-5 text-[13px] text-fg-muted">Text questions for teachers and trainers · Coding problems for hiring teams</p>

          <HeroRun />
        </section>

        {/* The three agents */}
        <Section>
          <p className={eyebrow}>Under the hood</p>
          <h2 className={cn(h2, 'mt-3.5 max-w-[820px]')}>Three agents. One job: questions you can use as they are.</h2>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {AGENTS.map(({ n, name, icon: Icon, tone, title, body }) => (
              <article key={n} className="flex min-h-[300px] flex-col gap-4 rounded-3xl border border-line bg-surface p-8">
                <span className={cn('flex h-12 w-12 items-center justify-center rounded-[14px]', tone)} aria-hidden>
                  <Icon className="h-6 w-6" strokeWidth={1.8} />
                </span>
                <p className="font-code text-xs uppercase text-fg-muted">
                  {n} · {name}
                </p>
                <h3 className="font-heading text-[26px] font-semibold tracking-tight text-fg">{title}</h3>
                <p className="text-base leading-relaxed text-fg-muted">{body}</p>
              </article>
            ))}
          </div>
        </Section>

        {/* How it works */}
        <Section id="how">
          <p className={eyebrow}>How it works</p>
          <h2 className={cn(h2, 'mt-3.5 max-w-[820px]')}>From source to question paper in four steps.</h2>
          <div className="mt-14 grid items-start gap-6 lg:grid-cols-[5fr_7fr] lg:gap-12">
            <ol className="flex flex-col gap-2">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(i);
                      setHeld(true);
                    }}
                    aria-current={i === step ? 'step' : undefined}
                    aria-controls="how-screen"
                    className={cn(
                      'flex w-full gap-4 rounded-[18px] border p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                      i === step ? 'border-line bg-surface shadow-overlay' : 'border-transparent hover:bg-surface/60',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 flex-none items-center justify-center rounded-full font-code text-[13px] font-medium',
                        i === step ? 'bg-brand text-brand-on' : 'bg-surface-2 text-fg-muted',
                      )}
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    <span className="flex flex-col gap-1.5">
                      <span className="font-heading text-xl font-semibold tracking-tight text-fg">{s.title}</span>
                      <span className="text-[15px] leading-normal text-fg-muted">{s.body}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div id="how-screen" aria-live="polite" className="flex min-h-[520px] items-center justify-center rounded-3xl bg-surface-2 p-4 sm:p-7">
              <div key={step} className="w-full max-w-[520px] motion-safe:animate-fade-up">
                <span className="sr-only">
                  Step {step + 1}: {STEPS[step].title}
                </span>
                {[<SourceStep key="1" />, <ClarifyStep key="2" />, <WatchStep key="3" />, <ExportStep key="4" />][step]}
              </div>
            </div>
          </div>
        </Section>

        {/* Two modes */}
        <Section id="modes">
          <p className={eyebrow}>Two modes</p>
          <h2 className={cn(h2, 'mt-3.5 max-w-[820px]')}>For the classroom. And the interview room.</h2>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <article className="flex flex-col gap-5 rounded-[28px] border border-line bg-surface p-7 sm:p-10">
              <p className="font-code text-xs text-brand-fg">TEXT QUESTIONS</p>
              <h3 className="font-heading text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] text-fg">Quizzes and exams from your own material.</h3>
              <p className="text-base leading-relaxed text-fg-muted">
                For teachers, trainers and course writers. Paste notes or a chapter, choose the question types and difficulty, or let it decide.
              </p>
              <ul className="flex flex-col gap-2.5 text-[15px] text-fg">
                {['Five question types, with answers and explanations', 'Easy, medium, hard or automatic difficulty', 'Export to PDF, Word, CSV, JSON or plain text'].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 flex-none text-success-fg" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
              <Link href="/register" className={cn(pillSecondary, 'mt-auto h-11 self-start px-[18px] text-sm font-semibold')}>
                Write text questions <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </article>
            <article className={cn('flex flex-col gap-5 rounded-[28px] border border-white/10 p-7 sm:p-10', BAND)}>
              <p className={cn('font-code text-xs', LIME)}>CODING PROBLEMS</p>
              <h3 className="font-heading text-[34px] font-semibold leading-[1.1] tracking-[-0.03em]">Interview problems from a job description.</h3>
              <p className={cn('text-base leading-relaxed', BAND_MUTED)}>For hiring teams. Paste the job description; set the role, level, skills and target companies.</p>
              <div className="overflow-hidden rounded-[14px] border border-white/10 bg-white/[0.04] font-code text-[13px]">
                <div className={cn('flex gap-0.5 px-2 pt-2 text-xs', BAND_MUTED)} aria-hidden>
                  {['python', 'java', 'c++', 'c', 'js'].map((l, i) => (
                    <span key={l} className={cn('rounded-t-md px-2.5 py-1.5', i === 0 && 'bg-[#0D0F12] text-[#E8EAED]')}>
                      {l}
                    </span>
                  ))}
                </div>
                <pre className="whitespace-pre-wrap bg-[#0D0F12] px-4 py-3.5 leading-relaxed">
                  <span className="text-[#B3B9FF]">def</span> count_pairs(nums, target):{'\n'}
                  {'    '}seen, pairs = {'{}'}, 0{'\n'}
                  {'    '}
                  <span className="text-[#B3B9FF]">for</span> x <span className="text-[#B3B9FF]">in</span> nums:{'\n'}
                  {'        '}pairs += seen.get(target - x, 0)
                </pre>
                <div className={cn('flex justify-between border-t border-white/10 px-4 py-2.5 text-xs', LIME)}>
                  <span>✓ 12/12 tests passed</span>
                  <span className={BAND_MUTED}>judge 87</span>
                </div>
              </div>
              <Link
                href="/register"
                className={cn(pill, 'mt-auto h-11 self-start bg-[#B8F35A] px-[18px] text-sm font-semibold text-[#0D0F12] hover:bg-[#D4FF8A]')}
              >
                Write coding problems <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </article>
          </div>
        </Section>

        {/* The judge */}
        <section id="judge" className={cn('mt-20 scroll-mt-16 py-20 sm:mt-32 sm:py-36', BAND)}>
          <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-5 sm:px-10 md:grid-cols-2 md:gap-16">
            <div className="flex flex-col gap-5">
              <p className={cn('font-code text-[13px] tracking-[0.06em]', LIME)}>THE JUDGE</p>
              <h2 className="font-heading text-[clamp(34px,4.6vw,64px)] font-bold leading-[1.02] tracking-[-0.04em]">Nothing reaches you unjudged.</h2>
              <p className={cn('text-lg leading-relaxed sm:text-[19px]', BAND_MUTED)}>
                A separate agent reviews every question against your brief. It sends back the vague, the duplicated and the wrong, with notes, and the
                writer tries again. Coding solutions run against their test cases first.
              </p>
              <p className={cn('text-[15px]', BAND_MUTED)}>You see the score and the reasons on each question.</p>
            </div>
            <figure className="flex flex-col gap-5 rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
              <figcaption className="flex items-end justify-between gap-4">
                <span>
                  <span className={cn('block font-code text-[11px]', BAND_MUTED)}>SAMPLE · CODING PROBLEM</span>
                  <span className="mt-1.5 block font-heading text-xl font-semibold">Count Pairs With Target Sum</span>
                </span>
                <span className={cn('font-heading text-[56px] font-bold leading-none', LIME)} aria-label="Overall score 87">
                  87
                </span>
              </figcaption>
              <ul className="flex flex-col gap-4">
                {CRITERIA.map(([label, score]) => (
                  <li key={label}>
                    <div className="flex justify-between text-sm">
                      <span>{label}</span>
                      <span className={cn('font-code', BAND_MUTED)}>{score}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-white/10" aria-hidden>
                      <div className="h-full rounded-full bg-[#B8F35A]" style={{ width: `${score}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <p className={cn('inline-flex items-center gap-2 text-sm', LIME)}>
                <Check className="h-4 w-4" strokeWidth={2.2} aria-hidden />
                Approved
              </p>
            </figure>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-[880px] scroll-mt-16 px-5 pt-20 sm:px-10 sm:pt-36">
          <h2 className={cn(h2, 'mb-10')}>Questions about Questionify.</h2>
          {FAQS.map((f) => (
            <details key={f.q} className="group border-t border-line py-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-md font-heading text-xl font-semibold tracking-tight text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="text-2xl font-normal text-fg-muted transition-transform group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="mt-3 text-base leading-relaxed text-fg-muted">{f.a}</p>
            </details>
          ))}
        </section>

        {/* Closing call to action */}
        <section className="mx-auto flex max-w-[1280px] flex-col items-center px-5 py-20 text-center sm:px-10 sm:py-36">
          <h2 className="max-w-[980px] [text-wrap:balance] font-heading text-[clamp(42px,6.2vw,88px)] font-bold leading-[0.98] tracking-[-0.045em] text-fg">
            Your next question paper is a paste away.
          </h2>
          <div className="mt-10 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Link href="/register" className={cn(pillPrimary, 'h-14 px-8 text-[17px]')}>
              Create your account
            </Link>
            <Link href="/login" className={cn(pillSecondary, 'h-14 px-7 text-[17px]')}>
              Sign in
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-8 gap-y-4 border-t border-line px-5 pb-10 pt-7 text-[13px] text-fg-muted sm:px-10">
        <Logo />
        <span className="mr-auto">AI-written questions, checked by AI.</span>
        <a href="#how" className="py-3 leading-5 hover:text-fg">How it works</a>
        <a href="#faq" className="py-3 leading-5 hover:text-fg">FAQ</a>
        <Link href="/login" className="py-3 leading-5 hover:text-fg">
          Sign in
        </Link>
      </footer>
    </div>
  );
}

function Section({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-[1280px] scroll-mt-16 px-5 pt-20 sm:px-10 sm:pt-32">
      {children}
    </section>
  );
}

/* ------------------------------------------------------------ Hero run */

function Bar({ label, value, to, tone, delay }: { label: string; value: string; to: number; tone: string; delay?: string }) {
  return (
    <div>
      <div className="flex justify-between text-[13px]">
        <span className="text-fg">{label}</span>
        <span className={cn('font-code', value === 'done' ? 'text-success-fg' : 'text-fg-muted')}>{value}</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-surface-2">
        <div
          className={cn('h-full rounded-full', tone, to < 100 && 'motion-safe:animate-fill')}
          style={{ width: `${to}%`, ['--to' as string]: `${to}%`, animationDelay: delay }}
        />
      </div>
    </div>
  );
}

function Tile({ label, value, of, tone }: { label: string; value: number; of?: number; tone: string }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2.5">
      <p className="text-xs text-fg-muted">{label}</p>
      <p className={cn('mt-0.5 font-heading text-2xl font-semibold', tone)}>
        {value}
        {of !== undefined && <span className="text-sm font-normal text-fg-muted"> / {of}</span>}
      </p>
    </div>
  );
}

/** A run in progress, drawn with the app's own pieces, rising into view under the hero. */
function HeroRun() {
  return (
    <div
      className="mt-14 w-full max-w-[1120px] overflow-hidden rounded-3xl border border-line bg-surface text-left shadow-[0_30px_80px_-20px_rgb(22_22_26/0.28)] motion-safe:animate-rise dark:shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] sm:mt-[72px]"
      role="img"
      aria-label="A Questionify run in progress: research done, 7 of 10 questions written, 4 approved by the judge."
    >
      <div className="flex h-11 items-center gap-2 border-b border-line bg-surface-2 px-[18px]" aria-hidden>
        <span className="h-[11px] w-[11px] rounded-full bg-line" />
        <span className="h-[11px] w-[11px] rounded-full bg-line" />
        <span className="h-[11px] w-[11px] rounded-full bg-line" />
        <span className="ml-3 truncate font-code text-xs text-fg-muted">questionify / photosynthesis / progress</span>
      </div>
      <div className="grid gap-5 p-4 sm:p-6 md:grid-cols-[5fr_6fr]" aria-hidden>
        <div className="flex flex-col gap-[18px] rounded-2xl border border-line p-5 sm:p-[22px]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-code text-[11px] tracking-[0.06em] text-fg-muted">TEXT · 10 QUESTIONS</p>
              <p className="mt-1.5 font-heading text-[22px] font-semibold tracking-tight text-fg">Photosynthesis</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-medium text-warning-fg">
              <span className="h-1.5 w-1.5 rounded-full bg-warning motion-safe:animate-pulse" />
              Judging
            </span>
          </div>
          <div className="flex flex-col gap-3.5">
            <Bar label="Research" value="done" to={100} tone="bg-success" />
            <Bar label="Generate" value="7/10" to={70} tone="bg-brand" />
            <Bar label="Judge" value="4/10" to={40} tone="bg-warning" delay=".6s" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Tile label="Approved" value={4} of={10} tone="text-success-fg" />
            <Tile label="With the judge" value={3} of={10} tone="text-warning-fg" />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <p className="flex justify-between text-[13px] font-semibold text-fg">
            Approved so far<span className="font-normal text-fg-muted">Updates live</span>
          </p>
          <div className="rounded-[14px] border border-line p-4 motion-safe:animate-arrive">
            <p className="flex gap-2 font-code text-[11px] text-fg-muted">
              <span className="text-success-fg">● APPROVED</span>MCQ · MEDIUM
            </p>
            <p className="mb-3 mt-2 text-[15px] font-medium leading-snug text-fg">Where in the chloroplast do the light-dependent reactions take place?</p>
            <div className="grid grid-cols-2 gap-1.5 text-[13px]">
              <span className="rounded-lg bg-surface-2 px-2.5 py-2 text-fg">A. Stroma</span>
              <span className="rounded-lg bg-success-soft px-2.5 py-2 font-medium text-success-fg">B. Thylakoid membrane</span>
              <span className="rounded-lg bg-surface-2 px-2.5 py-2 text-fg">C. Outer membrane</span>
              <span className="rounded-lg bg-surface-2 px-2.5 py-2 text-fg">D. Cytoplasm</span>
            </div>
          </div>
          <div className="rounded-[14px] border border-line p-4 motion-safe:animate-arrive [animation-delay:1.2s]">
            <p className="flex gap-2 font-code text-[11px] text-fg-muted">
              <span className="text-success-fg">● APPROVED</span>TRUE / FALSE · EASY
            </p>
            <p className="mt-2 text-[15px] font-medium leading-snug text-fg">The Calvin cycle needs light to run directly.</p>
          </div>
          <div className="flex h-16 items-center justify-center gap-2 rounded-[14px] border border-dashed border-line text-[13px] text-fg-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-brand motion-safe:animate-pulse" />
            Next question with the judge…
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------- How it works screens */

const card = 'rounded-[18px] border border-line bg-surface shadow-overlay';
const chip = 'rounded-full px-2.5 py-1.5';

function SourceStep() {
  return (
    <div className={cn(card, 'flex flex-col gap-4 p-6')}>
      <p className="font-heading text-xl font-semibold text-fg">New generation</p>
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-fg">Source material</span>
        <p className="h-[92px] overflow-hidden rounded-[10px] border border-line p-3 text-[13px] leading-relaxed text-fg-muted">
          Photosynthesis converts light energy into chemical energy. In the thylakoid membranes, light-dependent reactions split water and make ATP and
          NADPH, which the Calvin cycle uses in the stroma to fix carbon dioxide…
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {[
          ['Topic', 'Photosynthesis'],
          ['Use', 'Year 10 quiz'],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-fg">{label}</span>
            <span className="rounded-[10px] border border-line px-3 py-2.5 text-[13px] text-fg">{value}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className={cn(chip, 'bg-brand-soft font-medium text-brand-fg')}>Multiple choice</span>
        <span className={cn(chip, 'bg-brand-soft font-medium text-brand-fg')}>True or false</span>
        <span className={cn(chip, 'border border-line text-fg')}>Fill in the blank</span>
        <span className={cn(chip, 'border border-line text-fg')}>Short answer</span>
      </div>
      <span className="flex h-11 items-center justify-center rounded-[10px] bg-brand text-sm font-semibold text-brand-on">Continue</span>
    </div>
  );
}

function ClarifyStep() {
  const ai = 'max-w-[86%] self-start rounded-[18px_18px_18px_6px] border border-line bg-surface px-4 py-3.5 text-fg';
  return (
    <div className="flex flex-col gap-3 text-sm leading-normal">
      <p className="mb-1 flex justify-between font-code text-xs text-fg-muted">
        CLARIFY<span className="text-success-fg">ROUND 2/2 · AI READY</span>
      </p>
      <p className={ai}>
        Who is this for? Your notes cover both the light reactions and the <strong>Calvin cycle</strong>.
      </p>
      <p className="max-w-[86%] self-end rounded-[18px_18px_6px_18px] bg-brand px-4 py-3.5 text-brand-on">Year 10 biology, a 20-minute quiz.</p>
      <p className={ai}>
        Got it. I&apos;ll cover both, mostly at <strong>medium</strong> difficulty, and skip the biochemistry detail.
      </p>
      <span className="mt-2 flex h-11 items-center self-end rounded-[10px] bg-brand px-5 font-semibold text-brand-on">Generate questions</span>
    </div>
  );
}

function WatchStep() {
  return (
    <div className={cn(card, 'flex flex-col gap-[18px] p-6')}>
      <div className="flex flex-wrap items-center gap-2 font-code text-[13px]">
        <span className="text-success-fg">✓ research</span>
        <span className="h-px flex-1 bg-line" />
        <span className="text-brand-fg">generate 7/10</span>
        <span className="h-px flex-1 bg-line" />
        <span className="text-warning-fg">judge 4/10</span>
      </div>
      <div className="h-2 rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-brand motion-safe:animate-fill" style={{ width: '62%', ['--to' as string]: '62%' }} />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Tile label="Approved" value={4} tone="text-success-fg" />
        <Tile label="With the judge" value={2} tone="text-warning-fg" />
        <Tile label="Being written" value={3} tone="text-brand-fg" />
        <Tile label="Sent back" value={1} tone="text-danger-fg" />
      </div>
    </div>
  );
}

function ExportStep() {
  return (
    <div className="flex flex-col gap-3">
      <div className={cn(card, 'p-[22px]')}>
        <p className="font-code text-[11px] text-fg-muted">Q3 · SHORT ANSWER · MEDIUM</p>
        <p className="mt-2 text-base font-medium leading-snug text-fg">Explain why the Calvin cycle stops soon after a plant is moved into darkness.</p>
        <p className="mt-3 rounded-[10px] bg-success-soft p-3 text-[13px] leading-normal text-success-fg">
          It runs on ATP and NADPH from the light reactions. Without light, those run out.
        </p>
        <div className="mt-3.5 flex gap-2 text-[13px] font-medium text-fg">
          <span className="flex h-9 items-center rounded-lg border border-line px-3.5">Edit</span>
          <span className="flex h-9 items-center rounded-lg border border-line px-3.5">Regenerate</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-[18px] border border-line bg-surface px-4 py-3.5 text-[13px] text-fg">
        <span className="mr-auto font-semibold">Export 10 questions</span>
        <span className="rounded-lg bg-brand px-3 py-1.5 font-semibold text-brand-on">PDF</span>
        {['Word', 'CSV', 'JSON', 'TXT'].map((f) => (
          <span key={f} className="rounded-lg border border-line px-3 py-1.5">
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}
