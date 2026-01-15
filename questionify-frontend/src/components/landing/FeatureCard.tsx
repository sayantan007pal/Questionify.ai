/**
 * FeatureCard Component
 * Individual feature card with icon and description
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface FeatureCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Feature icon */
  icon: LucideIcon;
  /** Feature title */
  title: string;
  /** Feature description */
  description: string;
  /** Icon color variant */
  iconColor?: 'primary' | 'violet' | 'cyan' | 'success' | 'warning';
}

const iconColors = {
  primary: 'bg-primary/10 text-primary',
  violet: 'bg-violet/10 text-violet',
  cyan: 'bg-cyan/10 text-cyan',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
};

export function FeatureCard({
  className,
  icon: Icon,
  title,
  description,
  iconColor = 'primary',
  ...props
}: FeatureCardProps) {
  return (
    <div
      className={cn('relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-sm transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10 group', className)}
      {...props}
    >
      {/* Icon */}
      <div
        className={cn(
          'mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110',
          iconColors[iconColor]
        )}
      >
        <Icon className="h-6 w-6" />
      </div>

      {/* Content */}
      <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed">{description}</p>
    </div>
  );
}
