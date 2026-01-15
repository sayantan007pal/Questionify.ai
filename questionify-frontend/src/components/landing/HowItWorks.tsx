'use client';

/**
 * HowItWorks Component
 * Premium step-by-step process visualization with animations
 */

import * as React from 'react';
import { motion, useInView } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { MotionSection } from '@/components/ui/motion';
import {
  MessageSquare,
  Search,
  Brain,
  FileDown,
  type LucideIcon,
} from 'lucide-react';

interface Step {
  number: string;
  icon: LucideIcon;
  title: string;
  description: string;
  color: 'blue' | 'violet' | 'cyan' | 'emerald';
}

interface HowItWorksProps extends React.HTMLAttributes<HTMLElement> {
  badge?: string;
  title?: string;
  description?: string;
  steps?: Step[];
}

const colorClasses = {
  blue: {
    gradient: 'from-blue-600 to-blue-700',
    bg: 'bg-blue-100 dark:bg-blue-900/50',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-500/30',
    glow: 'shadow-blue-500/25',
  },
  violet: {
    gradient: 'from-violet-600 to-violet-700',
    bg: 'bg-violet-100 dark:bg-violet-900/50',
    text: 'text-violet-600 dark:text-violet-400',
    border: 'border-violet-500/30',
    glow: 'shadow-violet-500/25',
  },
  cyan: {
    gradient: 'from-cyan-600 to-cyan-700',
    bg: 'bg-cyan-100 dark:bg-cyan-900/50',
    text: 'text-cyan-600 dark:text-cyan-400',
    border: 'border-cyan-500/30',
    glow: 'shadow-cyan-500/25',
  },
  emerald: {
    gradient: 'from-emerald-600 to-emerald-700',
    bg: 'bg-emerald-100 dark:bg-emerald-900/50',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-500/30',
    glow: 'shadow-emerald-500/25',
  },
};

const defaultSteps: Step[] = [
  {
    number: '01',
    icon: MessageSquare,
    title: 'Describe Your Needs',
    description: 'Tell our AI what you need through natural conversation — topic, difficulty level, question types, and learning objectives.',
    color: 'blue',
  },
  {
    number: '02',
    icon: Search,
    title: 'AI Research Phase',
    description: 'Our agentic AI conducts comprehensive web research to gather current, verified information on your specified topics.',
    color: 'violet',
  },
  {
    number: '03',
    icon: Brain,
    title: 'Question Synthesis',
    description: 'Advanced AI synthesizes unique questions from research data, ensuring plagiarism-free content with deep concept coverage.',
    color: 'cyan',
  },
  {
    number: '04',
    icon: FileDown,
    title: 'Export & Deploy',
    description: 'Review, refine, and export your questions in production-ready formats — PDF, Word, or LMS-compatible files.',
    color: 'emerald',
  },
];

function StepCard({ 
  step, 
  index, 
  isLast 
}: { 
  step: Step; 
  index: number; 
  isLast: boolean;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.3 });
  const Icon = step.icon;
  const colors = colorClasses[step.color];
  const isEven = index % 2 === 0;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.5, delay: index * 0.15 }}
      className={cn(
        'relative lg:grid lg:grid-cols-2 lg:gap-16 lg:py-8',
      )}
    >
      {/* Connection Line - Desktop */}
      {!isLast && (
        <div className="absolute left-1/2 top-full hidden h-8 w-px bg-gradient-to-b from-slate-300 to-transparent dark:from-slate-700 lg:block" />
      )}

      {/* Content */}
      <div
        className={cn(
          'flex flex-col items-center text-center lg:items-start lg:text-left',
          !isEven && 'lg:col-start-2'
        )}
      >
        {/* Mobile: Number badge and icon */}
        <div className="flex items-center gap-4 mb-4 lg:hidden">
          <motion.div 
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-bold text-white',
              'bg-gradient-to-br shadow-lg',
              colors.gradient,
              colors.glow
            )}
            whileHover={{ scale: 1.05, rotate: 5 }}
          >
            {step.number}
          </motion.div>
          <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', colors.bg)}>
            <Icon className={cn('h-6 w-6', colors.text)} />
          </div>
        </div>
        
        <h3 className="mb-2 text-xl font-semibold text-slate-900 dark:text-white">{step.title}</h3>
        <p className="max-w-md text-slate-600 dark:text-slate-400 leading-relaxed">{step.description}</p>
      </div>

      {/* Desktop: Visual Card */}
      <div
        className={cn(
          'hidden lg:flex lg:justify-center',
          isEven ? 'lg:col-start-2' : 'lg:col-start-1 lg:row-start-1'
        )}
      >
        <motion.div 
          className={cn(
            'relative flex items-center gap-6 rounded-2xl p-6',
            'bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm',
            'border border-slate-200 dark:border-slate-800',
            'shadow-lg hover:shadow-xl transition-shadow duration-300'
          )}
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ duration: 0.2 }}
        >
          {/* Number Badge */}
          <motion.div 
            className={cn(
              'flex h-14 w-14 items-center justify-center rounded-xl text-lg font-bold text-white',
              'bg-gradient-to-br shadow-lg',
              colors.gradient,
              colors.glow
            )}
            whileHover={{ rotate: [0, -5, 5, 0] }}
            transition={{ duration: 0.5 }}
          >
            {step.number}
          </motion.div>

          {/* Icon */}
          <div className={cn('flex h-14 w-14 items-center justify-center rounded-xl', colors.bg)}>
            <Icon className={cn('h-7 w-7', colors.text)} />
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export function HowItWorks({
  className,
  badge = "How It Works",
  title = "From conversation to questions in minutes",
  description = "Our agentic AI handles the research and synthesis while you focus on what matters — creating assessments that truly test understanding.",
  steps = defaultSteps,
  ...props
}: HowItWorksProps) {
  return (
    <Section
      id="how-it-works"
      className={cn('bg-white dark:bg-slate-950', className)}
      {...props}
    >
      <Container size="wide">
        {/* Section Header */}
        <MotionSection className="mx-auto mb-16 max-w-2xl text-center">
          <Badge 
            variant="outline" 
            className="mb-4 border-violet-500/30 dark:border-violet-400/30 bg-violet-500/10 dark:bg-violet-400/10 text-violet-700 dark:text-violet-300"
          >
            {badge}
          </Badge>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-slate-600 dark:text-slate-400">
            {description}
          </p>
        </MotionSection>

        {/* Steps */}
        <div className="relative">
          {/* Connection Line - Desktop */}
          <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-blue-500/20 via-violet-500/20 to-emerald-500/20 lg:block" />

          <div className="space-y-12 lg:space-y-0">
            {steps.map((step, index) => (
              <StepCard
                key={step.number}
                step={step}
                index={index}
                isLast={index === steps.length - 1}
              />
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
