import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const control =
  'w-full rounded-lg border bg-surface px-3 text-sm text-fg placeholder:text-fg-muted/80 transition-colors ' +
  'focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand disabled:opacity-60';

interface FieldProps {
  label: string;
  /** Small text after the label, e.g. "optional". */
  labelNote?: string;
  /** Help under the control. Replaced by `error` when set. */
  hint?: ReactNode;
  error?: string;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
  className?: string;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}

/** Label, control and help text, wired up for accessibility. */
export function Field({ label, labelNote, hint, error, hideLabel, className, children }: FieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const help = error ?? hint;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className={cn('text-[13px] font-medium text-fg', hideLabel && 'sr-only')}>
        {label}
        {labelNote && <span className="ml-1.5 font-normal text-fg-muted">{labelNote}</span>}
      </label>
      {children({ id, describedBy: help ? helpId : undefined, invalid: !!error })}
      {help && (
        <p id={helpId} className={cn('text-xs', error ? 'text-danger-fg' : 'text-fg-muted')}>
          {help}
        </p>
      )}
    </div>
  );
}

type Common = Omit<FieldProps, 'children'>;

export type TextFieldProps = Common & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>;

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, labelNote, hint, error, hideLabel, className, ...props },
  ref,
) {
  return (
    <Field {...{ label, labelNote, hint, error, hideLabel, className }}>
      {({ id, describedBy, invalid }) => (
        <input
          ref={ref}
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={cn(control, 'h-10', invalid ? 'border-danger' : 'border-line')}
          {...props}
        />
      )}
    </Field>
  );
});

export type TextAreaProps = Common &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> & {
    /** Show a character counter under the field. */
    showCount?: boolean;
  };

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { label, labelNote, hint, error, hideLabel, className, showCount, rows = 6, ...props },
  ref,
) {
  const count = typeof props.value === 'string' ? props.value.length : undefined;
  const help = showCount && count !== undefined ? (
    <span className="flex justify-between gap-2"><span>{hint}</span><span className="font-code">{count.toLocaleString()} chars</span></span>
  ) : hint;
  return (
    <Field {...{ label, labelNote, hint: help, error, hideLabel, className }}>
      {({ id, describedBy, invalid }) => (
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={cn(control, 'resize-y py-2.5 leading-relaxed', invalid ? 'border-danger' : 'border-line')}
          {...props}
        />
      )}
    </Field>
  );
});

export type SelectProps = Common &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> & {
    options: { value: string; label: string }[];
  };

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, labelNote, hint, error, hideLabel, className, options, ...props },
  ref,
) {
  return (
    <Field {...{ label, labelNote, hint, error, hideLabel, className }}>
      {({ id, describedBy, invalid }) => (
        <div className="relative">
          <select
            ref={ref}
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={cn(control, 'h-10 appearance-none pr-9', invalid ? 'border-danger' : 'border-line')}
            {...props}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted" aria-hidden />
        </div>
      )}
    </Field>
  );
});
