'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Code2,
  Sparkles,
  CheckCircle2,
  Clock,
  Loader2,
  FileSearch,
  Lightbulb,
  Scale,
  Play,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCodingGenerationStatus, updateCodingProgress } from '@/store/slices/codingGenerationSlice';
import Link from 'next/link';

const stageIcons = {
  jd_analyzing: FileSearch,
  researching: Lightbulb,
  generating: Code2,
  reviewing: Scale,
  executing: Play,
  completed: CheckCircle2,
};

export default function CodingGenerationProgressPage() {
  const router = useRouter();
  const params = useParams();
  const generationId = params.id as string;
  const dispatch = useAppDispatch();
  
  const { currentGeneration, isLoading } = useAppSelector((state) => state.codingGeneration);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!generationId) return;

    // Initial fetch
    dispatch(fetchCodingGenerationStatus(generationId));

    // Clear any existing interval first
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    // Start polling
    pollingIntervalRef.current = setInterval(() => {
      dispatch(fetchCodingGenerationStatus(generationId));
    }, 8000); // Poll every 8 seconds

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [generationId, dispatch]);

  const isComplete = currentGeneration?.status === 'completed';
  const isFailed = currentGeneration?.status === 'failed';

  // Stop polling once the run has failed: nothing will change any more
  useEffect(() => {
    if (isFailed && pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, [isFailed]);

  // Redirect when completed OR when first question is generated (early nav)
  useEffect(() => {
    if (isFailed) return;
    const hasGeneratedQuestions = currentGeneration?.hasGeneratedQuestions;
    const hasAnyQuestions = (currentGeneration?.questionStats?.total || 0) > 0;
    
    // Early navigation: go to results when first question is generated
    if (isComplete || hasGeneratedQuestions || hasAnyQuestions) {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      setTimeout(() => {
        router.push(`/generate-coding/${generationId}/results`);
      }, isComplete ? 1500 : 500);  // Shorter delay for early nav
    }
  }, [currentGeneration, isComplete, isFailed, generationId, router]);

  const getStageStatus = (stageName: string): 'pending' | 'in_progress' | 'completed' => {
    if (!currentGeneration?.tracking?.stages) return 'pending';
    
    const stage = currentGeneration.tracking.stages[stageName as keyof typeof currentGeneration.tracking.stages];
    if (!stage) return 'pending';
    
    const status = stage.status;
    if (status === 'completed') return 'completed';
    if (status === 'in_progress') return 'in_progress';
    return 'pending';
  };

  const stages = [
    { key: 'clarification', label: 'JD Analysis', icon: FileSearch },
    { key: 'research', label: 'Research', icon: Lightbulb },
    { key: 'generation', label: 'Generation', icon: Code2 },
    { key: 'review', label: 'Review', icon: Scale },
  ];

  const questionStats = currentGeneration?.questionStats || {
    total: 0,
    approved: 0,
    reviewing: 0,
    executing: 0,
    rejected: 0,
    regenerating: 0,
    generating: 0,
    pending: 0,
  };

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800">
        <div className="container mx-auto px-6 py-4">
          <Link href="/" className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary-500" />
            <span className="text-xl font-bold gradient-text">Questionify</span>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Code2 className="w-10 h-10 text-primary-500" />
              <h1 className="text-3xl font-bold">Generating Coding Questions</h1>
            </div>
            <p className="text-dark-500 dark:text-dark-400">
              AI is analyzing requirements and creating algorithmic problems
            </p>
          </div>

          {/* Progress Bar */}
          <div className="card p-6 mb-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium">Overall Progress</span>
              <span className="text-sm font-bold text-primary-500">
                {currentGeneration?.progress || 0}%
              </span>
            </div>
            <div className="w-full bg-dark-200 dark:bg-dark-700 rounded-full h-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${currentGeneration?.progress || 0}%` }}
                transition={{ duration: 0.5 }}
                className="bg-gradient-to-r from-primary-500 to-secondary-500 h-3 rounded-full"
              />
            </div>
          </div>

          {/* Pipeline Stages */}
          <div className="card p-6 mb-6">
            <h3 className="text-lg font-semibold mb-6">Pipeline Stages</h3>
            <div className="space-y-4">
              {stages.map((stage, index) => {
                const status = getStageStatus(stage.key);
                const StageIcon = stage.icon;
                
                return (
                  <div key={stage.key} className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        status === 'completed'
                          ? 'bg-green-500'
                          : status === 'in_progress'
                          ? 'bg-primary-500'
                          : 'bg-dark-200 dark:bg-dark-700'
                      }`}
                    >
                      {status === 'completed' ? (
                        <CheckCircle2 className="w-6 h-6 text-white" />
                      ) : status === 'in_progress' ? (
                        <StageIcon className="w-6 h-6 text-white animate-pulse" />
                      ) : (
                        <Clock className="w-6 h-6 text-dark-400" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{stage.label}</h4>
                        <span
                          className={`text-xs px-2 py-1 rounded-full capitalize ${
                            status === 'completed'
                              ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                              : status === 'in_progress'
                              ? 'bg-primary-500/10 text-primary-600 dark:text-primary-400'
                              : 'bg-dark-200 dark:bg-dark-700 text-dark-500'
                          }`}
                        >
                          {status === 'in_progress' ? 'in progress' : status}
                        </span>
                      </div>
                      
                      {/* Show stage-specific stats */}
                      {stage.key === 'generation' && currentGeneration?.tracking?.stages?.generation && (
                        <p className="text-sm text-dark-500 mt-1">
                          {currentGeneration.tracking.stages.generation.generated || 0} /{' '}
                          {currentGeneration.tracking.stages.generation.totalExpected || questionStats.total}{' '}
                          questions generated
                        </p>
                      )}
                      {stage.key === 'review' && currentGeneration?.tracking?.stages?.review && (
                        <p className="text-sm text-dark-500 mt-1">
                          {currentGeneration.tracking.stages.review.approved || 0} approved,{' '}
                          {currentGeneration.tracking.stages.review.rejected || 0} rejected
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Question Statistics */}
          <div className="card p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Question Statistics</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-dark-50 dark:bg-dark-800">
                <div className="text-2xl font-bold text-primary-500">{questionStats.total}</div>
                <div className="text-sm text-dark-500">Total</div>
              </div>
              <div className="p-4 rounded-lg bg-green-500/10">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {questionStats.approved}
                </div>
                <div className="text-sm text-dark-500">Approved</div>
              </div>
              <div className="p-4 rounded-lg bg-yellow-500/10">
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  {questionStats.reviewing}
                </div>
                <div className="text-sm text-dark-500">Reviewing</div>
              </div>
              <div className="p-4 rounded-lg bg-blue-500/10">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {questionStats.generating}
                </div>
                <div className="text-sm text-dark-500">Generating</div>
              </div>
            </div>
          </div>

          {/* Failure Message */}
          {isFailed && (
            <div className="card p-6 text-center bg-red-500/10">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">Generation Failed</h3>
              <p className="text-dark-500 dark:text-dark-400 mb-4">
                {currentGeneration?.errorMessage || 'An error occurred during generation'}
              </p>
              <Link href="/generate-coding">
                <button className="btn-primary">Try Again</button>
              </Link>
            </div>
          )}

          {/* Loading Indicator */}
          {!isComplete && !isFailed && (
            <div className="flex items-center justify-center gap-3 text-dark-500">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Processing... This may take a few minutes</span>
            </div>
          )}

          {/* Completion Message */}
          {isComplete && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="card p-6 text-center bg-gradient-to-r from-primary-500/10 to-secondary-500/10"
            >
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">Generation Complete!</h3>
              <p className="text-dark-500 dark:text-dark-400 mb-4">
                {questionStats.approved} coding questions have been generated and approved.
              </p>
              <Link href={`/generate-coding/${generationId}/results`}>
                <button className="btn-primary">
                  View Questions
                  <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
            </motion.div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
