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

// ... imports ...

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
              'flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white',
              'bg-gradient-to-br from-primary-600 to-accent-600 shadow-lg shadow-primary-500/20'
            )}
          >
            {step.number}
          </motion.div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400">
            <Icon className="h-6 w-6" />
          </div>
        </div>
        
        <h3 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">{step.title}</h3>
        <p className="max-w-md text-gray-600 dark:text-gray-400 leading-relaxed">{step.description}</p>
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
            'relative flex items-center gap-6 rounded-2xl p-6 transition-all duration-300',
            // Light Mode
            'bg-gray-50 border border-gray-200',
            'hover:border-primary-300 hover:bg-primary-50 hover:shadow-lg',
            // Dark Mode
            'dark:bg-white/5 dark:border-white/10',
            'dark:hover:border-primary-500/50 dark:hover:bg-primary-500/10'
          )}
          whileHover={{ scale: 1.02, y: -2 }}
        >
          {/* Number Badge */}
          <motion.div 
            className={cn(
              'flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white',
              'bg-gradient-to-br from-primary-600 to-accent-600 shadow-lg shadow-primary-500/20'
            )}
            whileHover={{ rotate: [0, -5, 5, 0] }}
            transition={{ duration: 0.5 }}
          >
            {step.number}
          </motion.div>

          {/* Icon */}
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400">
            <Icon className="h-7 w-7" />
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
      className={cn('bg-white dark:bg-gray-900', className)}
      {...props}
    >
      <Container size="wide">
        {/* Section Header */}
        <MotionSection className="mx-auto mb-16 max-w-2xl text-center">
          <Badge 
            variant="outline" 
            className="mb-4 border-primary-500/30 bg-primary-500/10 text-primary-600 dark:text-primary-400"
          >
            {badge}
          </Badge>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl font-heading">
            {title}
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            {description}
          </p>
        </MotionSection>

        {/* Steps */}
        <div className="relative">
          {/* Connection Line - Desktop */}
          <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-primary-200 via-accent-200 to-primary-200 dark:from-primary-500 dark:via-accent-500 dark:to-primary-500 lg:block opacity-30" />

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
