'use client';

/**
 * ValueProposition Component
 * Blue Ocean Strategy section with comparison layout
 */

import * as React from 'react';
import { motion, useInView } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { MotionSection } from '@/components/ui/motion';
import {
  Search,
  Shield,
  MessageSquare,
  FileCheck,
  ArrowRight,
  X,
  Check,
  Sparkles,
} from 'lucide-react';

interface ValuePropositionProps extends React.HTMLAttributes<HTMLElement> {
  badge?: string;
  title?: string;
  description?: string;
}

const differentiators = [
  {
    icon: Search,
    traditional: 'Template-based generation',
    questionify: 'Research-first approach',
    description: 'Our AI researches topics before generating questions, ensuring accuracy and depth.',
    color: 'blue',
  },
  {
    icon: Shield,
    traditional: 'Rephrasing existing content',
    questionify: 'Plagiarism prevention through synthesis',
    description: 'Questions are synthesized from multiple sources, creating truly original content.',
    color: 'violet',
  },
  {
    icon: MessageSquare,
    traditional: 'Form-based inputs',
    questionify: 'Conversational requirements gathering',
    description: 'Natural conversation to understand your exact needs, not rigid form fields.',
    color: 'cyan',
  },
  {
    icon: FileCheck,
    traditional: 'Basic exports',
    questionify: 'Production-grade outputs',
    description: 'Export in multiple formats ready for immediate deployment in any system.',
    color: 'emerald',
  },
];

const colorMap = {
  blue: 'text-blue-600 dark:text-blue-400',
  violet: 'text-violet-600 dark:text-violet-400',
  cyan: 'text-cyan-600 dark:text-cyan-400',
  emerald: 'text-emerald-600 dark:text-emerald-400',
};

function ComparisonCard({ 
  item, 
  index 
}: { 
  item: typeof differentiators[0]; 
  index: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.3 });
  const Icon = item.icon;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className={cn(
        'group relative overflow-hidden rounded-2xl p-6',
        'bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm',
        'border border-slate-200 dark:border-slate-800',
        'shadow-sm hover:shadow-xl transition-all duration-300',
        'hover:border-blue-500/30 dark:hover:border-blue-400/30'
      )}
    >
      {/* Icon */}
      <motion.div
        className={cn(
          'mb-5 flex h-12 w-12 items-center justify-center rounded-xl',
          'bg-gradient-to-br from-blue-100 via-violet-100 to-cyan-100',
          'dark:from-blue-900/50 dark:via-violet-900/50 dark:to-cyan-900/50',
          'transition-transform duration-300 group-hover:scale-110'
        )}
        whileHover={{ rotate: [0, -5, 5, 0] }}
        transition={{ duration: 0.5 }}
      >
        <Icon className={cn('h-6 w-6', colorMap[item.color as keyof typeof colorMap])} />
      </motion.div>

      {/* Comparison */}
      <div className="mb-4 space-y-3">
        {/* Old way */}
        <div className="flex items-center gap-3">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <X className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
          </div>
          <span className="text-sm text-slate-500 dark:text-slate-500 line-through">
            {item.traditional}
          </span>
        </div>
        
        {/* Arrow */}
        <div className="flex items-center gap-3 pl-[42px]">
          <ArrowRight className={cn('h-4 w-4', colorMap[item.color as keyof typeof colorMap])} />
        </div>
        
        {/* New way */}
        <div className="flex items-center gap-3">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {item.questionify}
          </span>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
        {item.description}
      </p>
    </motion.div>
  );
}

export function ValueProposition({
  className,
  badge = "Blue Ocean Strategy",
  title = "A fundamentally different approach",
  description = "Questionify occupies a unique position by combining research-driven AI with conversational design, creating assessment questions that others simply cannot.",
  ...props
}: ValuePropositionProps) {
  const quoteRef = React.useRef<HTMLDivElement>(null);
  const isQuoteInView = useInView(quoteRef, { once: true, amount: 0.5 });

  return (
    <Section
      id="value-proposition"
      className={cn('bg-slate-50/50 dark:bg-slate-900/50', className)}
      {...props}
    >
      <Container size="wide">
        {/* Section Header */}
        <MotionSection className="mx-auto mb-16 max-w-2xl text-center">
          <Badge 
            variant="outline" 
            className="mb-4 border-cyan-500/30 dark:border-cyan-400/30 bg-cyan-500/10 dark:bg-cyan-400/10 text-cyan-700 dark:text-cyan-300"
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

        {/* Comparison Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          {differentiators.map((item, index) => (
            <ComparisonCard key={item.questionify} item={item} index={index} />
          ))}
        </div>

        {/* Quote Card */}
        <motion.div 
          ref={quoteRef}
          initial={{ opacity: 0, y: 30 }}
          animate={isQuoteInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-16"
        >
          <div className={cn(
            'relative overflow-hidden rounded-2xl p-8 text-center',
            'bg-gradient-to-br from-blue-500/10 via-violet-500/10 to-cyan-500/10',
            'dark:from-blue-900/30 dark:via-violet-900/30 dark:to-cyan-900/30',
            'border border-blue-500/20 dark:border-blue-400/20',
            'backdrop-blur-sm'
          )}>
            {/* Background pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:40px_40px]" />
            
            <div className="relative">
              <motion.div
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-violet-600 to-cyan-600 shadow-lg shadow-blue-500/25"
              >
                <Sparkles className="h-7 w-7 text-white" />
              </motion.div>
              <blockquote className="text-xl font-medium text-slate-900 dark:text-white md:text-2xl leading-relaxed">
                "Generate unique, research-backed assessment questions that test deep understanding without plagiarism concerns — tailored to your exact needs through AI-guided conversation."
              </blockquote>
            </div>
          </div>
        </motion.div>
      </Container>
    </Section>
  );
}
