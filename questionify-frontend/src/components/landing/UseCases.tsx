/**
 * UseCases Component
 * Displays use cases for Questionify platform
 */

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  GraduationCap,
  Building2,
  Users,
  BookOpen,
  Briefcase,
  Award,
} from 'lucide-react';

interface UseCase {
  icon: React.ElementType;
  title: string;
  description: string;
  benefits: string[];
}

interface UseCasesProps extends React.HTMLAttributes<HTMLElement> {
  /** Section badge text */
  badge?: string;
  /** Section title */
  title?: string;
  /** Section description */
  description?: string;
  /** Use cases to display */
  useCases?: UseCase[];
}

const defaultUseCases: UseCase[] = [
  {
    icon: GraduationCap,
    title: 'Education & Academia',
    description: 'Create exams, quizzes, and assessments that genuinely test student understanding.',
    benefits: ['Original exam questions', 'Bloom\'s taxonomy alignment', 'Concept-comprehensive coverage'],
  },
  {
    icon: Building2,
    title: 'Corporate Training',
    description: 'Develop assessment materials for employee training and certification programs.',
    benefits: ['Role-specific assessments', 'Compliance testing', 'Skills verification'],
  },
  {
    icon: Briefcase,
    title: 'Hiring & Recruitment',
    description: 'Generate unique technical assessments that candidates cannot find online.',
    benefits: ['Plagiarism-proof tests', 'Role-tailored questions', 'Fair evaluation'],
  },
  {
    icon: Award,
    title: 'Certification Bodies',
    description: 'Create secure, original certification exams that maintain integrity.',
    benefits: ['Exam security', 'Difficulty calibration', 'Industry relevance'],
  },
  {
    icon: BookOpen,
    title: 'Course Creators',
    description: 'Build comprehensive question banks for online courses and learning platforms.',
    benefits: ['Scalable content', 'Varied question types', 'Learning objective mapping'],
  },
  {
    icon: Users,
    title: 'Training Providers',
    description: 'Develop assessments that validate learning outcomes across diverse programs.',
    benefits: ['Customized evaluations', 'Progress tracking', 'Competency verification'],
  },
];

function UseCaseCard({ useCase }: { useCase: UseCase }) {
  const Icon = useCase.icon;

  return (
    <Card className="relative overflow-hidden border-slate-800 bg-slate-900/80 p-6 backdrop-blur-sm transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10 group">
      {/* Icon */}
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 via-violet/20 to-cyan/20 transition-transform duration-300 group-hover:scale-110">
        <Icon className="h-6 w-6 text-primary" />
      </div>

      {/* Content */}
      <h3 className="mb-2 text-lg font-semibold text-white">{useCase.title}</h3>
      <p className="mb-4 text-sm text-slate-400 leading-relaxed">
        {useCase.description}
      </p>

      {/* Benefits */}
      <ul className="space-y-1">
        {useCase.benefits.map((benefit) => (
          <li key={benefit} className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-1 w-1 rounded-full bg-primary" />
            {benefit}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function UseCases({
  className,
  badge = "Use Cases",
  title = "Built for assessment creators everywhere",
  description = "From educators to enterprises, Questionify empowers anyone who needs to create meaningful, original assessments.",
  useCases = defaultUseCases,
  ...props
}: UseCasesProps) {
  return (
    <Section
      id="use-cases"
      className={cn('bg-slate-950', className)}
      {...props}
    >
      <Container>
        {/* Section Header */}
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <Badge variant="outline" className="mb-4 border-success/30 bg-success/10 text-success">
            {badge}
          </Badge>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {title}
          </h2>
          <p className="text-lg text-slate-400">
            {description}
          </p>
        </div>

        {/* Use Cases Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((useCase, index) => (
            <div
              key={useCase.title}
              className="animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <UseCaseCard useCase={useCase} />
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}
