import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// shortcut: copies the design-system Button's md primary/secondary classes, as Button has no link form; use that once it does.
const variants = {
  primary: 'bg-brand text-brand-on hover:bg-brand-hover',
  secondary: 'border border-line bg-surface text-fg hover:bg-surface-2',
};

/** Navigation that looks like a Button but stays a link (new tab, middle-click, announced as a link). */
export function ButtonLink({ variant = 'primary', className, ...props }: ComponentProps<typeof Link> & { variant?: keyof typeof variants }) {
  return (
    <Link
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 font-body text-sm font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
