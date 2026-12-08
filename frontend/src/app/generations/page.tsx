'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  ArrowLeft,
  ChevronLeft,
  Code2,
  BookOpen,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { checkAuth } from '@/store/slices/authSlice';
import { fetchGenerations } from '@/store/slices/generationSlice';
import { fetchCodingGenerations } from '@/store/slices/codingGenerationSlice';
import { formatDate, getStatusColor } from '@/lib/utils';

const statusIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  pending: Clock,
  clarifying: AlertCircle,
  researching: Loader2,
  generating: Loader2,
  completed: CheckCircle2,
  failed: AlertCircle,
};

export default function GenerationsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated, isLoading: authLoading } = useAppSelector((state) => state.auth);
  // @ts-ignore - pagination might not be fully typed in the slice state yet, but API returns it
  const { generations, isLoading, pagination } = useAppSelector((state) => state.generation);
  const { generations: codingGenerations, isLoading: codingLoading } = useAppSelector(
    (state) => state.codingGeneration
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState<'all' | 'educational' | 'coding'>('all');

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchGenerations({ page: currentPage, limit: 10 }));
      dispatch(fetchCodingGenerations({ page: currentPage, limit: 10 }));
    }
  }, [isAuthenticated, dispatch, currentPage]);

  const handlePageChange = (pageNum: number) => {
    setCurrentPage(pageNum);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-50 dark:bg-dark-900">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  // Combine and sort all generations
  const allGenerations = [
    ...generations.map((g: any) => ({ ...g, category: 'educational' as const })),
    ...codingGenerations.map((g: any) => ({ ...g, category: 'coding' as const })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Filter based on active tab
  const filteredGenerations =
    activeTab === 'all'
      ? allGenerations
      : allGenerations.filter((g) => g.category === activeTab);

  const isLoadingAny = isLoading || codingLoading;

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="btn-ghost p-2 -ml-2">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-xl font-bold">All Generations</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
        >
          {/* Filter Tabs */}
          <div className="card p-2 mb-6 flex gap-2">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex-1 px-4 py-2 rounded-lg transition-all ${
                activeTab === 'all'
                  ? 'bg-primary-500 text-white'
                  : 'hover:bg-dark-100 dark:hover:bg-dark-700'
              }`}
            >
              All ({allGenerations.length})
            </button>
            <button
              onClick={() => setActiveTab('educational')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-all ${
                activeTab === 'educational'
                  ? 'bg-primary-500 text-white'
                  : 'hover:bg-dark-100 dark:hover:bg-dark-700'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Educational ({generations.length})
            </button>
            <button
              onClick={() => setActiveTab('coding')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-all ${
                activeTab === 'coding'
                  ? 'bg-primary-500 text-white'
                  : 'hover:bg-dark-100 dark:hover:bg-dark-700'
              }`}
            >
              <Code2 className="w-4 h-4" />
              Coding ({codingGenerations.length})
            </button>
          </div>

          {isLoadingAny ? (
            <div className="card p-12 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
            </div>
          ) : filteredGenerations.length === 0 ? (
            <div className="card p-12 text-center">
              <FileText className="w-12 h-12 text-dark-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No generations found</h3>
              <p className="text-dark-500 dark:text-dark-400 mb-4">
                You haven&apos;t generated any questions yet.
              </p>
              <div className="flex gap-3 justify-center">
              <Link href="/generate" className="btn-primary">
                  Educational Questions
                </Link>
                <Link href="/generate-coding" className="btn-ghost">
                  Coding Questions
              </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredGenerations.map((gen: any, index: number) => {
                const StatusIcon = statusIcons[gen.status] || Clock;
                const CategoryIcon = gen.category === 'coding' ? Code2 : BookOpen;
                const generationPath =
                  gen.category === 'coding'
                    ? `/generate-coding/${gen.id}`
                    : `/generate/${gen.id}`;
                
                return (
                  <motion.div
                    key={gen.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * index }}
                  >
                    <Link href={generationPath}>
                      <div className="card-hover p-6 flex items-center justify-between group">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className={`w-10 h-10 rounded-lg ${getStatusColor(gen.status)} flex items-center justify-center`}>
                            <StatusIcon className={`w-5 h-5 text-white ${
                              ['researching', 'generating'].includes(gen.status) ? 'animate-spin' : ''
                            }`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium truncate">
                                {gen.category === 'coding'
                                  ? gen.jdRequirements?.targetRole || 'Coding Questions'
                                  : gen.requirements?.topic || 'Untitled Generation'}
                            </h3>
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${
                                  gen.category === 'coding'
                                    ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                                    : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                }`}
                              >
                                <CategoryIcon className="w-3 h-3" />
                                {gen.category === 'coding' ? 'Coding' : 'Educational'}
                              </span>
                            </div>
                            <p className="text-sm text-dark-500 dark:text-dark-400">
                              {formatDate(gen.createdAt)} •{' '}
                              {gen.category === 'coding'
                                ? `${gen.jdRequirements?.questionsCount || 0} questions`
                                : `${gen.requirements?.questionsPerFile || 0} questions`}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          {gen.status === 'generating' && (
                            <div className="w-24 bg-dark-200 dark:bg-dark-700 rounded-full h-2 hidden sm:block">
                              <div
                                className="bg-primary-500 h-2 rounded-full transition-all"
                                style={{ width: `${gen.progress}%` }}
                              />
                            </div>
                          )}
                          <span className="text-xs font-medium px-3 py-1 rounded-full capitalize bg-dark-100 dark:bg-dark-700 hidden sm:inline-block">
                            {gen.status}
                          </span>
                          <ChevronRight className="w-5 h-5 text-dark-400 group-hover:text-primary-500 transition-colors" />
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex justify-center mt-8 gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="btn-ghost p-2 disabled:opacity-50"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="flex items-center px-4 font-medium">
                Page {currentPage} of {pagination.totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                 disabled={currentPage === pagination.totalPages}
                className="btn-ghost p-2 disabled:opacity-50"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
