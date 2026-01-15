/**
 * ValueProposition Component
 * Displays the blue ocean strategy and unique positioning
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Search,
  Shield,
  MessageSquare,
  FileCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface ValuePropositionProps extends React.HTMLAttributes<HTMLElement> {
  /** Section badge text */
  badge?: string;
  /** Section title */
  title?: string;
  /** Section description */
  description?: string;
}

const differentiators = [
  {
    icon: Search,
    traditional: 'Template-based generation',
    questionify: 'Research-first approach',
    description: 'Our AI researches topics before generating questions, ensuring accuracy and depth.',
  },
  {
    icon: Shield,
    traditional: 'Rephrasing existing content',
    questionify: 'Plagiarism prevention through synthesis',
    description: 'Questions are synthesized from multiple sources, creating truly original content.',
  },
  {
    icon: MessageSquare,
    traditional: 'Form-based inputs',
    questionify: 'Conversational requirements gathering',
    description: 'Natural conversation to understand your exact needs, not rigid form fields.',
  },
  {
    icon: FileCheck,
    traditional: 'Basic exports',
    questionify: 'Production-grade outputs',
    description: 'Export in multiple formats ready for immediate deployment in any system.',
  },
];

export function ValueProposition({
  className,
  badge = "Blue Ocean Strategy",
  title = "A fundamentally different approach",
  description = "Questionify occupies a unique position by combining research-driven AI with conversational design, creating assessment questions that others simply cannot.",
  ...props
}: ValuePropositionProps) {
  return (
    <Section
      id="value-proposition"
      className={cn('bg-slate-900/50', className)}
      {...props}
    >
      <Container>
        {/* Section Header */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="outline" className="mb-4 border-cyan/30 bg-cyan/10 text-cyan">
            {badge}
          </Badge>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-slate-400">
            {description}
          </p>
        </div>

        {/* Comparison Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          {differentiators.map((item, index) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.questionify}
                className="relative overflow-hidden border-slate-800 bg-slate-900/80 p-6 backdrop-blur-sm transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10 animate-fade-in-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 via-violet/20 to-cyan/20">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="text-sm text-slate-500 line-through">{item.traditional}</span>
                      <ArrowRight className="h-4 w-4 text-primary" />
                      <span className="font-semibold text-white">{item.questionify}</span>
                    </div>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Value Proposition Statement */}
        <div className="mt-16">
          <Card className="relative overflow-hidden border-primary/30 bg-gradient-to-br from-primary/10 via-violet/10 to-cyan/10 p-8 text-center backdrop-blur-sm">
            <div className="absolute inset-0 grid-pattern opacity-20" />
            <div className="relative">
              <Sparkles className="mx-auto mb-4 h-10 w-10 text-primary" />
              <blockquote className="text-xl font-medium text-white md:text-2xl">
                "Generate unique, research-backed assessment questions that test deep understanding without plagiarism concerns — tailored to your exact needs through AI-guided conversation."
              </blockquote>
            </div>
          </Card>
        </div>
      </Container>
    </Section>
  );
}
