'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Code2,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Play,
  Copy,
  Check,
  FileCode,
  ListChecks,
  History,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Terminal,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchCodingQuestion, executeCode, executeAllTests } from '@/store/slices/codingQuestionsSlice';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { CodingQuestion, CodeExecutionResult } from '@/types';

const difficultyColors = {
  Easy: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/30',
  Medium: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/30',
  Hard: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30',
};

const statusConfig = {
  approved: { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10', label: 'Approved' },
  rejected: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Rejected' },
  reviewing: { icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Under Review' },
  generating: { icon: Loader2, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Generating' },
  regenerating: { icon: Loader2, color: 'text-purple-500', bg: 'bg-purple-500/10', label: 'Regenerating' },
  executing: { icon: Terminal, color: 'text-cyan-500', bg: 'bg-cyan-500/10', label: 'Executing' },
  pending: { icon: Clock, color: 'text-gray-500', bg: 'bg-gray-500/10', label: 'Pending' },
};

const languages = ['python', 'javascript', 'java', 'cpp', 'c'] as const;
type Language = typeof languages[number];

const languageLabels: Record<Language, string> = {
  python: 'Python',
  javascript: 'JavaScript',
  java: 'Java',
  cpp: 'C++',
  c: 'C',
};

export default function CodingQuestionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const generationId = params.id as string;
  const questionId = params.questionId as string;
  const dispatch = useAppDispatch();

  const { selectedQuestion: question, isLoading, error } = useAppSelector((state) => state.codingQuestions);
  
  const [activeTab, setActiveTab] = useState<'problem' | 'solution' | 'tests' | 'history'>('problem');
  const [selectedLanguage, setSelectedLanguage] = useState<Language>('python');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionResults, setExecutionResults] = useState<CodeExecutionResult[]>([]);
  const [expandedTestCase, setExpandedTestCase] = useState<number | null>(null);
  const [expandedEval, setExpandedEval] = useState<number | null>(0);

  useEffect(() => {
    if (questionId) {
      dispatch(fetchCodingQuestion(questionId));
    }
  }, [questionId, dispatch]);

  const handleCopyCode = async (code: string, type: string) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(type);
    toast.success('Code copied to clipboard');
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleExecuteAll = async () => {
    if (!question) return;
    setIsExecuting(true);
    try {
      const result = await dispatch(executeAllTests(question.questionId)).unwrap();
      setExecutionResults(result.results || []);
      const passed = result.results?.filter((r: CodeExecutionResult) => r.status === 'accepted').length || 0;
      const total = result.results?.length || 0;
      if (passed === total) {
        toast.success(`All ${total} language solutions passed!`);
      } else {
        toast.error(`${passed}/${total} language solutions passed`);
      }
    } catch (err: any) {
      toast.error(err || 'Failed to execute tests');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleExecuteSingle = async (language: Language) => {
    if (!question) return;
    setIsExecuting(true);
    try {
      const result = await dispatch(executeCode({ 
        questionId: question.questionId, 
        language 
      })).unwrap();
      setExecutionResults(prev => {
        const filtered = prev.filter(r => r.language !== language);
        return [...filtered, { language, ...result }];
      });
      if (result.status === 'accepted') {
        toast.success(`${languageLabels[language]} solution passed!`);
      } else {
        toast.error(`${languageLabels[language]}: ${result.status}`);
      }
    } catch (err: any) {
      toast.error(err || 'Failed to execute');
    } finally {
      setIsExecuting(false);
    }
  };

  const getExecutionResult = (language: string) => {
    return executionResults.find(r => r.language === language);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-50 dark:bg-dark-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-dark-500">Loading question...</p>
        </div>
      </div>
    );
  }

  if (error || !question) {
    return (
      <div className="min-h-screen bg-dark-50 dark:bg-dark-900 flex items-center justify-center">
        <div className="card p-8 text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Question Not Found</h2>
          <p className="text-dark-500 mb-4">{error || 'The requested question could not be found.'}</p>
          <Link href={`/generate-coding/${generationId}/results`}>
            <button className="btn-primary">Back to Results</button>
          </Link>
        </div>
      </div>
    );
  }

  const status = statusConfig[question.status as keyof typeof statusConfig] || statusConfig.pending;
  const StatusIcon = status.icon;

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href={`/generate-coding/${generationId}/results`} className="btn-ghost p-2">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div>
                <h1 className="font-semibold text-lg line-clamp-1">{question.title}</h1>
                <div className="flex items-center gap-2 text-sm text-dark-500">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${status.bg} ${status.color}`}>
                    <StatusIcon className={`w-3 h-3 ${question.status === 'generating' || question.status === 'regenerating' ? 'animate-spin' : ''}`} />
                    {status.label}
                  </span>
                  <span>•</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${difficultyColors[question.difficulty]}`}>
                    {question.difficulty}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={handleExecuteAll}
              disabled={isExecuting || question.status !== 'approved'}
              className="btn-primary disabled:opacity-50"
            >
              {isExecuting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Run All Tests
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800">
        <div className="container mx-auto px-6">
          <div className="flex gap-1">
            {[
              { id: 'problem', label: 'Problem', icon: FileCode },
              { id: 'solution', label: 'Solutions', icon: Code2 },
              { id: 'tests', label: 'Test Cases', icon: ListChecks },
              { id: 'history', label: 'Evaluation History', icon: History },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-500'
                    : 'border-transparent text-dark-500 hover:text-dark-700 dark:hover:text-dark-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="container mx-auto px-6 py-8">
        <div className="max-w-5xl mx-auto">
          <AnimatePresence mode="wait">
            {/* Problem Tab */}
            {activeTab === 'problem' && (
              <motion.div
                key="problem"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Topic Tags */}
                <div className="flex flex-wrap gap-2">
                  {question.topic_tags?.map((tag) => (
                    <span
                      key={tag}
                      className="text-sm px-3 py-1 bg-primary-500/10 text-primary-600 dark:text-primary-400 rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Problem Content */}
                <div className="card p-6">
                  <h2 className="text-xl font-bold mb-4">Problem Description</h2>
                  <div className="prose dark:prose-invert max-w-none">
                    <pre className="whitespace-pre-wrap font-sans text-dark-700 dark:text-dark-300">
                      {question.content}
                    </pre>
                  </div>
                </div>

                {/* Constraints */}
                {question.constraints?.length > 0 && (
                  <div className="card p-6">
                    <h2 className="text-lg font-bold mb-3">Constraints</h2>
                    <ul className="space-y-2">
                      {question.constraints.map((constraint, i) => (
                        <li key={i} className="flex items-start gap-2 text-dark-600 dark:text-dark-400">
                          <span className="text-primary-500 mt-1">•</span>
                          <code className="text-sm bg-dark-100 dark:bg-dark-700 px-2 py-0.5 rounded">
                            {constraint}
                          </code>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Input/Output Format */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="card p-6">
                    <h2 className="text-lg font-bold mb-3">Input Format</h2>
                    <pre className="whitespace-pre-wrap text-sm text-dark-600 dark:text-dark-400 bg-dark-100 dark:bg-dark-700 p-3 rounded">
                      {question.inputFormat || 'Not specified'}
                    </pre>
                  </div>
                  <div className="card p-6">
                    <h2 className="text-lg font-bold mb-3">Output Format</h2>
                    <pre className="whitespace-pre-wrap text-sm text-dark-600 dark:text-dark-400 bg-dark-100 dark:bg-dark-700 p-3 rounded">
                      {question.outputFormat || 'Not specified'}
                    </pre>
                  </div>
                </div>

                {/* Starter Code */}
                <div className="card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold">Starter Code</h2>
                    <div className="flex gap-1">
                      {languages.map((lang) => (
                        <button
                          key={lang}
                          onClick={() => setSelectedLanguage(lang)}
                          className={`px-3 py-1.5 text-sm rounded transition-colors ${
                            selectedLanguage === lang
                              ? 'bg-primary-500 text-white'
                              : 'bg-dark-100 dark:bg-dark-700 hover:bg-dark-200 dark:hover:bg-dark-600'
                          }`}
                        >
                          {languageLabels[lang]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="relative">
                    <pre className="bg-dark-900 text-dark-100 p-4 rounded-lg overflow-x-auto text-sm">
                      <code>{question.starterCode?.[selectedLanguage] || '// No starter code available'}</code>
                    </pre>
                    <button
                      onClick={() => handleCopyCode(question.starterCode?.[selectedLanguage] || '', `starter-${selectedLanguage}`)}
                      className="absolute top-2 right-2 p-2 bg-dark-700 hover:bg-dark-600 rounded transition-colors"
                    >
                      {copiedCode === `starter-${selectedLanguage}` ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4 text-dark-400" />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Solutions Tab */}
            {activeTab === 'solution' && (
              <motion.div
                key="solution"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {languages.map((lang) => {
                  const result = getExecutionResult(lang);
                  const code = question.solutionCode?.[lang];
                  
                  return (
                    <div key={lang} className="card overflow-hidden">
                      <div className="flex items-center justify-between p-4 bg-dark-100 dark:bg-dark-700 border-b border-dark-200 dark:border-dark-600">
                        <div className="flex items-center gap-3">
                          <span className="font-semibold">{languageLabels[lang]}</span>
                          {result && (
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              result.status === 'accepted' 
                                ? 'bg-green-500/10 text-green-500' 
                                : 'bg-red-500/10 text-red-500'
                            }`}>
                              {result.status}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleExecuteSingle(lang)}
                            disabled={isExecuting || !code}
                            className="btn-ghost p-2 disabled:opacity-50"
                            title="Run this solution"
                          >
                            {isExecuting ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleCopyCode(code || '', `solution-${lang}`)}
                            className="btn-ghost p-2"
                            title="Copy code"
                          >
                            {copiedCode === `solution-${lang}` ? (
                              <Check className="w-4 h-4 text-green-500" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      <pre className="bg-dark-900 text-dark-100 p-4 overflow-x-auto text-sm max-h-96">
                        <code>{code || '// No solution available'}</code>
                      </pre>
                      {result?.error && (
                        <div className="p-3 bg-red-500/10 border-t border-red-500/20 text-red-500 text-sm">
                          <strong>Error:</strong> {result.error}
                        </div>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            )}

            {/* Test Cases Tab */}
            {activeTab === 'tests' && (
              <motion.div
                key="tests"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {question.testCases?.length === 0 ? (
                  <div className="card p-8 text-center">
                    <ListChecks className="w-12 h-12 text-dark-300 mx-auto mb-4" />
                    <p className="text-dark-500">No test cases available</p>
                  </div>
                ) : (
                  question.testCases?.map((tc, index) => (
                    <div key={tc.id || index} className="card overflow-hidden">
                      <button
                        onClick={() => setExpandedTestCase(expandedTestCase === index ? null : index)}
                        className="w-full flex items-center justify-between p-4 hover:bg-dark-50 dark:hover:bg-dark-700/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-primary-500/10 text-primary-500 flex items-center justify-center font-medium">
                            {index + 1}
                          </span>
                          <span className="font-medium">Test Case {index + 1}</span>
                          {tc.description && (
                            <span className="text-sm text-dark-500 truncate max-w-md hidden md:block">
                              {tc.description}
                            </span>
                          )}
                        </div>
                        {expandedTestCase === index ? (
                          <ChevronDown className="w-5 h-5 text-dark-400" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-dark-400" />
                        )}
                      </button>
                      
                      <AnimatePresence>
                        {expandedTestCase === index && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="border-t border-dark-200 dark:border-dark-700"
                          >
                            <div className="p-4 space-y-4">
                              <div>
                                <label className="text-sm font-medium text-dark-500 mb-1 block">Input</label>
                                <pre className="bg-dark-100 dark:bg-dark-700 p-3 rounded text-sm overflow-x-auto">
                                  {tc.input || 'N/A'}
                                </pre>
                              </div>
                              <div>
                                <label className="text-sm font-medium text-dark-500 mb-1 block">Expected Output</label>
                                <pre className="bg-dark-100 dark:bg-dark-700 p-3 rounded text-sm overflow-x-auto">
                                  {tc.expectedOutput || 'N/A'}
                                </pre>
                              </div>
                              {tc.description && (
                                <div>
                                  <label className="text-sm font-medium text-dark-500 mb-1 block">Description</label>
                                  <p className="text-sm text-dark-600 dark:text-dark-400">{tc.description}</p>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))
                )}
              </motion.div>
            )}

            {/* Evaluation History Tab */}
            {activeTab === 'history' && (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {!question.evaluationHistory?.length ? (
                  <div className="card p-8 text-center">
                    <History className="w-12 h-12 text-dark-300 mx-auto mb-4" />
                    <p className="text-dark-500">No evaluation history available</p>
                  </div>
                ) : (
                  question.evaluationHistory.map((evalItem, index) => (
                    <div key={index} className="card overflow-hidden">
                      <button
                        onClick={() => setExpandedEval(expandedEval === index ? null : index)}
                        className="w-full flex items-center justify-between p-4 hover:bg-dark-50 dark:hover:bg-dark-700/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <span className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            evalItem.judgeDecision === 'approved' 
                              ? 'bg-green-500/10 text-green-500' 
                              : 'bg-red-500/10 text-red-500'
                          }`}>
                            {evalItem.judgeDecision === 'approved' ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              <XCircle className="w-5 h-5" />
                            )}
                          </span>
                          <div className="text-left">
                            <div className="font-medium">
                              Attempt {evalItem.attemptNumber} - {evalItem.judgeDecision === 'approved' ? 'Approved' : 'Rejected'}
                            </div>
                            <div className="text-sm text-dark-500">
                              Score: {evalItem.judgeScore.overallScore}/100 • {new Date(evalItem.evaluatedAt).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        {expandedEval === index ? (
                          <ChevronDown className="w-5 h-5 text-dark-400" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-dark-400" />
                        )}
                      </button>
                      
                      <AnimatePresence>
                        {expandedEval === index && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="border-t border-dark-200 dark:border-dark-700"
                          >
                            <div className="p-4 space-y-6">
                              {/* Score Breakdown */}
                              <div>
                                <h4 className="text-sm font-medium text-dark-500 mb-3">Score Breakdown</h4>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                  {Object.entries(evalItem.judgeScore).map(([key, value]) => (
                                    <div key={key} className="bg-dark-100 dark:bg-dark-700 p-3 rounded">
                                      <div className="text-xs text-dark-500 capitalize">
                                        {key.replace(/([A-Z])/g, ' $1').trim()}
                                      </div>
                                      <div className={`text-lg font-bold ${
                                        value >= 75 ? 'text-green-500' : 
                                        value >= 50 ? 'text-yellow-500' : 'text-red-500'
                                      }`}>
                                        {value}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Feedback - Issues */}
                              {evalItem.feedback?.issues && evalItem.feedback.issues.length > 0 && (
                                <div>
                                  <h4 className="text-sm font-medium text-dark-500 mb-3">Issues Found</h4>
                                  <div className="space-y-2">
                                    {evalItem.feedback.issues.map((issue, i) => (
                                      <div 
                                        key={i} 
                                        className={`p-3 rounded border-l-4 ${
                                          issue.severity === 'high' 
                                            ? 'bg-red-500/5 border-red-500' 
                                            : issue.severity === 'medium'
                                            ? 'bg-yellow-500/5 border-yellow-500'
                                            : 'bg-blue-500/5 border-blue-500'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 mb-1">
                                          <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                                            issue.severity === 'high' 
                                              ? 'bg-red-500/10 text-red-500' 
                                              : issue.severity === 'medium'
                                              ? 'bg-yellow-500/10 text-yellow-500'
                                              : 'bg-blue-500/10 text-blue-500'
                                          }`}>
                                            {issue.severity.toUpperCase()}
                                          </span>
                                          <span className="text-xs text-dark-500 capitalize">
                                            {issue.category.replace(/_/g, ' ')}
                                          </span>
                                        </div>
                                        <p className="text-sm text-dark-600 dark:text-dark-400">
                                          {issue.description}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Required Changes */}
                              {evalItem.feedback?.requiredChanges && evalItem.feedback.requiredChanges.length > 0 && (
                                <div>
                                  <h4 className="text-sm font-medium text-dark-500 mb-3">Required Changes</h4>
                                  <ul className="space-y-2">
                                    {evalItem.feedback.requiredChanges.map((change, i) => (
                                      <li key={i} className="flex items-start gap-2 text-sm">
                                        <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                                        <span className="text-dark-600 dark:text-dark-400">{change}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Suggestions */}
                              {evalItem.feedback?.suggestions && evalItem.feedback.suggestions.length > 0 && (
                                <div>
                                  <h4 className="text-sm font-medium text-dark-500 mb-3">Suggestions</h4>
                                  <ul className="space-y-2">
                                    {evalItem.feedback.suggestions.map((suggestion, i) => (
                                      <li key={i} className="flex items-start gap-2 text-sm">
                                        <CheckCircle2 className="w-4 h-4 text-primary-500 mt-0.5 flex-shrink-0" />
                                        <span className="text-dark-600 dark:text-dark-400">{suggestion}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
