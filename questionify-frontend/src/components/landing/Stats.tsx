/**
 * Stats Component
 * Key benefits and value propositions display section
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Shield, Search, MessageSquare, FileCheck } from 'lucide-react';

interface Benefit {
  icon: React.ElementType;
  title: string;
  description: string;
}

interface StatsProps extends React.HTMLAttributes<HTMLElement> {
  /** Benefits to display */
  benefits?: Benefit[];
}

const defaultBenefits: Benefit[] = [
  {
    icon: Shield,
    title: 'Zero Plagiarism',
    description: 'Original questions synthesized from research',
  },
  {
    icon: Search,
    title: 'Research-Backed',
    description: 'Grounded in verified, current information',
  },
  {
    icon: MessageSquare,
    title: 'Conversational',
    description: 'Natural language requirement gathering',
  },
  {
    icon: FileCheck,
    title: 'Production-Ready',
    description: 'Export-ready formats for immediate use',
  },
];

export function Stats({
  className,
  benefits = defaultBenefits,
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
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon;
            return (
              <div
                key={benefit.title}
                className={cn(
                  'text-center',
                  index !== benefits.length - 1 && 'lg:border-r lg:border-slate-800'
                )}
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 via-violet/20 to-cyan/20">
                  <Icon className="h-7 w-7 text-primary" />
                </div>
                <div className="text-lg font-semibold text-white">{benefit.title}</div>
                <div className="mt-1 text-sm text-slate-400">
                  {benefit.description}
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
