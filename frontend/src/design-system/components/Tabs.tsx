import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem<V extends string = string> {
  value: V;
  label: string;
  icon?: ReactNode;
  /** A count or marker after the label. */
  meta?: ReactNode;
}

export interface TabsProps<V extends string> {
  label: string;
  items: TabItem<V>[];
  value: V;
  onChange: (value: V) => void;
  /** Id prefix that ties each tab to its panel (`${idPrefix}-panel-${value}`). */
  idPrefix?: string;
  className?: string;
}

/**
 * Underlined tabs for switching sections of one object (Problem / Solutions / Tests).
 * Scrolls sideways on narrow screens instead of wrapping.
 */
export function Tabs<V extends string>({ label, items, value, onChange, idPrefix = 'tabs', className }: TabsProps<V>) {
  return (
    <div role="tablist" aria-label={label} className={cn('flex gap-1 overflow-x-auto border-b border-line', className)}>
      {items.map((t) => {
        const on = t.value === value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${t.value}`}
            aria-selected={on}
            aria-controls={`${idPrefix}-panel-${t.value}`}
            onClick={() => onChange(t.value)}
            className={cn(
              '-mb-px inline-flex h-11 flex-none items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand',
              on ? 'border-brand text-fg' : 'border-transparent text-fg-muted hover:text-fg',
            )}
          >
            {t.icon}
            {t.label}
            {t.meta !== undefined && <span className="rounded bg-surface-2 px-1.5 font-code text-[11px] text-fg-muted">{t.meta}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ idPrefix = 'tabs', value, active, children, className }: { idPrefix?: string; value: string; active: boolean; children: ReactNode; className?: string }) {
  if (!active) return null;
  return (
    <div role="tabpanel" id={`${idPrefix}-panel-${value}`} aria-labelledby={`${idPrefix}-tab-${value}`} className={className}>
      {children}
    </div>
  );
}
