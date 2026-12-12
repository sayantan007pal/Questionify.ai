'use client';

import { useId, useState } from 'react';
import { Check, ChevronDown, Copy, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Question } from '@/types';
import { Badge, DifficultyBadge, QuestionTypeBadge } from '../components/Badge';
import { Button } from '../components/Button';

export interface QuestionCardProps {
  question: Question;
  /** 1-based position shown as Q1, Q2… */
  index: number;
  /** Start open. The card manages its own open state after that. */
  defaultExpanded?: boolean;
  /** Show a checkbox for bulk actions (regenerate several). */
  selectable?: boolean;
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  onEdit?: (q: Question) => void;
  onRegenerate?: (q: Question) => void;
  /** Copy the question as text. */
  onCopy?: (q: Question) => void;
  onDelete?: (q: Question) => void;
  /** Busy state while this question is being rewritten. */
  regenerating?: boolean;
}

const LETTERS = 'ABCDEFGH';

/** One generated question: header, the question, then answer and explanation when opened. */
export function QuestionCard({ question: q, index, defaultExpanded, selectable, selected, onSelectedChange, onEdit, onRegenerate, onCopy, onDelete, regenerating }: QuestionCardProps) {
  const [open, setOpen] = useState(!!defaultExpanded);
  const bodyId = useId();

  return (
    <article className={cn('rounded-xl border bg-surface transition-colors [overflow-wrap:anywhere]', selected ? 'border-brand' : 'border-line')}>
      <div className="flex items-start gap-3 p-4 sm:p-5">
        {selectable && (
          // A 44px hit area around the 16px box, without moving the layout.
          <label className="-m-3 flex h-11 w-11 flex-none cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              checked={!!selected}
              onChange={(e) => onSelectedChange?.(e.target.checked)}
              aria-label={`Select question ${index}`}
              className="h-4 w-4 rounded border-line accent-[rgb(var(--q-brand))]"
            />
          </label>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={bodyId}
          className="flex min-w-0 flex-1 flex-col gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4 focus-visible:ring-offset-surface"
        >
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-code text-xs text-fg-muted">Q{index}</span>
            <QuestionTypeBadge type={q.type} short />
            <DifficultyBadge level={q.difficulty} />
            {q.isEdited && <Badge tone="warning">Edited</Badge>}
            {q.concept && <span className="ml-auto hidden text-xs text-fg-muted sm:inline">{q.concept}</span>}
          </span>
          <span className="text-[15px] font-medium leading-relaxed text-fg">{q.content}</span>
        </button>
        <ChevronDown className={cn('mt-1 h-5 w-5 flex-none text-fg-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </div>

      {open && (
        <div id={bodyId} className="flex flex-col gap-3 border-t border-line-subtle px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
          {q.options && q.options.length > 0 && (
            <ol className="flex flex-col gap-1.5" aria-label="Options">
              {q.options.map((o, i) => (
                <li
                  key={i}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm',
                    o.isCorrect ? 'border-success bg-success-soft font-medium text-success-fg' : 'border-line-subtle text-fg',
                  )}
                >
                  <span className={cn('font-code text-xs', !o.isCorrect && 'text-fg-muted')}>{LETTERS[i]}</span>
                  <span className="flex-1">{o.text}</span>
                  {o.isCorrect && <Check className="h-4 w-4 flex-none" role="img" aria-label="Correct answer" />}
                </li>
              ))}
            </ol>
          )}
          {(!q.options || q.options.length === 0) && q.correctAnswer && (
            <div className="rounded-lg border border-success/40 bg-success-soft px-3 py-2.5 text-sm text-success-fg">
              <span className="font-semibold">Answer: </span>
              {q.correctAnswer}
            </div>
          )}
          {q.explanation && (
            <p className="rounded-lg bg-surface-2 px-3 py-2.5 text-sm leading-relaxed text-fg-muted">
              <span className="font-semibold text-fg">Why: </span>
              {q.explanation}
            </p>
          )}
          {(onEdit || onRegenerate || onCopy || onDelete) && (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              {onEdit && (
                <Button variant="secondary" leftIcon={<Pencil className="h-4 w-4" />} onClick={() => onEdit(q)} className="h-11 sm:h-9">
                  Edit
                </Button>
              )}
              {onRegenerate && (
                <Button variant="secondary" loading={regenerating} leftIcon={<RefreshCw className="h-4 w-4" />} onClick={() => onRegenerate(q)} className="h-11 sm:h-9">
                  Regenerate
                </Button>
              )}
              {onCopy && (
                <Button variant="secondary" leftIcon={<Copy className="h-4 w-4" />} onClick={() => onCopy(q)} className="h-11 sm:h-9">
                  Copy
                </Button>
              )}
              {onDelete && (
                <Button variant="ghost" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => onDelete(q)} className="h-11 text-danger-fg hover:text-danger-fg sm:h-9">
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
