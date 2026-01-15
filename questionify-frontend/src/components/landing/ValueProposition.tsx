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

// ... imports ...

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
  const colors = colorMap[item.color as keyof typeof colorMap];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="grid gap-6 md:grid-cols-2"
    >
      {/* Old Approach */}
      <div className={cn(
        'rounded-2xl p-6 transition-all duration-300',
        'bg-white border border-gray-300 opacity-60',
        'dark:bg-white/5 dark:border-white/10 dark:opacity-50'
      )}>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <X className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <span className="text-sm font-medium text-gray-500 line-through">Traditional Approach</span>
        </div>
        <p className="text-gray-600 dark:text-gray-400 font-medium text-lg mb-2">{item.traditional}</p>
      </div>

      {/* New Approach */}
      <div className={cn(
        'relative rounded-2xl p-6 transition-all duration-300 transform md:-ml-4 z-10',
        'bg-white border-2 border-primary-500 shadow-lg shadow-primary-100',
        'dark:bg-white/10 dark:border-primary-500 dark:shadow-primary-500/20'
      )}>
        <div className="absolute -top-3 -right-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg">
             <Check className="h-5 w-5" />
          </div>
        </div>
        
        <div className="flex items-center gap-3 mb-3">
          <div className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full',
            'bg-primary-100 text-primary-600',
            'dark:bg-primary-500/20 dark:text-primary-400'
          )}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-primary-700 dark:text-primary-400">Questionify Way</span>
        </div>
        <p className="text-gray-900 dark:text-white font-bold text-lg mb-2">{item.questionify}</p>
        <p className="text-sm text-gray-600 dark:text-gray-400">{item.description}</p>
      </div>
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
      className={cn(
        'bg-gradient-to-br from-gray-50 to-primary-50',
        'dark:bg-gradient-to-br dark:from-black dark:to-gray-900',
        className
      )}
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
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-4xl font-heading">
            {title}
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            {description}
          </p>
        </MotionSection>

        {/* Comparison Cards */}
        <div className="grid gap-8 max-w-5xl mx-auto">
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
          className="mt-20"
        >
          <div className={cn(
            'relative overflow-hidden rounded-2xl p-8 text-center max-w-4xl mx-auto',
            'bg-gradient-to-br from-primary-500/5 via-accent-500/5 to-primary-500/5',
            'dark:from-primary-900/20 dark:via-accent-900/20 dark:to-primary-900/20',
            'border border-primary-200 dark:border-primary-500/30',
            'backdrop-blur-sm'
          )}>
            {/* Background pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:40px_40px]" />
            
            <div className="relative">
              <motion.div
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-600 via-accent-600 to-primary-600 shadow-lg shadow-primary-500/25"
              >
                <Sparkles className="h-7 w-7 text-white" />
              </motion.div>
              <blockquote className="text-xl font-medium text-gray-900 dark:text-white md:text-2xl leading-relaxed font-heading">
                "Generate unique, research-backed assessment questions that test deep understanding without plagiarism concerns — tailored to your exact needs through AI-guided conversation."
              </blockquote>
            </div>
          </div>
        </motion.div>
      </Container>
    </Section>
  );
}
