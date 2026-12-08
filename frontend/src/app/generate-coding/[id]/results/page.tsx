'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Code2,
  Sparkles,
  Download,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCodingQuestions, fetchCodingQuestionsIncremental } from '@/store/slices/codingQuestionsSlice';
import { fetchCodingGenerationStatus } from '@/store/slices/codingGenerationSlice';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { codingQuestionsAPI } from '@/lib/api';
import { CodingQuestion } from '@/types';
import { Pagination } from '@/components/ui';

const difficultyColors = {
  Easy: 'bg-green-500/10 text-green-600 dark:text-green-400',
  Medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
  Hard: 'bg-red-500/10 text-red-600 dark:text-red-400',
};

const statusIcons = {
  approved: CheckCircle2,
  rejected: XCircle,
  reviewing: Clock,
  generating: Loader2,
};

export default function CodingResultsPage() {
  const router = useRouter();
  const params = useParams();
  const generationId = params.id as string;
  const dispatch = useAppDispatch();
  
  const { questions, isLoading } = useAppSelector((state) => state.codingQuestions);
  const { currentGeneration } = useAppSelector((state) => state.codingGeneration);
  const [isExporting, setIsExporting] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Initial fetch
  useEffect(() => {
    if (!generationId) return;
    
    dispatch(fetchCodingGenerationStatus(generationId));
    dispatch(fetchCodingQuestions(generationId));
  }, [generationId, dispatch]);

  // Background polling while generation is not complete
  // Uses incremental fetch to merge new questions without disrupting existing ones
  useEffect(() => {
    if (!generationId) return;
    
    // A finished or failed run will not change any more
    const isComplete = currentGeneration?.status === 'completed' || currentGeneration?.status === 'failed';
    
    // Clear any existing interval first to prevent duplicates
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    
    if (!isComplete) {
      // Start polling for new questions
      pollingIntervalRef.current = setInterval(() => {
        dispatch(fetchCodingGenerationStatus(generationId));
        // Use incremental fetch to preserve existing questions and only update changed ones
        dispatch(fetchCodingQuestionsIncremental(generationId));
      }, 8000);  // Poll every 8 seconds for responsive updates
    }
    
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [generationId, currentGeneration?.status, currentGeneration?.progress, dispatch]);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      const response = await codingQuestionsAPI.exportQuestions(generationId, 'approved');
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `coding-questions-${generationId}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Questions exported successfully!');
    } catch (error) {
      toast.error('Failed to export questions');
    } finally {
      setIsExporting(false);
    }
  };

  // Ensure questions is always an array before filtering
  const questionsArray = Array.isArray(questions) ? questions : [];
  // Show ALL questions sorted by order (not just approved), excluding rejected
  const sortedQuestions = [...questionsArray]
    .filter((q: CodingQuestion) => q.status !== 'rejected')
    .sort((a, b) => a.order - b.order);
  
  // Pagination calculations
  const totalPages = Math.ceil(sortedQuestions.length / itemsPerPage);
  const paginatedQuestions = sortedQuestions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  
  // Reset to page 1 when questions change significantly
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);
  const approvedQuestions = questionsArray.filter((q: CodingQuestion) => q.status === 'approved');
  const pendingCount = questionsArray.filter((q: CodingQuestion) => 
    ['generating', 'reviewing', 'executing', 'regenerating'].includes(q.status)
  ).length;

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/generations" className="btn-ghost p-2">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-primary-500" />
                <span className="text-xl font-bold gradient-text">Questionify</span>
              </div>
            </div>
            <button
              onClick={handleExport}
              disabled={isExporting || approvedQuestions.length === 0}
              className="btn-primary disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Export JSON
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-6xl mx-auto"
        >
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Code2 className="w-10 h-10 text-primary-500" />
              <div>
                <h1 className="text-3xl font-bold">Coding Questions</h1>
                <p className="text-dark-500 dark:text-dark-400">
                  {currentGeneration?.jdRequirements?.targetRole || 'Generated Questions'}
                </p>
              </div>
            </div>

            {/* Stats */}
            {currentGeneration?.questionStats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="card p-4">
                  <div className="text-2xl font-bold text-primary-500">
                    {currentGeneration.questionStats.total}
                  </div>
                  <div className="text-sm text-dark-500">Total Questions</div>
                </div>
                <div className="card p-4">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {currentGeneration.questionStats.approved}
                  </div>
                  <div className="text-sm text-dark-500">Approved</div>
                </div>
                <div className="card p-4">
                  <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                    {currentGeneration.questionStats.reviewing}
                  </div>
                  <div className="text-sm text-dark-500">Reviewing</div>
                </div>
                <div className="card p-4">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {currentGeneration.questionStats.generating}
                  </div>
                  <div className="text-sm text-dark-500">Generating</div>
                </div>
              </div>
            )}
          </div>

          {/* Questions List */}
          {isLoading ? (
            <div className="card p-12 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
            </div>
          ) : sortedQuestions.length === 0 ? (
            <div className="card p-12 text-center">
              <Code2 className="w-12 h-12 text-dark-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No approved questions yet</h3>
              <p className="text-dark-500 dark:text-dark-400 mb-4">
                {currentGeneration?.status === 'failed'
                  ? `Generation stopped: ${currentGeneration.errorMessage || 'an error occurred'}`
                  : 'Questions are still being generated and reviewed.'}
              </p>
              <Link href={`/generate-coding/${generationId}/progress`}>
                <button className="btn-primary">
                  View Progress
                </button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedQuestions.map((question: CodingQuestion, index: number) => {
                const StatusIcon = statusIcons[question.status as keyof typeof statusIcons] || Clock;
                const isApproved = question.status === 'approved';
                const isPending = ['generating', 'reviewing', 'executing', 'regenerating'].includes(question.status);
                // Calculate the actual question number based on pagination
                const questionNumber = (currentPage - 1) * itemsPerPage + index + 1;
                
                return (
                  <motion.div
                    key={question.questionId || question.id || index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * Math.min(index, 5) }}
                  >
                    {isApproved ? (
                      <Link href={`/generate-coding/${generationId}/question/${question.questionId}`}>
                        <div className="card-hover p-6 flex items-start justify-between group">
                          <div className="flex items-start gap-4 flex-1 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-green-500/10 text-green-600 dark:text-green-400 flex items-center justify-center font-bold flex-shrink-0">
                              <CheckCircle2 className="w-5 h-5" />
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start gap-3 mb-2">
                                <h3 className="font-semibold text-lg flex-1 group-hover:text-primary-500 transition-colors">
                                  {question.title}
                                </h3>
                                <span
                                  className={`text-xs px-2 py-1 rounded-full font-medium ${
                                    difficultyColors[question.difficulty]
                                  }`}
                                >
                                  {question.difficulty}
                                </span>
                              </div>
                              
                              {/* Topic Tags */}
                              <div className="flex flex-wrap gap-2 mb-3">
                                {question.topic_tags?.slice(0, 5).map((tag) => (
                                  <span
                                    key={tag}
                                    className="text-xs px-2 py-1 bg-dark-100 dark:bg-dark-700 rounded"
                                  >
                                    {tag}
                                  </span>
                                ))}
                                {(question.topic_tags?.length || 0) > 5 && (
                                  <span className="text-xs px-2 py-1 text-dark-500">
                                    +{question.topic_tags.length - 5} more
                                  </span>
                                )}
                              </div>
                              
                              {/* Test Cases Info */}
                              <div className="flex items-center gap-4 text-sm text-dark-500">
                                <span>{question.testCases?.length || 0} test cases</span>
                                <span>•</span>
                                <span>5 language solutions</span>
                              </div>
                            </div>
                          </div>
                          
                          <ChevronRight className="w-5 h-5 text-dark-400 group-hover:text-primary-500 transition-colors flex-shrink-0 ml-4" />
                        </div>
                      </Link>
                    ) : (
                      /* Pending/generating question skeleton */
                      <div className="card p-6 flex items-start gap-4 opacity-70 border border-dashed border-primary-500/30">
                        <div className="w-10 h-10 rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center flex-shrink-0">
                          <Loader2 className="w-5 h-5 animate-spin" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-medium text-dark-500 dark:text-dark-400">
                              {question.title || `Question #${question.order} generating...`}
                            </h3>
                            <span className="text-xs px-2 py-1 rounded-full bg-primary-500/10 text-primary-600 dark:text-primary-400 font-medium capitalize">
                              {question.status}
                            </span>
                          </div>
                          
                          {/* Skeleton loader */}
                          <div className="space-y-2">
                            <div className="h-3 bg-dark-200 dark:bg-dark-700 rounded w-3/4 animate-pulse"></div>
                            <div className="h-3 bg-dark-200 dark:bg-dark-700 rounded w-1/2 animate-pulse"></div>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
              
              {currentGeneration?.status === 'failed' && (
                <div className="card p-4 bg-red-500/10 border border-red-500/20 text-sm text-red-600 dark:text-red-400">
                  Generation stopped: {currentGeneration.errorMessage || 'an error occurred'}
                </div>
              )}

              {/* Still generating indicator */}
              {currentGeneration?.status !== 'completed' && currentGeneration?.status !== 'failed' && pendingCount === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="card p-4 flex items-center gap-3 bg-primary-500/5 border border-primary-500/20"
                >
                  <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                  <div>
                    <p className="text-sm font-medium text-primary-600 dark:text-primary-400">
                      More questions are being generated...
                    </p>
                    <p className="text-xs text-dark-500">
                      {currentGeneration?.questionStats?.generating || 0} generating, {' '}
                      {currentGeneration?.questionStats?.reviewing || 0} reviewing
                    </p>
                  </div>
                </motion.div>
              )}
              
              {/* Pagination */}
              {sortedQuestions.length > 0 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={sortedQuestions.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={setItemsPerPage}
                  className="mt-6 border-t border-dark-200 dark:border-dark-700"
                />
              )}
            </div>
          )}

          {/* Action Buttons */}
          {sortedQuestions.length > 0 && (
            <div className="mt-8 flex justify-center gap-4">
              <Link href="/generations">
                <button className="btn-ghost">
                  Back to Dashboard
                </button>
              </Link>
              <Link href="/generate-coding">
                <button className="btn-primary">
                  Generate More Questions
                </button>
              </Link>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
