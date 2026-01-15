/**
 * HowItWorks Component
 * Step-by-step process visualization
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  MessageSquare,
  BarChart3,
  CheckCircle,
} from 'lucide-react';

interface Step {
  number: string;
  icon: React.ElementType;
  title: string;
  description: string;
}

interface HowItWorksProps extends React.HTMLAttributes<HTMLElement> {
  /** Section badge text */
  badge?: string;
  /** Section title */
  title?: string;
  /** Section description */
  description?: string;
  /** Steps to display */
  steps?: Step[];
}

const defaultSteps: Step[] = [
  {
    number: '01',
    icon: FileText,
    title: 'Create Your Rubric',
    description: 'Define evaluation criteria, scoring guidelines, and competencies you want to assess for the role.',
  },
  {
    number: '02',
    icon: MessageSquare,
    title: 'Conduct Interviews',
    description: 'Use our AI-powered platform to conduct live or async interviews with seamless recording.',
  },
  {
    number: '03',
    icon: BarChart3,
    title: 'AI Evaluation',
    description: 'Our AI analyzes responses against your rubric, providing detailed scores and insights.',
  },
  {
    number: '04',
    icon: CheckCircle,
    title: 'Make Decisions',
    description: 'Review comprehensive reports, compare candidates, and make confident hiring decisions.',
  },
];

export function HowItWorks({
  className,
  badge = "How It Works",
  title = "Simple yet powerful workflow",
  description = "Get started in minutes with our intuitive four-step process designed for modern hiring teams.",
  steps = defaultSteps,
  ...props
}: HowItWorksProps) {
  return (
    <Section
      id="how-it-works"
      className={cn('bg-slate-950', className)}
      {...props}
    >
      <Container>
        {/* Section Header */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="outline" className="mb-4 border-violet/30 bg-violet/10 text-violet">
            {badge}
          </Badge>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-slate-400">
            {description}
          </p>
        </div>

        {/* Steps */}
        <div className="relative">
          {/* Connection Line */}
          <div className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-primary/20 via-violet/20 to-cyan/20 lg:block" />

          <div className="space-y-12 lg:space-y-0">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className={cn(
                  'relative lg:grid lg:grid-cols-2 lg:gap-12 lg:py-12',
                  index % 2 === 1 && 'lg:flex-row-reverse'
                )}
              >
                {/* Content */}
                <div
                  className={cn(
                    'flex flex-col items-center text-center lg:items-start lg:text-left',
                    index % 2 === 1 && 'lg:col-start-2'
                  )}
                >
                  {/* Step Number Badge */}
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary via-violet to-cyan text-lg font-bold text-white shadow-lg shadow-primary/25 lg:hidden">
                    {step.number}
                  </div>
                  
                  <step.icon className="mb-4 h-10 w-10 text-primary lg:hidden" />
                  
                  <h3 className="mb-2 text-xl font-semibold text-white">{step.title}</h3>
                  <p className="max-w-md text-slate-400">{step.description}</p>
                </div>

                {/* Icon Card - Desktop */}
                <div
                  className={cn(
                    'hidden lg:flex lg:justify-center',
                    index % 2 === 0 ? 'lg:col-start-2' : 'lg:col-start-1 lg:row-start-1'
                  )}
                >
                  <div className="relative">
                    {/* Center dot on line */}
                    <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-slate-950 bg-primary" />
                    
                    {/* Card */}
                    <div className="relative ml-12 flex items-center gap-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-sm">
                      <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 via-violet/10 to-cyan/10">
                        <step.icon className="h-8 w-8 text-primary" />
                      </div>
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-violet to-cyan text-lg font-bold text-white">
                        {step.number}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
