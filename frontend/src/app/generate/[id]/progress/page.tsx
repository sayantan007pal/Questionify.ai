'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Sparkles,
  CheckCircle2,
  Loader2,
  Clock,
  FileSearch,
  Brain,
  FileText,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchGeneration, pollProgress } from '@/store/slices/generationSlice';
import { checkAuth } from '@/store/slices/authSlice';
import Link from 'next/link';

const progressSteps = [
  { id: 'clarifying', label: 'Clarifying Requirements', icon: Brain, description: 'Understanding your needs' },
  { id: 'researching', label: 'Researching Content', icon: FileSearch, description: 'Analyzing source material' },
  { id: 'generating', label: 'Generating Questions', icon: Sparkles, description: 'Creating questions' },
  { id: 'completed', label: 'Complete', icon: CheckCircle2, description: 'Ready for review' },
];

export default function ProgressPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const dispatch = useAppDispatch();
  
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { currentGeneration } = useAppSelector((state) => state.generation);
  
  const [pollingInterval, setPollingInterval] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  useEffect(() => {
    if (id) {
      dispatch(fetchGeneration(id));
    }
  }, [dispatch, id]);

  // Poll for progress updates
  useEffect(() => {
    if (id && currentGeneration?.status !== 'completed' && currentGeneration?.status !== 'failed') {
      const interval = setInterval(() => {
        dispatch(pollProgress(id));
      }, 8000); // Poll every 8 seconds
      
      setPollingInterval(interval);
      
      return () => clearInterval(interval);
    } else if (pollingInterval) {
      clearInterval(pollingInterval);
    }
  }, [dispatch, id, currentGeneration?.status]);

  // Redirect to results when completed OR when at least 1 question is approved (early redirect)
  useEffect(() => {
    const stats = currentGeneration?.questionStats;
    const isGenerating = ['generating', 'researching'].includes(currentGeneration?.status || '');
    const isCoding = currentGeneration?.questionCategory === 'coding';
    const resultsPath = isCoding ? `/generate-coding/${id}/results` : `/generate/${id}/results`;
    
    // Early redirect: if at least 1 question is approved and we're past clarification
    if (stats && stats.approved >= 1 && isGenerating) {
      router.push(resultsPath);
      return;
    }
    
    // Standard redirect when completed
    if (currentGeneration?.status === 'completed') {
      const timer = setTimeout(() => {
        router.push(resultsPath);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [currentGeneration?.status, currentGeneration?.questionStats, currentGeneration?.questionCategory, id, router]);

  const getCurrentStepIndex = () => {
    if (!currentGeneration) return 0;
    const status = currentGeneration.status;
    const stepIndex = progressSteps.findIndex(s => s.id === status);
    return stepIndex >= 0 ? stepIndex : 0;
  };

  const currentStepIndex = getCurrentStepIndex();
  const progress = currentGeneration?.progress || 0;
  const status = currentGeneration?.status || 'pending';
  const questionStats = currentGeneration?.questionStats;

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary-500" />
              <span className="text-xl font-bold gradient-text">Questionify</span>
            </Link>
            {isAuthenticated && (
              <Link href="/dashboard" className="btn-ghost">Dashboard</Link>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto text-center"
        >
          {/* Status Icon */}
          <motion.div
            animate={{ rotate: status === 'completed' ? 0 : 360 }}
            transition={{ duration: 2, repeat: status === 'completed' ? 0 : Infinity, ease: 'linear' }}
            className="w-24 h-24 mx-auto mb-8"
          >
            {status === 'completed' ? (
              <div className="w-full h-full rounded-full bg-accent-500/20 flex items-center justify-center">
                <CheckCircle2 className="w-12 h-12 text-accent-500" />
              </div>
            ) : status === 'failed' ? (
              <div className="w-full h-full rounded-full bg-red-500/20 flex items-center justify-center">
                <AlertCircle className="w-12 h-12 text-red-500" />
              </div>
            ) : (
              <div className="w-full h-full rounded-full bg-primary-500/20 flex items-center justify-center">
                <Sparkles className="w-12 h-12 text-primary-500" />
              </div>
            )}
          </motion.div>

          {/* Title */}
          <h1 className="text-3xl font-bold mb-4">
            {status === 'completed' 
              ? 'Generation Complete!' 
              : status === 'failed' 
                ? 'Generation Failed' 
                : 'Generating Your Questions'}
          </h1>
          <p className="text-dark-500 dark:text-dark-400 mb-8">
            {status === 'completed' 
              ? 'Your questions are ready for review' 
              : status === 'failed'
                ? currentGeneration?.errorMessage || 'An error occurred during generation'
                : 'This may take a few minutes depending on the content length'}
          </p>

          {/* Progress Bar */}
          {status !== 'failed' && (
            <div className="mb-12">
              <div className="flex justify-between text-sm text-dark-500 mb-2">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-3 bg-dark-200 dark:bg-dark-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                  className="h-full bg-gradient-to-r from-primary-500 via-secondary-500 to-accent-500 rounded-full"
                />
              </div>
            </div>
          )}

          {/* Question Generation Stats */}
          {questionStats && questionStats.total > 0 && status !== 'failed' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-4 mb-6"
            >
              <h3 className="font-semibold mb-3 text-center">Question Progress</h3>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 rounded-xl bg-accent-500/10">
                  <div className="text-2xl font-bold text-accent-500">{questionStats.approved}</div>
                  <div className="text-xs text-dark-500">Ready</div>
                </div>
                <div className="p-3 rounded-xl bg-primary-500/10">
                  <div className="text-2xl font-bold text-primary-500">
                    {questionStats.generating + questionStats.reviewing}
                  </div>
                  <div className="text-xs text-dark-500">Processing</div>
                </div>
                <div className="p-3 rounded-xl bg-dark-200 dark:bg-dark-700">
                  <div className="text-2xl font-bold text-dark-500">{questionStats.pending}</div>
                  <div className="text-xs text-dark-500">Pending</div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Progress Steps */}
          <div className="card p-6 mb-8">
            <div className="space-y-4">
              {progressSteps.map((step, index) => {
                const Icon = step.icon;
                const isActive = index === currentStepIndex;
                const isComplete = index < currentStepIndex || status === 'completed';
                const isFailed = status === 'failed' && index === currentStepIndex;
                
                return (
                  <div
                    key={step.id}
                    className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                      isActive 
                        ? 'bg-primary-500/10 border-2 border-primary-500' 
                        : isComplete 
                          ? 'bg-accent-500/10' 
                          : isFailed
                            ? 'bg-red-500/10 border-2 border-red-500'
                            : 'bg-dark-100 dark:bg-dark-800'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isComplete 
                        ? 'bg-accent-500 text-white' 
                        : isActive 
                          ? 'bg-primary-500 text-white'
                          : isFailed
                            ? 'bg-red-500 text-white'
                            : 'bg-dark-300 dark:bg-dark-600 text-dark-500'
                    }`}>
                      {isComplete ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : isActive && !isFailed ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Icon className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1 text-left">
                      <div className={`font-medium ${
                        isActive || isComplete ? 'text-dark-900 dark:text-dark-100' : 'text-dark-500'
                      }`}>
                        {step.label}
                      </div>
                      <div className="text-sm text-dark-500">{step.description}</div>
                    </div>
                    {isActive && !isFailed && (
                      <div className="flex items-center gap-2 text-primary-500">
                        <Clock className="w-4 h-4" />
                        <span className="text-sm">In progress</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          {status === 'completed' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Link
                href={`/generate/${id}/results`}
                className="btn-primary btn-lg inline-flex items-center gap-2"
              >
                View Results
                <ArrowRight className="w-5 h-5" />
              </Link>
            </motion.div>
          )}

          {status === 'failed' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4 justify-center"
            >
              <Link href={`/generate/${id}/review`} className="btn-outline btn-lg">
                Edit Requirements
              </Link>
              <Link href="/generate" className="btn-primary btn-lg">
                Start New Generation
              </Link>
            </motion.div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
