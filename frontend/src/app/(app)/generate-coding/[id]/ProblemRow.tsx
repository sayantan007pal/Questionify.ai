import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Badge, DifficultyBadge, StatusBadge } from '@/design-system/components/Badge';
import { toPipelineStatus } from '@/lib/pipeline';
import { cn } from '@/lib/utils';
import type { CodingQuestion } from '@/types';
import { latestJudgeScore, presentCode } from './coding';

const MAX_TAGS = 5;

/** One coding problem in a list. Approved problems link to their page; the rest show where they are in the pipeline. */
export function ProblemRow({ question: q, generationId }: { question: CodingQuestion; generationId: string }) {
  // Numbered by generation order, as on the problem's own page.
  const n = (q.order ?? 0) + 1;
  const approved = q.status === 'approved';
  const score = latestJudgeScore(q);
  const tags = q.topic_tags ?? [];
  const body = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-code text-xs text-fg-muted">P{n}</span>
          <StatusBadge status={toPipelineStatus(q.status)} label={q.status === 'regenerating' ? 'Rewriting' : undefined} className="mr-1" />
          {q.difficulty && <DifficultyBadge level={q.difficulty} />}
          {tags.slice(0, MAX_TAGS).map((t) => (
            <Badge key={t} tone="brand">
              {t}
            </Badge>
          ))}
          {tags.length > MAX_TAGS && <span className="text-xs text-fg-muted">+{tags.length - MAX_TAGS} more</span>}
          {score !== undefined && <span className="ml-auto font-code text-xs text-fg-muted">judge {score.toFixed(1)}</span>}
        </span>
        <span className={cn('break-words text-[15px] font-medium leading-relaxed', approved ? 'text-fg' : 'text-fg-muted')}>{q.title || `Problem ${n}`}</span>
        {approved && (
          <span className="text-[13px] text-fg-muted">
            {q.testCases?.length ?? 0} test cases · {Object.keys(presentCode(q.solutionCode)).length} language solutions
          </span>
        )}
      </div>
      {approved && <ChevronRight className="mt-0.5 h-5 w-5 flex-none text-fg-muted" aria-hidden />}
    </>
  );

  return approved ? (
    <Link
      href={`/generate-coding/${generationId}/question/${q.questionId}`}
      className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:p-5"
    >
      {body}
    </Link>
  ) : (
    <div className="flex items-start gap-3 rounded-xl border border-dashed border-line bg-surface/60 p-4 sm:p-5">{body}</div>
  );
}
