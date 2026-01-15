'use client';

/**
 * Trust Indicators Component
 * 4 key cards showing trust signals
 */

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Container } from '@/components/layout/Container';
import { MotionGrid, MotionGridItem } from '@/components/ui/motion';
import { Shield, CheckCircle, MessageSquare, Download } from 'lucide-react';

interface TrustDetail {
  icon: React.ElementType;
  title: string;
  description: string;
}

const trustDetails: TrustDetail[] = [
  {
    icon: Shield,
    title: 'Zero Plagiarism',
    description: '100% original questions synthesized from verified research sources.',
  },
  {
    icon: CheckCircle,
    title: 'Research-Backed',
    description: 'Content grounded in peer-reviewed academic papers and textbooks.',
  },
  {
    icon: MessageSquare,
    title: 'AI Consultation',
    description: 'Iterative refinement through natural conversation.',
  },
  {
    icon: Download,
    title: 'Production Ready',
    description: 'Export to LMS-compatible formats (Canvas, Blackboard, Moodle).',
  },
];

export function TrustIndicators() {
  return (
    <section className="py-12 bg-transparent">
      <Container size="wide">
        <MotionGrid className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {trustDetails.map((item, index) => (
            <MotionGridItem key={item.title}>
              <motion.div
                className={cn(
                  'group p-6 rounded-2xl border transition-all duration-300',
                  // Light Mode
                  'bg-white border-gray-200 hover:border-primary-300 hover:shadow-lg hover:shadow-primary-100',
                  // Dark Mode
                  'dark:bg-white/5 dark:border-white/10 dark:hover:border-primary-500/50 dark:hover:shadow-primary-500/10'
                )}
                whileHover={{ y: -5 }}
              >
                <div className={cn(
                  'mb-4 inline-flex items-center justify-center rounded-lg p-3',
                  // Light Mode
                  'bg-primary-100 text-primary-600',
                  // Dark Mode
                  'dark:bg-primary-500/20 dark:text-primary-400'
                )}>
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            </MotionGridItem>
          ))}
        </MotionGrid>
      </Container>
    </section>
  );
}
