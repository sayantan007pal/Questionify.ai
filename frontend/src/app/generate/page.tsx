'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  FileText, 
  Settings, 
  Sparkles, 
  ArrowRight,
  HelpCircle,
  Loader2,
  Code2,
  BookOpen
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { createGeneration } from '@/store/slices/generationSlice';
import { checkAuth } from '@/store/slices/authSlice';
import toast from 'react-hot-toast';
import Link from 'next/link';
import type { DifficultyLevel, QuestionType } from '@/types';
import {
  clampQuestionCount,
  DEFAULT_QUESTION_COUNT,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  parseQuestionCountInput,
} from '@/lib/questionCountInput';

const difficultyOptions: { value: DifficultyLevel; label: string; description: string }[] = [
  { value: 'auto', label: 'Auto-detect', description: 'AI determines appropriate difficulty' },
  { value: 'easy', label: 'Easy', description: 'Basic recall and understanding' },
  { value: 'medium', label: 'Medium', description: 'Application and analysis' },
  { value: 'hard', label: 'Hard', description: 'Evaluation and synthesis' },
];

const questionTypes: { value: QuestionType; label: string }[] = [
  { value: 'mcq', label: 'Multiple Choice' },
  { value: 'short_answer', label: 'Short Answer' },
  { value: 'long_answer', label: 'Long Answer' },
  { value: 'true_false', label: 'True/False' },
  { value: 'fill_blank', label: 'Fill in the Blank' },
];

export default function GeneratePage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated, isLoading: authLoading } = useAppSelector((state) => state.auth);
  const { isLoading } = useAppSelector((state) => state.generation);

  const [activeTab, setActiveTab] = useState<'educational' | 'coding'>('educational');
  const [sourceContent, setSourceContent] = useState('');
  const [topic, setTopic] = useState('');
  const [useCase, setUseCase] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('auto');
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(['mcq', 'short_answer']);
  const [questionsCount, setQuestionsCount] = useState(DEFAULT_QUESTION_COUNT);
  const [questionsCountInput, setQuestionsCountInput] = useState(String(DEFAULT_QUESTION_COUNT));
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  const handleTypeToggle = (type: QuestionType) => {
    setSelectedTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const handleSubmit = async () => {
    if (!sourceContent.trim()) {
      toast.error('Please paste your source content');
      return;
    }

    if (!isAuthenticated) {
      toast.error('Please sign in to generate questions');
      router.push('/login');
      return;
    }

    try {
      const normalizedCount = parseQuestionCountInput(
        questionsCountInput,
        questionsCount || DEFAULT_QUESTION_COUNT
      );

      const result = await dispatch(createGeneration({
        sourceContent,
        requirements: {
          topic: topic || 'Auto-detect',
          useCase: useCase || 'General Assessment',
          difficultyLevel: difficulty,
          questionTypes: selectedTypes,
          questionsPerFile: normalizedCount,
          additionalInstructions,
        },
      })).unwrap();

      toast.success('Generation created! Proceeding to requirements review...');
      router.push(`/generate/${result.id}/review`);
    } catch (error) {
      toast.error('Failed to create generation');
    }
  };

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
            {isAuthenticated ? (
              <Link href="/generations" className="btn-ghost">Dashboard</Link>
            ) : (
              <Link href="/login" className="btn-primary">Sign In</Link>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto"
        >
          {/* Page Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Generate Questions</h1>
            <p className="text-dark-500 dark:text-dark-400">
              Choose question type and specify your requirements
            </p>
          </div>

          {/* Tab Selector */}
          <div className="card p-2 mb-6 flex gap-2">
            <button
              onClick={() => setActiveTab('educational')}
              className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg transition-all ${
                activeTab === 'educational'
                  ? 'bg-primary-500 text-white'
                  : 'hover:bg-dark-100 dark:hover:bg-dark-700'
              }`}
            >
              <BookOpen className="w-5 h-5" />
              <span className="font-medium">Educational Questions</span>
            </button>
            <button
              onClick={() => router.push('/generate-coding')}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg hover:bg-dark-100 dark:hover:bg-dark-700 transition-all"
            >
              <Code2 className="w-5 h-5" />
              <span className="font-medium">Coding Questions</span>
            </button>
          </div>

          {/* Step 1: Source Content */}
          <div className="card p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-bold">
                1
              </div>
              <h2 className="text-xl font-semibold">Source Content</h2>
            </div>
            <p className="text-dark-500 dark:text-dark-400 mb-4">
              Paste the content you want to generate questions from. This could be lecture notes, 
              textbook chapters, articles, or any educational material.
            </p>
            <textarea
              value={sourceContent}
              onChange={(e) => setSourceContent(e.target.value)}
              placeholder="Paste your source content here..."
              className="textarea min-h-[200px]"
            />
            <p className="text-sm text-dark-400 mt-2">
              {sourceContent.length.toLocaleString()} characters
            </p>
          </div>

          {/* Step 2: Requirements */}
          <div className="card p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-bold">
                2
              </div>
              <h2 className="text-xl font-semibold">Requirements</h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Topic */}
              <div>
                <label className="label">
                  Topic
                  <span className="text-dark-400 font-normal ml-2">(optional)</span>
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Machine Learning Fundamentals"
                  className="input"
                />
              </div>

              {/* Use Case */}
              <div>
                <label className="label">
                  Use Case
                  <span className="text-dark-400 font-normal ml-2">(optional)</span>
                </label>
                <input
                  type="text"
                  value={useCase}
                  onChange={(e) => setUseCase(e.target.value)}
                  placeholder="e.g., Final Exam, Quiz, Practice Test"
                  className="input"
                />
              </div>

              {/* Difficulty */}
              <div className="md:col-span-2">
                <label className="label mb-3">Difficulty Level</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {difficultyOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setDifficulty(option.value)}
                      className={`p-4 rounded-xl border-2 transition-all text-left ${
                        difficulty === option.value
                          ? 'border-primary-500 bg-primary-500/10'
                          : 'border-dark-200 dark:border-dark-700 hover:border-primary-300'
                      }`}
                    >
                      <div className="font-medium">{option.label}</div>
                      <div className="text-xs text-dark-500 mt-1">{option.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Question Types */}
              <div className="md:col-span-2">
                <label className="label mb-3">Question Types</label>
                <div className="flex flex-wrap gap-3">
                  {questionTypes.map((type) => (
                    <button
                      key={type.value}
                      onClick={() => handleTypeToggle(type.value)}
                      className={`px-4 py-2 rounded-lg border-2 transition-all ${
                        selectedTypes.includes(type.value)
                          ? 'border-primary-500 bg-primary-500/10 text-primary-600 dark:text-primary-400'
                          : 'border-dark-200 dark:border-dark-700 hover:border-primary-300'
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Questions Count */}
              <div>
                <label className="label">Number of Questions</label>
                <input
                  type="number"
                  value={questionsCountInput}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setQuestionsCountInput(raw);
                    if (raw !== '') {
                      const parsed = parseInt(raw, 10);
                      if (!Number.isNaN(parsed)) {
                        setQuestionsCount(clampQuestionCount(parsed));
                      }
                    }
                  }}
                  onBlur={() => {
                    const normalized = parseQuestionCountInput(
                      questionsCountInput,
                      questionsCount || DEFAULT_QUESTION_COUNT
                    );
                    setQuestionsCount(normalized);
                    setQuestionsCountInput(String(normalized));
                  }}
                  min={MIN_QUESTION_COUNT}
                  max={MAX_QUESTION_COUNT}
                  className="input"
                />
              </div>

              {/* Additional Instructions */}
              <div className="md:col-span-2">
                <label className="label">
                  Additional Instructions
                  <span className="text-dark-400 font-normal ml-2">(optional)</span>
                </label>
                <textarea
                  value={additionalInstructions}
                  onChange={(e) => setAdditionalInstructions(e.target.value)}
                  placeholder="Any specific requirements or preferences..."
                  className="textarea min-h-[100px]"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-center">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSubmit}
              disabled={isLoading || sourceContent.length < 50}
              className="btn-primary btn-lg w-full md:w-auto min-w-[200px] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </motion.button>
          </div>

          {sourceContent.length > 0 && sourceContent.length < 50 && (
            <p className="text-center text-yellow-500 mt-4 text-sm">
              Please provide at least 50 characters of content
            </p>
          )}
        </motion.div>
      </main>
    </div>
  );
}
