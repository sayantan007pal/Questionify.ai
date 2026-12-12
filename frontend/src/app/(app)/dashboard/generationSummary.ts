import type { Stat } from '@/design-system/components/Card';
import type { PipelineStatus } from '@/design-system/components/Badge';
import type { GenerationKind, GenerationSummary } from '@/design-system/patterns/Generation';
import { toPipelineStatus } from '@/lib/pipeline';
import type { Generation, GenerationTracking, JDRequirements } from '@/types';

/** A row of GET /generations. The list holds text and coding generations alike (told apart by questionCategory). */
export type ListedGeneration = Omit<Generation, 'sourceContent'> & { jdRequirements?: Partial<JDRequirements> };

/** What both the text progress and the coding status endpoints return. */
export interface GenerationProgress {
  status: string;
  errorMessage?: string;
  questionStats?: { total: number; approved: number; reviewing?: number; executing?: number };
  tracking?: GenerationTracking | null;
}

export type TypeFilter = 'all' | GenerationKind;

export const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'text', label: 'Text' },
  { value: 'coding', label: 'Coding' },
];

export const kindOf = (g: ListedGeneration): GenerationKind => (g.questionCategory === 'coding' ? 'coding' : 'text');

const RUNNING = new Set<PipelineStatus>(['researching', 'generating', 'judging', 'executing']);

/** Agents are working on it: shown as a live pipeline and polled. */
export const isRunning = (status: PipelineStatus) => RUNNING.has(status);

const TEXT_PAGE: Record<string, string> = {
  pending: 'review',
  clarifying: 'review',
  researching: 'progress',
  generating: 'progress',
  completed: 'results',
  failed: 'results',
};

/** The page for a generation in this status. Coding runs have no clarify step: they go from progress to results. */
export function generationHref(kind: GenerationKind, id: string, status: string): string {
  if (kind === 'coding') return `/generate-coding/${id}/${status === 'completed' || status === 'failed' ? 'results' : 'progress'}`;
  // Unknown statuses go to /generate/[id], which picks the page itself.
  return TEXT_PAGE[status] ? `/generate/${id}/${TEXT_PAGE[status]}` : `/generate/${id}`;
}

/** "Just now", "5 min ago", "3 h ago", "Yesterday" (the calendar day before), then "Dec 6" (with the year when it isn't this year). */
export function relativeTime(iso: string, now: Date): string {
  const then = new Date(iso);
  const min = Math.floor((now.getTime() - then.getTime()) / 60_000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} h ago`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (then.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: then.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}

const LEVEL: Record<string, string> = { junior: 'Junior', mid: 'Mid level', senior: 'Senior', lead: 'Lead' };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const line = (...parts: (string | false | undefined | 0)[]) => parts.filter(Boolean).join(' · ');

// 'Auto-detect' is what the API stores when the user gave no topic.
const textTopic = (g: ListedGeneration) => (g.requirements?.topic !== 'Auto-detect' && g.requirements?.topic) || g.extractedTopics?.slice(0, 3).join(', ');

/** The run's name, the same on the dashboard and on the run's own pages. */
export function generationTitle(g: ListedGeneration, kind: GenerationKind = kindOf(g)): string {
  if (kind === 'coding') {
    const jd = g.jdRequirements ?? {};
    return [jd.targetRole || g.requirements?.topic, jd.companies?.join(', ')].filter(Boolean).join(' — ') || 'Coding questions';
  }
  return textTopic(g) || g.requirements?.useCase || 'Untitled generation';
}

function titles(g: ListedGeneration, kind: GenerationKind): { title: string; subtitle: string } {
  if (kind === 'coding') {
    const jd = g.jdRequirements ?? {};
    const count = jd.questionsCount ?? g.requirements?.questionsPerFile;
    return { title: generationTitle(g, kind), subtitle: line(LEVEL[jd.experienceLevel ?? ''], count && plural(count, 'problem')) };
  }
  const r = g.requirements;
  const topic = textTopic(g);
  const difficulty = r?.difficultyLevel && (r.difficultyLevel === 'auto' ? 'Auto difficulty' : cap(r.difficultyLevel));
  return { title: generationTitle(g, kind), subtitle: line(topic && r?.useCase, difficulty) };
}

/** A listed generation, with its latest progress when known, as a design-system row. */
export function toGenerationSummary(g: ListedGeneration, progress: GenerationProgress | undefined, now: Date): GenerationSummary {
  const kind = kindOf(g);
  // The progress status comes from the newest pipeline tracking, which a start that failed early leaves at 'researching'.
  const status = g.status === 'completed' || g.status === 'failed' ? g.status : progress?.status ?? g.status;
  const approved = progress?.questionStats?.approved ?? 0;
  const requested = g.jdRequirements?.questionsCount ?? g.requirements?.questionsPerFile ?? 0;
  const errorMessage = status === 'failed' ? progress?.errorMessage ?? g.errorMessage : undefined;
  return {
    id: g.id,
    kind,
    ...titles(g, kind),
    status: toPipelineStatus(status),
    approved,
    total: Math.max(requested, approved),
    updated: relativeTime(g.updatedAt, now),
    href: generationHref(kind, g.id, status),
    errorMessage,
  };
}

/** Counts under a live pipeline card, only those above zero. */
export function liveFacts(progress?: GenerationProgress): { label: string; value: number }[] {
  const s = progress?.questionStats;
  return [
    { label: 'in review', value: s?.reviewing ?? 0 },
    { label: 'running tests', value: s?.executing ?? 0 },
  ].filter((f) => f.value > 0);
}

/** Rows of this type whose title or subtitle contains the query. */
export function filterRows(rows: GenerationSummary[], type: TypeFilter, query: string): GenerationSummary[] {
  const q = query.trim().toLowerCase();
  return rows.filter((r) => (type === 'all' || r.kind === type) && (!q || `${r.title} ${r.subtitle}`.toLowerCase().includes(q)));
}

/** Dashboard numbers. `total` counts every generation; the rest come from the loaded (most recent) rows, and say so. */
export function dashboardStats(rows: GenerationSummary[], total: number): Stat[] {
  const recent = total > rows.length ? `Last ${rows.length} generations` : undefined;
  const live = rows.filter((r) => isRunning(r.status));
  const coding = live.filter((r) => r.kind === 'coding').length;
  return [
    { label: 'Generations', value: total },
    { label: 'Approved questions', value: rows.reduce((n, r) => n + r.approved, 0), note: recent },
    { label: 'Running', value: live.length, note: live.length ? `${live.length - coding} text · ${coding} coding` : undefined },
    { label: 'Completed', value: rows.filter((r) => r.status === 'completed').length, note: recent },
  ];
}
