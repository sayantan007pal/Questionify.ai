'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Plus,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Settings,
  LogOut,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { checkAuth, logout } from '@/store/slices/authSlice';
import { fetchGenerations } from '@/store/slices/generationSlice';
import { formatDate, getStatusColor, truncate } from '@/lib/utils';
import toast from 'react-hot-toast';

const statusIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  pending: Clock,
  clarifying: AlertCircle,
  researching: Loader2,
  generating: Loader2,
  completed: CheckCircle2,
  failed: AlertCircle,
};

export default function DashboardPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, isLoading: authLoading } = useAppSelector((state) => state.auth);
  const { generations, isLoading } = useAppSelector((state) => state.generation);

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
      dispatch(fetchGenerations({ page: 1, limit: 10 }));
    }
  }, [isAuthenticated, dispatch]);

  const handleLogout = async () => {
    await dispatch(logout());
    toast.success('Logged out successfully');
    router.push('/');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-50 dark:bg-dark-900">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  const stats = [
    { label: 'Total Generations', value: generations.length, icon: FileText, color: 'bg-primary-500' },
    { label: 'Completed', value: generations.filter(g => g.status === 'completed').length, icon: CheckCircle2, color: 'bg-accent-500' },
    { label: 'In Progress', value: generations.filter(g => ['pending', 'generating', 'researching'].includes(g.status)).length, icon: TrendingUp, color: 'bg-yellow-500' },
  ];

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary-500" />
              <span className="text-xl font-bold gradient-text">Questionify</span>
            </Link>
            
            <div className="flex items-center gap-4">
              <span className="text-sm text-dark-500 dark:text-dark-400 hidden sm:block">
                Welcome, {user?.name}
              </span>
              <button className="btn-ghost p-2">
                <Settings className="w-5 h-5" />
              </button>
              <button onClick={handleLogout} className="btn-ghost p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="card p-6"
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-dark-500 dark:text-dark-400">{stat.label}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* New Generation CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-8"
        >
          <Link href="/generate">
            <div className="card p-8 bg-gradient-to-r from-primary-500/10 to-secondary-500/10 border-2 border-dashed border-primary-300 dark:border-primary-700 hover:border-primary-500 transition-colors cursor-pointer group">
              <div className="flex items-center justify-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Plus className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold">Create New Generation</h3>
                  <p className="text-dark-500 dark:text-dark-400">
                    Start generating unique assessment questions from your content
                  </p>
                </div>
              </div>
            </div>
          </Link>
        </motion.div>

        {/* Recent Generations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Recent Generations</h2>
            <Link href="/generations" className="text-primary-500 hover:text-primary-600 text-sm font-medium">
              View All
            </Link>
          </div>

          {isLoading ? (
            <div className="card p-12 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
            </div>
          ) : generations.length === 0 ? (
            <div className="card p-12 text-center">
              <FileText className="w-12 h-12 text-dark-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No generations yet</h3>
              <p className="text-dark-500 dark:text-dark-400 mb-4">
                Create your first generation to get started
              </p>
              <Link href="/generate" className="btn-primary">
                <Plus className="w-5 h-5" />
                Create Generation
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {generations.slice(0, 5).map((gen, index) => {
                const StatusIcon = statusIcons[gen.status] || Clock;
                return (
                  <motion.div
                    key={gen.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * index }}
                  >
                    <Link href={`/generate/${gen.id}`}>
                      <div className="card-hover p-6 flex items-center justify-between group">
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div className={`w-10 h-10 rounded-lg ${getStatusColor(gen.status)} flex items-center justify-center`}>
                            <StatusIcon className={`w-5 h-5 text-white ${
                              ['researching', 'generating'].includes(gen.status) ? 'animate-spin' : ''
                            }`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium truncate">
                              {gen.requirements.topic || 'Untitled Generation'}
                            </h3>
                            <p className="text-sm text-dark-500 dark:text-dark-400">
                              {formatDate(gen.createdAt)} • {gen.requirements.questionsPerFile} questions
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                          {gen.status === 'generating' && (
                            <div className="w-24 bg-dark-200 dark:bg-dark-700 rounded-full h-2">
                              <div
                                className="bg-primary-500 h-2 rounded-full transition-all"
                                style={{ width: `${gen.progress}%` }}
                              />
                            </div>
                          )}
                          <span className="text-xs font-medium px-3 py-1 rounded-full capitalize bg-dark-100 dark:bg-dark-700">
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
        </motion.div>
      </main>
    </div>
  );
}
