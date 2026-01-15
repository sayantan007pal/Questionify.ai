/**
 * Section Component
 * Consistent vertical padding for page sections
 */

import * as React from 'react';
import { cn } from '@/lib/utils';

interface SectionProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Section size variant for vertical padding */
  size?: 'default' | 'sm' | 'lg' | 'xl';
  /** Optional background styling */
  variant?: 'default' | 'muted' | 'gradient' | 'pattern';
}

const sectionSizes = {
  sm: 'py-12 md:py-16 lg:py-20',
  default: 'py-16 md:py-24 lg:py-32',
  lg: 'py-24 md:py-32 lg:py-40',
  xl: 'py-32 md:py-40 lg:py-48',
};

const sectionVariants = {
  default: '',
  muted: 'bg-muted/50',
  gradient: 'bg-gradient-to-b from-background via-muted/30 to-background',
  pattern: 'hero-pattern',
};

const Section = React.forwardRef<HTMLDivElement, SectionProps>(
  ({ className, size = 'default', variant = 'default', ...props }, ref) => {
    return (
      <section
        ref={ref}
        className={cn(
          'relative w-full',
          sectionSizes[size],
          sectionVariants[variant],
          className
        )}
        {...props}
      />
    );
  }
);
Section.displayName = 'Section';

export { Section };
