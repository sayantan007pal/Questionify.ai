'use client';

/**
 * Stats Component (Trust Indicators)
 * Key benefits section with scroll-triggered animations
 */

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { MotionGrid, MotionGridItem } from '@/components/ui/motion';
import { Shield, Search, MessageSquare, FileCheck } from 'lucide-react';

interface Benefit {
  icon: React.ElementType;
  title: string;
  description: string;
  color: string;
}

interface StatsProps extends React.HTMLAttributes<HTMLElement> {
  benefits?: Benefit[];
}

const defaultBenefits: Benefit[] = [
  {
    icon: Shield,
    title: 'Zero Plagiarism',
    description: 'Original questions synthesized from research',
    color: 'text-blue-600 dark:text-blue-400',
  },
  {
    icon: Search,
    title: 'Research-Backed',
    description: 'Grounded in verified, current information',
    color: 'text-violet-600 dark:text-violet-400',
  },
  {
    icon: MessageSquare,
    title: 'Conversational',
    description: 'Natural language requirement gathering',
    color: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    icon: FileCheck,
    title: 'Production-Ready',
    description: 'Export-ready formats for immediate use',
    color: 'text-emerald-600 dark:text-emerald-400',
  },
];

export function Stats({
  className,
  benefits = defaultBenefits,
  ...props
}: StatsProps) {
  return (
    <section
      id="stats"
      className={cn(
        'relative overflow-hidden',
        'border-y border-slate-200 dark:border-slate-800',
        'bg-gradient-to-r from-blue-50/50 via-violet-50/50 to-cyan-50/50',
        'dark:from-blue-950/30 dark:via-violet-950/30 dark:to-cyan-950/30',
        className
      )}
      {...props}
    >
      {/* Background pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#00000008_1px,transparent_1px)] dark:bg-[radial-gradient(#ffffff08_1px,transparent_1px)] bg-[size:20px_20px]" />
      
      <Container size="wide" className="relative py-16 lg:py-20">
        <MotionGrid className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon;
            return (
              <MotionGridItem key={benefit.title}>
                <motion.div
                  className={cn(
                    'text-center group cursor-default',
                    index !== benefits.length - 1 && 'lg:border-r lg:border-slate-200 dark:lg:border-slate-800'
                  )}
                  whileHover={{ scale: 1.02 }}
                  transition={{ duration: 0.2 }}
                >
                  <motion.div 
                    className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 via-violet-100 to-cyan-100 dark:from-blue-900/50 dark:via-violet-900/50 dark:to-cyan-900/50 shadow-lg shadow-blue-500/10 dark:shadow-blue-500/5 transition-transform group-hover:scale-110"
                  >
                    <Icon className={cn('h-7 w-7', benefit.color)} />
                  </motion.div>
                  <div className="text-lg font-semibold text-slate-900 dark:text-white">{benefit.title}</div>
                  <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {benefit.description}
                  </div>
                </motion.div>
              </MotionGridItem>
            );
          })}
        </MotionGrid>
      </Container>
    </section>
  );
}
