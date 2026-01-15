/**
 * Features Component
 * Features section with multiple feature cards
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { FeatureCard } from './FeatureCard';
import {
  ClipboardCheck,
  Zap,
  Clock,
  BarChart3,
  Users,
  Lock,
  Brain,
  Target,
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
    icon: ClipboardCheck,
    title: 'Rubric-Based Evaluation',
    description: 'Define custom rubrics with specific criteria to ensure objective and consistent candidate assessment across all interviews.',
    iconColor: 'primary' as const,
  },
  {
    icon: Brain,
    title: 'AI-Powered Analysis',
    description: 'Leverage advanced AI to analyze responses, identify patterns, and provide detailed insights about candidate performance.',
    iconColor: 'violet' as const,
  },
  {
    icon: Clock,
    title: 'Save 80% Time',
    description: 'Reduce evaluation time from hours to minutes with automated scoring and instant feedback generation.',
    iconColor: 'cyan' as const,
  },
  {
    icon: BarChart3,
    title: 'Detailed Analytics',
    description: 'Get comprehensive analytics dashboards to track hiring metrics, identify trends, and optimize your interview process.',
    iconColor: 'success' as const,
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Collaborate seamlessly with your hiring team. Share evaluations, comments, and make informed decisions together.',
    iconColor: 'warning' as const,
  },
  {
    icon: Target,
    title: 'Bias Reduction',
    description: 'Minimize unconscious bias with standardized evaluation criteria and AI-assisted objective scoring.',
    iconColor: 'primary' as const,
  },
  {
    icon: Zap,
    title: 'Real-time Processing',
    description: 'Get instant evaluation results as interviews happen. No more waiting for manual assessments.',
    iconColor: 'violet' as const,
  },
  {
    icon: Lock,
    title: 'Enterprise Security',
    description: 'Bank-grade encryption and compliance with SOC 2, GDPR, and other security standards to protect your data.',
    iconColor: 'cyan' as const,
  },
];

export function Features({
  className,
  badge = "Features",
  title = "Everything you need for better hiring",
  description = "Questionify combines AI-powered evaluation with customizable rubrics to transform how you assess candidates. Here's what makes us different.",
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
