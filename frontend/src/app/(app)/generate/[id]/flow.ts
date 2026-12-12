import type { Question, QuestionStats } from '@/types';

/** Where /generate/[id] sends a generation, by its status. */
export function generationHref(id: string, status: string, category?: string): string {
  if (category === 'coding') return `/generate-coding/${id}`;
  if (status === 'pending' || status === 'clarifying') return `/generate/${id}/review`;
  if (status === 'completed' || status === 'failed') return `/generate/${id}/results`;
  return `/generate/${id}/progress`;
}

/** The progress tiles: questions per pipeline step, out of the run's target. */
export function progressCounts(stats: QuestionStats | undefined, target: number) {
  const s = stats ?? { total: 0, approved: 0, generating: 0, reviewing: 0, rejected: 0, pending: 0 };
  return {
    total: Math.max(target, s.total),
    approved: s.approved,
    reviewing: s.reviewing,
    // Queued, being written and being rewritten all count as still being written.
    writing: Math.max(0, s.total - s.approved - s.reviewing - s.rejected),
    rejected: s.rejected,
  };
}

/** A question as plain text for the clipboard. */
export function questionText(q: Pick<Question, 'content' | 'options' | 'correctAnswer'>): string {
  const options = q.options?.map((o, i) => `${String.fromCharCode(65 + i)}. ${o.text}`).join('\n') ?? '';
  return `${q.content}\n${options}\nAnswer: ${q.correctAnswer || 'N/A'}`;
}
