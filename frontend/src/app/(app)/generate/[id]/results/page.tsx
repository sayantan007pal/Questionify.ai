'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles,
  Download,
  Edit3,
  RefreshCw,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Copy,
  Trash2,
  Filter,
  MessageSquare,
  Send,
  ChevronLeft
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchGeneration, pollProgress } from '@/store/slices/generationSlice';
import { fetchQuestionsByGeneration, fetchQuestionsIncremental, updateQuestion, regenerateQuestion } from '@/store/slices/questionsSlice';
import { checkAuth } from '@/store/slices/authSlice';
import { filesAPI } from '@/lib/api';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { Question, QuestionType, DifficultyLevel, ConversationMessage } from '@/types';
import { Pagination } from '@/components/ui';

const typeLabels: Record<QuestionType, string> = {
  mcq: 'Multiple Choice',
  short_answer: 'Short Answer',
  long_answer: 'Long Answer',
  true_false: 'True/False',
  fill_blank: 'Fill in Blank',
};

const difficultyColors: Record<DifficultyLevel, string> = {
  easy: 'bg-green-500/10 text-green-600 dark:text-green-400',
  medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
  hard: 'bg-red-500/10 text-red-600 dark:text-red-400',
  auto: 'bg-primary-500/10 text-primary-600 dark:text-primary-400',
};

export default function ResultsPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const dispatch = useAppDispatch();
  
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { currentGeneration } = useAppSelector((state) => state.generation);
  const { questions, isLoading: questionsLoading } = useAppSelector((state) => state.questions);
  
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [regeneratingIds, setRegeneratingIds] = useState<Set<string>>(new Set());
  const [filterType, setFilterType] = useState<QuestionType | 'all'>('all');
  const [isDownloading, setIsDownloading] = useState(false);
  const [highlightedIds, setHighlightedIds] = useState<Set<string>>(new Set());
  const prevQuestionsMapRef = useRef<Map<string, string>>(new Map());
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Track updates for highlighting
  useEffect(() => {
    if (questions.length === 0) return;

    const newHighlightedIds = new Set<string>();
    const currentMap = new Map<string, string>();
    const isFirstLoad = prevQuestionsMapRef.current.size === 0;

    questions.forEach(q => {
      // Create a signature to detect changes
      const signature = `${q.content}-${q.status}-${q.difficulty}`;
      currentMap.set(q.id, signature);

      if (!isFirstLoad) {
        const prevSignature = prevQuestionsMapRef.current.get(q.id);
        // Highlight if new question OR if signature changed (content updated)
        if (prevSignature === undefined || prevSignature !== signature) {
          newHighlightedIds.add(q.id);
        }
      }
    });

    if (newHighlightedIds.size > 0) {
      setHighlightedIds(prev => {
        const next = new Set(prev);
        newHighlightedIds.forEach(id => next.add(id));
        return next;
      });

      // Remove highlight after 2 seconds
      setTimeout(() => {
        setHighlightedIds(prev => {
          const next = new Set(prev);
          newHighlightedIds.forEach(id => next.delete(id));
          return next;
        });
      }, 2000);
    }

    prevQuestionsMapRef.current = currentMap;
  }, [questions]);

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  useEffect(() => {
    if (id) {
      dispatch(fetchGeneration(id));
      dispatch(fetchQuestionsByGeneration(id));
    }
  }, [dispatch, id]);

  // Poll for updates when generation is still in progress
  // Uses incremental fetch to merge new questions without disrupting existing ones
  useEffect(() => {
    const status = currentGeneration?.status;
    if (id && status && !['completed', 'failed'].includes(status)) {
      const interval = setInterval(() => {
        dispatch(pollProgress(id));
        // Use incremental fetch to preserve existing questions and only update changed ones
        dispatch(fetchQuestionsIncremental(id));
      }, 5000); // Poll every 5 seconds
      
      return () => clearInterval(interval);
    }
  }, [dispatch, id, currentGeneration?.status]);

  const questionStats = currentGeneration?.questionStats;

  const handleToggleQuestion = (questionId: string) => {
    setExpandedQuestion(expandedQuestion === questionId ? null : questionId);
  };

  const handleStartEdit = (question: Question) => {
    setEditingQuestion(question.id);
    setEditContent(question.content);
    setExpandedQuestion(question.id);
  };

  const handleSaveEdit = async (questionId: string) => {
    try {
      await dispatch(updateQuestion({ id: questionId, data: { content: editContent } })).unwrap();
      setEditingQuestion(null);
      toast.success('Question updated');
    } catch {
      toast.error('Failed to update question');
    }
  };

  const handleCancelEdit = () => {
    setEditingQuestion(null);
    setEditContent('');
  };

  const handleRegenerate = async (questionId: string) => {
    setRegeneratingIds(prev => new Set(prev).add(questionId));
    try {
      await dispatch(regenerateQuestion({ id: questionId })).unwrap();
      toast.success('Question regenerated');
    } catch {
      toast.error('Failed to regenerate question');
    } finally {
      setRegeneratingIds(prev => {
        const next = new Set(prev);
        next.delete(questionId);
        return next;
      });
    }
  };

  const handleDownload = async (format: string) => {
    setIsDownloading(true);
    try {
      const response = await filesAPI.generate({
        generationId: id,
        formats: [format],
      });
      
      const fileId = response.data?.data?.files?.[0]?.id;
      const fileName = response.data?.data?.files?.[0]?.fileName || `download.${format}`;
      
      if (fileId) {
        const downloadResponse = await filesAPI.getDownloadUrl(fileId);
        const downloadUrl = downloadResponse.data?.data?.downloadUrl;
        
        if (downloadUrl) {
          // Check if it's an API stream endpoint (for LocalStack)
          if (downloadUrl.includes('/api/files/') && downloadUrl.includes('/stream')) {
            // Use fetch with auth token for stream endpoint
            const token = localStorage.getItem('token');
            const streamResponse = await fetch(downloadUrl, {
              headers: {
                'Authorization': `Bearer ${token}`,
              },
            });
            
            if (streamResponse.ok) {
              const blob = await streamResponse.blob();
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = fileName;
              document.body.appendChild(a);
              a.click();
              window.URL.revokeObjectURL(url);
              document.body.removeChild(a);
              toast.success(`${format.toUpperCase()} file downloaded!`);
            } else {
              throw new Error('Download failed');
            }
          } else {
            // For production S3 signed URLs, open in new tab
            window.open(downloadUrl, '_blank');
            toast.success(`${format.toUpperCase()} file ready for download`);
          }
        }
      }
    } catch {
      toast.error('Failed to generate file');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyQuestion = (question: Question) => {
    const text = `${question.content}\n${
      question.options 
        ? question.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o.text}`).join('\n')
        : ''
    }\nAnswer: ${question.correctAnswer || 'N/A'}`;
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const filteredQuestions = filterType === 'all' 
    ? questions 
    : questions.filter(q => q.type === filterType);

  // Pagination calculations
  const totalPages = Math.ceil(filteredQuestions.length / itemsPerPage);
  const paginatedQuestions = filteredQuestions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset to page 1 when filter changes or when current page exceeds total
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  // Reset to page 1 when filter type changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filterType]);

  const questionTypeStats = questions.reduce((acc, q) => {
    acc[q.type] = (acc[q.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800 sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary-500" />
              <span className="text-xl font-bold gradient-text">Questionify</span>
            </Link>
            <div className="flex items-center gap-4">
              {isAuthenticated && (
                <Link href="/dashboard" className="btn-ghost">Dashboard</Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="max-w-5xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold mb-2">Generated Questions</h1>
                <p className="text-dark-500 dark:text-dark-400">
                  Review, edit, and download your questions
                </p>
              </div>
              
              {/* Download Buttons */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleDownload('pdf')}
                  disabled={isDownloading}
                  className="btn-outline flex items-center gap-2"
                >
                  {isDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  PDF
                </button>
                <button
                  onClick={() => handleDownload('docx')}
                  disabled={isDownloading}
                  className="btn-outline flex items-center gap-2"
                >
                  {isDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  Word
                </button>
                <button
                  onClick={() => handleDownload('json')}
                  disabled={isDownloading}
                  className="btn-ghost flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  JSON
                </button>
              </div>
            </div>
          </motion.div>

          {/* Processing Banner - Shows when generation is still in progress AND target not reached */}
          {currentGeneration && 
           !['completed', 'failed'].includes(currentGeneration.status) && 
           (currentGeneration.status !== 'generating' || 
            (questionStats?.approved || 0) < (currentGeneration.requirements?.questionsPerFile || 10)) && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-primary-500/10 border border-primary-500/30 p-4 rounded-xl mb-6"
            >
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                <div className="flex-1">
                  <span className="font-medium text-primary-600 dark:text-primary-400">
                    Generating more questions...
                  </span>
                  <span className="text-dark-500 dark:text-dark-400 ml-2">
                    {questionStats?.approved || 0} ready • {(questionStats?.generating || 0) + (questionStats?.reviewing || 0)} processing
                    {currentGeneration?.requirements?.questionsPerFile && (
                      <span className="ml-1 opacity-75">
                         / ~{currentGeneration.requirements.questionsPerFile} targeted
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Stats Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-4 mb-6"
          >
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary-500" />
                <span className="font-medium">{questions.length} Questions</span>
              </div>
              <div className="h-6 w-px bg-dark-200 dark:bg-dark-700" />
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-dark-400" />
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as QuestionType | 'all')}
                  className="bg-transparent border-none focus:outline-none text-sm cursor-pointer"
                >
                  <option value="all">All Types</option>
                  {Object.entries(questionTypeStats).map(([type, count]) => (
                    <option key={type} value={type}>
                      {typeLabels[type as QuestionType]} ({count})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1" />
              <span className="text-sm text-dark-500">
                Topic: <span className="font-medium text-dark-700 dark:text-dark-300">{currentGeneration?.requirements?.topic || 'General'}</span>
              </span>
            </div>
          </motion.div>

          {/* Questions List */}
          {questionsLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="card p-12 text-center">
              <p className="text-dark-500">No questions found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedQuestions.map((question, index) => {
                // Calculate the actual question number based on pagination
                const questionNumber = (currentPage - 1) * itemsPerPage + index + 1;
                
                return (
                <motion.div
                  key={question.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index, 5) * 0.05 }}
                  className={`card overflow-hidden transition-colors duration-500 ${
                    highlightedIds.has(question.id) 
                      ? 'ring-2 ring-primary-500 bg-primary-50 dark:bg-primary-900/20 shadow-lg' 
                      : ''
                  }`}
                >
                  {/* Question Header */}
                  <div
                    onClick={() => handleToggleQuestion(question.id)}
                    className="p-4 cursor-pointer hover:bg-dark-50 dark:hover:bg-dark-700/50 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center text-primary-500 font-bold text-sm flex-shrink-0">
                        {questionNumber}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <p className={`text-dark-800 dark:text-dark-200 ${
                            expandedQuestion === question.id ? '' : 'line-clamp-2'
                          }`}>
                            {question.content}
                          </p>
                          <button className="flex-shrink-0 text-dark-400">
                            {expandedQuestion === question.id ? (
                              <ChevronUp className="w-5 h-5" />
                            ) : (
                              <ChevronDown className="w-5 h-5" />
                            )}
                          </button>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="badge-primary">{typeLabels[question.type]}</span>
                          <span className={`badge ${difficultyColors[question.difficulty]}`}>
                            {question.difficulty}
                          </span>
                          {question.isEdited && (
                            <span className="badge bg-purple-500/10 text-purple-600 dark:text-purple-400">
                              Edited
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Content */}
                  <AnimatePresence>
                    {expandedQuestion === question.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-dark-200 dark:border-dark-700"
                      >
                        <div className="p-4 bg-dark-50 dark:bg-dark-800/50">
                          {/* Editing Mode */}
                          {editingQuestion === question.id ? (
                            <div className="space-y-4">
                              <textarea
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                className="textarea min-h-[120px] w-full"
                                autoFocus
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={handleCancelEdit}
                                  className="btn-ghost"
                                >
                                  <X className="w-4 h-4" />
                                  Cancel
                                </button>
                                <button
                                  onClick={() => handleSaveEdit(question.id)}
                                  className="btn-primary"
                                >
                                  <Check className="w-4 h-4" />
                                  Save
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              {/* Options for MCQ */}
                              {question.options && question.options.length > 0 && (
                                <div className="mb-4">
                                  <p className="text-sm font-medium text-dark-500 mb-2">Options:</p>
                                  <div className="space-y-2">
                                    {question.options.map((option, optIdx) => (
                                      <div
                                        key={optIdx}
                                        className={`p-3 rounded-lg border ${
                                          option.isCorrect
                                            ? 'border-accent-500 bg-accent-500/10'
                                            : 'border-dark-200 dark:border-dark-700'
                                        }`}
                                      >
                                        <span className="font-medium mr-2">
                                          {String.fromCharCode(65 + optIdx)}.
                                        </span>
                                        {option.text}
                                        {option.isCorrect && (
                                          <Check className="w-4 h-4 text-accent-500 inline ml-2" />
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Correct Answer */}
                              {question.correctAnswer && (
                                <div className="mb-4">
                                  <p className="text-sm font-medium text-dark-500 mb-1">Answer:</p>
                                  <p className="text-accent-600 dark:text-accent-400 font-medium">
                                    {question.correctAnswer}
                                  </p>
                                </div>
                              )}

                              {/* Explanation */}
                              {question.explanation && (
                                <div className="mb-4">
                                  <p className="text-sm font-medium text-dark-500 mb-1">Explanation:</p>
                                  <p className="text-dark-600 dark:text-dark-300">
                                    {question.explanation}
                                  </p>
                                </div>
                              )}

                              {/* Concept */}
                              {question.concept && (
                                <div className="mb-4">
                                  <p className="text-sm font-medium text-dark-500 mb-1">Concept:</p>
                                  <span className="badge-primary">{question.concept}</span>
                                </div>
                              )}

                              {/* Action Buttons */}
                              <div className="flex items-center justify-end gap-2 pt-4 border-t border-dark-200 dark:border-dark-700">
                                <button
                                  onClick={() => handleCopyQuestion(question)}
                                  className="btn-ghost btn-sm"
                                >
                                  <Copy className="w-4 h-4" />
                                  Copy
                                </button>
                                <button
                                  onClick={() => handleStartEdit(question)}
                                  className="btn-ghost btn-sm"
                                >
                                  <Edit3 className="w-4 h-4" />
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleRegenerate(question.id)}
                                  disabled={regeneratingIds.has(question.id)}
                                  className="btn-ghost btn-sm"
                                >
                                  {regeneratingIds.has(question.id) ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <RefreshCw className="w-4 h-4" />
                                  )}
                                  Regenerate
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )})}
              
              {/* Pagination */}
              {filteredQuestions.length > 0 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredQuestions.length}
                  itemsPerPage={itemsPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={setItemsPerPage}
                  className="mt-6 border-t border-dark-200 dark:border-dark-700"
                />
              )}
            </div>
          )}

          {/* Bottom Actions */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-8 flex justify-center gap-4"
          >
            <Link href={`/generate/${id}/review`} className="btn-ghost btn-lg">
              Edit Requirements
            </Link>
            <Link href="/generate" className="btn-primary btn-lg">
              Generate New Questions
            </Link>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
