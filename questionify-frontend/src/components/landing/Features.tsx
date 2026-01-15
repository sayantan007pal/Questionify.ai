'use client';

/**
 * Features Component
 * Premium features section with staggered animations
 */

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { MotionSection, MotionGrid, MotionGridItem, MotionCard } from '@/components/ui/motion';
import {
  Search,
  Shield,
  MessageSquare,
  FileDown,
  Brain,
  Target,
  Layers,
  Lightbulb,
  type LucideIcon,
} from 'lucide-react';

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  iconColor: 'blue' | 'violet' | 'cyan' | 'emerald' | 'amber';
}

interface FeaturesProps extends React.HTMLAttributes<HTMLElement> {
  badge?: string;
  title?: string;
  description?: string;
}

const iconColorClasses = {
  blue: {
    bg: 'bg-blue-100 dark:bg-blue-900/50',
    text: 'text-blue-600 dark:text-blue-400',
    glow: 'group-hover:shadow-blue-500/25',
  },
  violet: {
    bg: 'bg-violet-100 dark:bg-violet-900/50',
    text: 'text-violet-600 dark:text-violet-400',
    glow: 'group-hover:shadow-violet-500/25',
  },
  cyan: {
    bg: 'bg-cyan-100 dark:bg-cyan-900/50',
    text: 'text-cyan-600 dark:text-cyan-400',
    glow: 'group-hover:shadow-cyan-500/25',
  },
  emerald: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/50',
    text: 'text-emerald-600 dark:text-emerald-400',
    glow: 'group-hover:shadow-emerald-500/25',
  },
  amber: {
    bg: 'bg-amber-100 dark:bg-amber-900/50',
    text: 'text-amber-600 dark:text-amber-400',
    glow: 'group-hover:shadow-amber-500/25',
  },
};

const features: Feature[] = [
  {
    icon: Search,
    title: 'Research-First Approach',
    description: 'Our AI conducts intelligent web research to gather latest information, ensuring questions are grounded in current knowledge.',
    iconColor: 'blue',
  },
  {
    icon: Shield,
    title: 'Plagiarism Prevention',
    description: 'Questions are synthesized from multiple sources, not rephrased from existing content, eliminating plagiarism concerns.',
    iconColor: 'violet',
  },
  {
    icon: MessageSquare,
    title: 'Conversational Requirements',
    description: 'Define your needs through natural conversation, not rigid forms. Our AI understands context and refines questions accordingly.',
    iconColor: 'cyan',
  },
  {
    icon: FileDown,
    title: 'Production-Grade Exports',
    description: 'Export questions in multiple formats including PDF, Word, and LMS-compatible files ready for immediate use.',
    iconColor: 'emerald',
  },
  {
    icon: Brain,
    title: 'Agentic Architecture',
    description: 'Autonomous AI agents work together to research, synthesize, and validate questions for comprehensive coverage.',
    iconColor: 'amber',
  },
  {
    icon: Target,
    title: 'Concept Coverage',
    description: 'Intelligent analysis ensures comprehensive coverage of all specified topics and learning objectives.',
    iconColor: 'blue',
  },
  {
    icon: Layers,
    title: "Bloom's Taxonomy Aligned",
    description: 'Generate questions across cognitive levels from knowledge recall to analysis and evaluation.',
    iconColor: 'violet',
  },
  {
    icon: Lightbulb,
    title: 'Deep Understanding Focus',
    description: 'Questions designed to test genuine comprehension, not surface-level memorization or pattern matching.',
    iconColor: 'cyan',
  },
];

// ... imports ...

function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = feature.icon;

  return (
    <MotionCard
      className={cn(
        'group relative overflow-hidden rounded-2xl p-6',
        // Light Mode
        'bg-white border border-gray-200',
        'hover:border-primary-200 hover:shadow-xl',
        // Dark Mode
        'dark:bg-white/5 dark:border-white/10',
        'dark:hover:border-primary-500/50 dark:hover:shadow-xl dark:hover:shadow-primary-500/10',
        'transition-all duration-300'
      )}
    >
      {/* Content */}
      <div className="relative">
        <motion.div
          className={cn(
            'mb-4 flex h-12 w-12 items-center justify-center rounded-full transition-all duration-300',
            'bg-gradient-to-br from-primary-500 to-accent-500 text-white shadow-lg shadow-primary-500/20',
            'dark:from-primary-500 dark:to-accent-600',
            'group-hover:scale-110 group-hover:rotate-3'
          )}
        >
          <Icon className="h-6 w-6" />
        </motion.div>

        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          {feature.title}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
          {feature.description}
        </p>
      </div>
    </MotionCard>
  );
}

export function Features({
  className,
  badge = "Features",
  title = "What makes Questionify different",
  description = "Questionify combines research-driven AI with conversational design to generate truly unique assessment questions tailored to your specifications.",
  ...props
}: FeaturesProps) {
  return (
    <Section
      id="features"
      className={cn(
        'bg-gray-50 dark:bg-black',
        className
      )}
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

        {/* Feature Grid */}
        <MotionGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <MotionGridItem key={feature.title}>
              <FeatureCard feature={feature} />
            </MotionGridItem>
          ))}
        </MotionGrid>
      </Container>
    </Section>
  );
}
