import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ChoiceOption<V extends string = string> {
  value: V;
  label: string;
  /** Shown after the label, e.g. a count. */
  meta?: ReactNode;
  description?: string;
  disabled?: boolean;
}

/* ---------------------------------------------------------------- Chips */

export interface ChipGroupProps<V extends string> {
  label: string;
  /** Small text after the label, e.g. "optional". */
  labelNote?: string;
  options: ChoiceOption<V>[];
  value: V[];
  onChange: (value: V[]) => void;
  /** `single` behaves like radio buttons (filters); `multiple` like checkboxes. */
  mode?: 'single' | 'multiple';
  /** Scroll sideways instead of wrapping — good for filters on mobile. */
  scroll?: boolean;
  hideLabel?: boolean;
}

/** Pill toggles — question types, filters. */
export function ChipGroup<V extends string>({ label, labelNote, options, value, onChange, mode = 'multiple', scroll, hideLabel }: ChipGroupProps<V>) {
  const toggle = (v: V) => {
    if (mode === 'single') return onChange([v]);
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className={cn('mb-2 text-[13px] font-medium text-fg', hideLabel && 'sr-only')}>
        {label}
        {labelNote && <span className="ml-1.5 font-normal text-fg-muted">{labelNote}</span>}
      </legend>
      <div className={cn('flex gap-2', scroll ? '-mx-1 overflow-x-auto px-1 pb-1' : 'flex-wrap')}>
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              disabled={o.disabled}
              onClick={() => toggle(o.value)}
              className={cn(
                'inline-flex h-9 flex-none items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50',
                on ? 'border-fg bg-fg text-canvas' : 'border-line bg-surface text-fg hover:bg-surface-2',
              )}
            >
              {mode === 'multiple' && on && <Check className="h-3.5 w-3.5" aria-hidden />}
              {o.label}
              {o.meta !== undefined && <span className={cn('font-code text-xs', on ? 'opacity-70' : 'text-fg-muted')}>{o.meta}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/* ---------------------------------------------------- Segmented control */

export interface SegmentedControlProps<V extends string> {
  label: string;
  options: ChoiceOption<V>[];
  value: V;
  onChange: (value: V) => void;
  /** Fill the container's width with equal segments. */
  fullWidth?: boolean;
  size?: 'sm' | 'md';
}

/** A compact single choice, e.g. All / Text / Coding. */
export function SegmentedControl<V extends string>({ label, options, value, onChange, fullWidth, size = 'sm' }: SegmentedControlProps<V>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex gap-1 rounded-lg bg-surface-2 p-1', fullWidth && 'flex w-full')}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-md px-3 font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50',
              size === 'sm' ? 'h-8 text-[13px]' : 'h-10 text-sm',
              fullWidth && 'flex-1',
              on ? 'bg-surface text-fg shadow-card' : 'text-fg-muted hover:text-fg',
            )}
          >
            {o.label}
            {o.meta !== undefined && <span className="font-code text-xs text-fg-muted">{o.meta}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------- Radio cards */

export interface RadioCardGroupProps<V extends string> {
  label: string;
  options: ChoiceOption<V>[];
  value: V;
  onChange: (value: V) => void;
  /** Columns at desktop width; always 2 on phones. */
  columns?: 2 | 3 | 4;
}

/** Big tappable choices with a description, e.g. difficulty. */
export function RadioCardGroup<V extends string>({ label, options, value, onChange, columns = 4 }: RadioCardGroupProps<V>) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[13px] font-medium text-fg">{label}</legend>
      <div className={cn('grid grid-cols-2 gap-2', columns === 3 && 'md:grid-cols-3', columns === 4 && 'md:grid-cols-4')}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                'relative flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand',
                on ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-surface-2',
              )}
            >
              <input type="radio" className="sr-only" checked={on} onChange={() => onChange(o.value)} disabled={o.disabled} />
              <span className={cn('text-sm font-semibold', on ? 'text-brand-fg' : 'text-fg')}>{o.label}</span>
              {o.description && <span className="text-xs leading-snug text-fg-muted">{o.description}</span>}
              {on && <Check className="absolute right-3 top-3 h-4 w-4 text-brand-fg" aria-hidden />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/* --------------------------------------------------------------- Switch */

export interface SwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** An on/off setting with a description, e.g. "Run solutions on Judge0". */
export function Switch({ label, description, checked, onChange, disabled }: SwitchProps) {
  return (
    <label className={cn('flex cursor-pointer items-start justify-between gap-4', disabled && 'cursor-not-allowed opacity-60')}>
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-fg">{label}</span>
        {description && <span className="text-xs text-fg-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex flex-none">
        <input
          type="checkbox"
          role="switch"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="h-6 w-10 rounded-full bg-line transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-canvas" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-surface shadow-card transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  );
}
