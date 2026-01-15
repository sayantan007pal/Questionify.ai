/**
 * Features Component
 * Features section highlighting Questionify's unique capabilities
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { FeatureCard } from './FeatureCard';
import {
  Search,
  Shield,
  MessageSquare,
  FileDown,
  Brain,
  Target,
  Layers,
  Lightbulb,
} from 'lucide-react';

interface FeaturesProps extends React.HTMLAttributes<HTMLElement> {
  /** Section badge text */
  badge?: string;
  /** Section title */
  title?: string;
  /** Section description */
  description?: string;
}

const features = [
  {
    icon: Search,
    title: 'Research-First Approach',
    description: 'Our AI conducts intelligent web research to gather latest information, ensuring questions are grounded in current knowledge.',
    iconColor: 'primary' as const,
  },
  {
    icon: Shield,
    title: 'Plagiarism Prevention',
    description: 'Questions are synthesized from multiple sources, not rephrased from existing content, eliminating plagiarism concerns.',
    iconColor: 'violet' as const,
  },
  {
    icon: MessageSquare,
    title: 'Conversational Requirements',
    description: 'Define your needs through natural conversation, not rigid forms. Our AI understands context and refines questions accordingly.',
    iconColor: 'cyan' as const,
  },
  {
    icon: FileDown,
    title: 'Production-Grade Exports',
    description: 'Export questions in multiple formats including PDF, Word, and LMS-compatible files ready for immediate use.',
    iconColor: 'success' as const,
  },
  {
    icon: Brain,
    title: 'Agentic Architecture',
    description: 'Autonomous AI agents work together to research, synthesize, and validate questions for comprehensive coverage.',
    iconColor: 'warning' as const,
  },
  {
    icon: Target,
    title: 'Concept Coverage',
    description: 'Intelligent analysis ensures comprehensive coverage of all specified topics and learning objectives.',
    iconColor: 'primary' as const,
  },
  {
    icon: Layers,
    title: 'Bloom\'s Taxonomy Aligned',
    description: 'Generate questions across cognitive levels from knowledge recall to analysis and evaluation.',
    iconColor: 'violet' as const,
  },
  {
    icon: Lightbulb,
    title: 'Deep Understanding Focus',
    description: 'Questions designed to test genuine comprehension, not surface-level memorization or pattern matching.',
    iconColor: 'cyan' as const,
  },
];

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
      className={cn('bg-slate-900/50', className)}
      {...props}
    >
      <Container>
        {/* Section Header */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="outline" className="mb-4 border-primary/30 bg-primary/10 text-primary">
            {badge}
          </Badge>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-slate-400">
            {description}
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <FeatureCard
              key={feature.title}
              {...feature}
              className="animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            />
          ))}
        </div>
      </Container>
    </Section>
  );
}
