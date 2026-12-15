import Link from 'next/link';
import type { ComponentProps } from 'react';
import { buttonClass } from '@/design-system/components/Button';
import { cn } from '@/lib/utils';

/** Navigation that looks like a Button but stays a link (new tab, middle-click, announced as a link). */
export function ButtonLink({ variant = 'primary', className, ...props }: ComponentProps<typeof Link> & { variant?: 'primary' | 'secondary' }) {
  return <Link className={cn(buttonClass(variant), className)} {...props} />;
}
