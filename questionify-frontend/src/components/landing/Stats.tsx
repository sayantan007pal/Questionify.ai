/**
 * Stats Component
 * Metrics and statistics display section
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';

interface Stat {
  value: string;
  label: string;
  description?: string;
}

interface StatsProps extends React.HTMLAttributes<HTMLElement> {
  /** Stats to display */
  stats?: Stat[];
}

const defaultStats: Stat[] = [
  {
    value: '10,000+',
    label: 'Interviews Evaluated',
    description: 'And counting',
  },
  {
    value: '80%',
    label: 'Time Saved',
    description: 'On average',
  },
  {
    value: '95%',
    label: 'Accuracy Rate',
    description: 'AI scoring precision',
  },
  {
    value: '500+',
    label: 'Companies',
    description: 'Trust Questionify',
  },
];

export function Stats({
  className,
  stats = defaultStats,
  ...props
}: StatsProps) {
  return (
    <section
      className={cn(
        'relative overflow-hidden border-y border-slate-800 bg-gradient-to-r from-primary/10 via-violet/10 to-cyan/10',
        className
      )}
      {...props}
    >
      {/* Background pattern */}
      <div className="absolute inset-0 dot-pattern opacity-30" />
      
      <Container className="relative py-16 lg:py-20">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={cn(
                'text-center',
                index !== stats.length - 1 && 'lg:border-r lg:border-slate-800'
              )}
            >
              <div className="mb-2 bg-gradient-to-r from-primary via-violet to-cyan bg-clip-text text-4xl font-bold tracking-tight text-transparent lg:text-5xl">
                {stat.value}
              </div>
              <div className="text-lg font-semibold text-white">{stat.label}</div>
              {stat.description && (
                <div className="mt-1 text-sm text-slate-400">
                  {stat.description}
                </div>
              )}
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
