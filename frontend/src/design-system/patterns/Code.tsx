'use client';

import { useState } from 'react';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CodingLanguage } from '@/types';
import { Badge } from '../components/Badge';
import { IconButton } from '../components/Button';

export const LANGUAGE_LABELS: Record<CodingLanguage, string> = {
  python: 'Python',
  javascript: 'JavaScript',
  java: 'Java',
  cpp: 'C++',
  c: 'C',
};

/* ------------------------------------------------------------ CodeBlock */

export interface CodeBlockProps {
  /** Code per language. Only languages present get a tab. */
  code: Partial<Record<CodingLanguage, string>>;
  defaultLanguage?: CodingLanguage;
  title?: string;
  /** Status per language, e.g. tests passed when run on Judge0. */
  results?: Partial<Record<CodingLanguage, 'passed' | 'failed'>>;
  /** Controlled language, e.g. to share one choice between blocks; pair with `onLanguageChange`. */
  language?: CodingLanguage;
  onLanguageChange?: (language: CodingLanguage) => void;
}

/** Multi-language code with a language switcher and copy button. Always dark, in both themes. */
export function CodeBlock({ code, defaultLanguage, title, results, language, onLanguageChange }: CodeBlockProps) {
  const langs = (Object.keys(LANGUAGE_LABELS) as CodingLanguage[]).filter((l) => code[l] !== undefined);
  const [own, setOwn] = useState<CodingLanguage>(defaultLanguage ?? langs[0]);
  const picked = language ?? own;
  // A language this block has no code for falls back to its first tab.
  const lang = langs.includes(picked) ? picked : langs[0];
  const setLang = (l: CodingLanguage) => {
    setOwn(l);
    onLanguageChange?.(l);
  };
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard?.writeText(code[lang] ?? '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-[#111418]">
      <div className="flex items-center gap-2 border-b border-white/10 px-2">
        {title && <span className="hidden px-2 text-[13px] font-medium text-white/90 sm:inline">{title}</span>}
        <div role="tablist" aria-label="Language" className="flex flex-1 gap-0.5 overflow-x-auto py-1.5">
          {langs.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={l === lang}
              onClick={() => setLang(l)}
              className={cn(
                'inline-flex h-11 flex-none items-center gap-1.5 rounded-md px-2.5 font-code text-xs transition-colors sm:h-8',
                l === lang ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white',
              )}
            >
              {results?.[l] && <span className={cn('h-1.5 w-1.5 rounded-full', results[l] === 'passed' ? 'bg-[#B8F35A]' : 'bg-[#FF7A6B]')} aria-label={results[l]} />}
              {LANGUAGE_LABELS[l]}
            </button>
          ))}
        </div>
        <IconButton label={copied ? 'Copied' : 'Copy code'} size="lg" className="text-white/70 hover:bg-white/10 hover:text-white sm:h-8 sm:w-8" icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} onClick={copy} />
      </div>
      <pre tabIndex={0} aria-label={`${LANGUAGE_LABELS[lang]} code`} className="overflow-x-auto p-4 font-code focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand text-[13px] leading-relaxed text-[#E8EAED]">
        <code>{code[lang]}</code>
      </pre>
    </div>
  );
}

/* --------------------------------------------------------- TestCaseList */

export interface TestCaseView {
  input: string;
  expectedOutput: string;
  hidden?: boolean;
  explanation?: string;
  /** Result of the last run, if any. */
  result?: 'passed' | 'failed';
}

/** Test cases as input/expected pairs. Hidden cases are collapsed until revealed. */
export function TestCaseList({ cases }: { cases: TestCaseView[] }) {
  const [reveal, setReveal] = useState(false);
  const hidden = cases.filter((c) => c.hidden).length;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-9 items-center justify-between gap-2">
        <span className="text-sm text-fg-muted">
          {cases.length - hidden} visible · {hidden} hidden
        </span>
        {hidden > 0 && (
          <button type="button" onClick={() => setReveal((r) => !r)} className="inline-flex h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-brand-fg hover:bg-brand-soft sm:h-9">
            {reveal ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            {reveal ? 'Hide hidden cases' : 'Show hidden cases'}
          </button>
        )}
      </div>
      {cases.map((c, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center gap-2 border-b border-line-subtle px-4 py-2.5">
            <span className="font-code text-xs text-fg-muted">#{i + 1}</span>
            {c.hidden && <Badge>Hidden</Badge>}
            {c.result && <Badge tone={c.result === 'passed' ? 'success' : 'danger'}>{c.result === 'passed' ? 'Passed' : 'Failed'}</Badge>}
          </div>
          {c.hidden && !reveal ? (
            <p className="px-4 py-3 text-sm text-fg-muted">Hidden from candidates.</p>
          ) : (
            <>
              <div className="grid gap-px bg-line-subtle sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 bg-surface px-4 py-3">
                  <span className="text-xs font-medium text-fg-muted">Input</span>
                  <pre className="overflow-x-auto font-code text-[13px] text-fg">{c.input}</pre>
                </div>
                <div className="flex flex-col gap-1.5 bg-surface px-4 py-3">
                  <span className="text-xs font-medium text-fg-muted">Expected output</span>
                  <pre className="overflow-x-auto font-code text-[13px] text-fg">{c.expectedOutput}</pre>
                </div>
              </div>
              {c.explanation && <p className="border-t border-line-subtle px-4 py-3 text-sm text-fg-muted">{c.explanation}</p>}
            </>
          )}
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------- JudgeScore */

export interface JudgeCriterion {
  label: string;
  /** 0–10. */
  score: number;
  /** Share of the overall score, e.g. 25 for 25%. */
  weight?: number;
}

/** The judge agent's verdict: overall score and each criterion as a bar. */
export function JudgeScore({ overall, criteria, decision, attempt }: { overall: number; criteria: JudgeCriterion[]; decision: 'approved' | 'rejected'; attempt?: number }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <span className="font-heading text-3xl font-semibold text-fg">{overall.toFixed(1)}</span>
          <span className="text-sm text-fg-muted">/ 10</span>
        </div>
        <div className="flex items-center gap-2">
          {attempt && <span className="font-code text-xs text-fg-muted">attempt {attempt}</span>}
          <Badge tone={decision === 'approved' ? 'success' : 'danger'}>{decision === 'approved' ? 'Approved' : 'Rejected'}</Badge>
        </div>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {criteria.map((c) => (
          <div key={c.label} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-[13px]">
            <dt className="text-fg">
              {c.label}
              {c.weight && <span className="ml-1 text-fg-muted">· {c.weight}%</span>}
            </dt>
            <dd className="font-code text-fg-muted">{c.score.toFixed(1)}</dd>
            <dd className="col-span-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
              <div className={cn('h-full rounded-full', c.score >= 7 ? 'bg-success' : c.score >= 5 ? 'bg-warning' : 'bg-danger')} style={{ width: `${c.score * 10}%` }} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
