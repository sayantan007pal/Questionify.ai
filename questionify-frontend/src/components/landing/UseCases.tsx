'use client';

/**
 * UseCases Component
 * Premium use cases grid with hover effects
 */

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/badge';
import { MotionSection, MotionGrid, MotionGridItem, MotionCard } from '@/components/ui/motion';
import {
  GraduationCap,
  Building2,
  Users,
  BookOpen,
  Briefcase,
  Award,
  Check,
  type LucideIcon,
} from 'lucide-react';

interface UseCase {
  icon: LucideIcon;
  title: string;
  description: string;
  benefits: string[];
  color: 'blue' | 'violet' | 'cyan' | 'emerald' | 'amber' | 'rose';
}

interface UseCasesProps extends React.HTMLAttributes<HTMLElement> {
  badge?: string;
  title?: string;
  description?: string;
  useCases?: UseCase[];
}

const colorClasses = {
  blue: {
    bg: 'bg-blue-100 dark:bg-blue-900/50',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'group-hover:border-blue-500/50',
    glow: 'group-hover:shadow-blue-500/10',
  },
  violet: {
    bg: 'bg-violet-100 dark:bg-violet-900/50',
    text: 'text-violet-600 dark:text-violet-400',
    border: 'group-hover:border-violet-500/50',
    glow: 'group-hover:shadow-violet-500/10',
  },
  cyan: {
    bg: 'bg-cyan-100 dark:bg-cyan-900/50',
    text: 'text-cyan-600 dark:text-cyan-400',
    border: 'group-hover:border-cyan-500/50',
    glow: 'group-hover:shadow-cyan-500/10',
  },
  emerald: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/50',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'group-hover:border-emerald-500/50',
    glow: 'group-hover:shadow-emerald-500/10',
  },
  amber: {
    bg: 'bg-amber-100 dark:bg-amber-900/50',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'group-hover:border-amber-500/50',
    glow: 'group-hover:shadow-amber-500/10',
  },
  rose: {
    bg: 'bg-rose-100 dark:bg-rose-900/50',
    text: 'text-rose-600 dark:text-rose-400',
    border: 'group-hover:border-rose-500/50',
    glow: 'group-hover:shadow-rose-500/10',
  },
};

const defaultUseCases: UseCase[] = [
  {
    icon: GraduationCap,
    title: 'Education & Academia',
    description: 'Create exams, quizzes, and assessments that genuinely test student understanding.',
    benefits: ['Original exam questions', "Bloom's taxonomy alignment", 'Concept-comprehensive coverage'],
    color: 'blue',
  },
  {
    icon: Building2,
    title: 'Corporate Training',
    description: 'Develop assessment materials for employee training and certification programs.',
    benefits: ['Role-specific assessments', 'Compliance testing', 'Skills verification'],
    color: 'violet',
  },
  {
    icon: Briefcase,
    title: 'Hiring & Recruitment',
    description: 'Generate unique technical assessments that candidates cannot find online.',
    benefits: ['Plagiarism-proof tests', 'Role-tailored questions', 'Fair evaluation'],
    color: 'cyan',
  },
  {
    icon: Award,
    title: 'Certification Bodies',
    description: 'Create secure, original certification exams that maintain integrity.',
    benefits: ['Exam security', 'Difficulty calibration', 'Industry relevance'],
    color: 'emerald',
  },
  {
    icon: BookOpen,
    title: 'Course Creators',
    description: 'Build comprehensive question banks for online courses and learning platforms.',
    benefits: ['Scalable content', 'Varied question types', 'Learning objective mapping'],
    color: 'amber',
  },
  {
    icon: Users,
    title: 'Training Providers',
    description: 'Develop assessments that validate learning outcomes across diverse programs.',
    benefits: ['Customized evaluations', 'Progress tracking', 'Competency verification'],
    color: 'rose',
  },
];

// ... imports ...

function UseCaseCard({ useCase }: { useCase: UseCase }) {
  const Icon = useCase.icon;

  return (
    <MotionCard
      className={cn(
        'group relative overflow-hidden rounded-2xl p-6 transition-all duration-300',
        // Light Mode
        'bg-white border border-gray-200',
        'hover:border-primary-300 hover:shadow-lg hover:shadow-primary-50',
        // Dark Mode
        'dark:bg-white/5 dark:border-white/10',
        'dark:hover:border-primary-500/50 dark:hover:shadow-lg dark:hover:shadow-primary-500/10'
      )}
    >
      <div className="relative">
        {/* Icon */}
        <div
          className={cn(
            'mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300',
            'bg-primary-50 text-primary-600',
            'dark:bg-primary-500/10 dark:text-primary-400',
            'group-hover:scale-110 group-hover:bg-primary-100 dark:group-hover:bg-primary-500/20'
          )}
        >
          <Icon className="h-6 w-6" />
        </div>

        {/* Content */}
        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
          {useCase.title}
        </h3>
        <p className="mb-6 text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
          {useCase.description}
        </p>

        {/* Benefits */}
        <ul className="space-y-3">
          {useCase.benefits.map((benefit) => (
            <li key={benefit} className="flex items-start gap-2.5 text-sm text-gray-600 dark:text-gray-400">
              <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-500/20">
                <Check className="h-2.5 w-2.5 text-primary-600 dark:text-primary-400" />
              </div>
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </div>
    </MotionCard>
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
      className={cn('bg-transparent', className)}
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

        {/* Use Cases Grid */}
        <MotionGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((useCase) => (
            <MotionGridItem key={useCase.title}>
              <UseCaseCard useCase={useCase} />
            </MotionGridItem>
          ))}
        </MotionGrid>
      </Container>
    </Section>
  );
}
