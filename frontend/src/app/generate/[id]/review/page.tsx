'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare,
  Send,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  FileText,
  Edit3,
  Plus,
  X,
  Check,
  Loader2,
  ArrowRight,
  Download,
  HelpCircle,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { 
  fetchGeneration, 
  updateRequirements, 
  sendMessage, 
  fetchConversation, 
  startClarification,
  startGeneration 
} from '@/store/slices/generationSlice';
import { checkAuth } from '@/store/slices/authSlice';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { ConversationMessage, DifficultyLevel, OutputFormat, QuestionType } from '@/types';
import {
  clampQuestionCount,
  DEFAULT_QUESTION_COUNT,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  parseQuestionCountInput,
} from '@/lib/questionCountInput';

const difficultyOptions: { value: DifficultyLevel; label: string; description: string }[] = [
  { value: 'auto', label: 'Auto-detect', description: 'AI determines difficulty' },
  { value: 'easy', label: 'Easy', description: 'Basic recall' },
  { value: 'medium', label: 'Medium', description: 'Application & analysis' },
  { value: 'hard', label: 'Hard', description: 'Evaluation & synthesis' },
];

const questionTypes: { value: QuestionType; label: string }[] = [
  { value: 'mcq', label: 'Multiple Choice' },
  { value: 'short_answer', label: 'Short Answer' },
  { value: 'long_answer', label: 'Long Answer' },
  { value: 'true_false', label: 'True/False' },
  { value: 'fill_blank', label: 'Fill in the Blank' },
];

const outputFormats: { value: OutputFormat; label: string; icon: string }[] = [
  { value: 'pdf', label: 'PDF', icon: '📄' },
  { value: 'docx', label: 'Word', icon: '📝' },
  { value: 'json', label: 'JSON', icon: '{ }' },
  { value: 'csv', label: 'CSV', icon: '📊' },
  { value: 'txt', label: 'Text', icon: '📃' },
];

export default function ReviewPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const dispatch = useAppDispatch();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { 
    currentGeneration, 
    conversation, 
    clarificationStatus,
    readyToGenerate,
    isLoading 
  } = useAppSelector((state) => state.generation);
  
  // UI State
  const [activeTab, setActiveTab] = useState<'clarify' | 'configure'>('clarify');
  const [messageInput, setMessageInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isStartingGeneration, setIsStartingGeneration] = useState(false);
  
  // Requirements State (editable)
  const [topic, setTopic] = useState('');
  const [useCase, setUseCase] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('auto');
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(['mcq', 'short_answer']);
  const [questionsCount, setQuestionsCount] = useState(DEFAULT_QUESTION_COUNT);
  const [questionsCountInput, setQuestionsCountInput] = useState(String(DEFAULT_QUESTION_COUNT));
  const [selectedFormats, setSelectedFormats] = useState<OutputFormat[]>(['pdf']);
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [extractedTopics, setExtractedTopics] = useState<string[]>([]);
  const [newTopic, setNewTopic] = useState('');
  
  // Editing states
  const [editingField, setEditingField] = useState<string | null>(null);

  const roundsCompleted = clarificationStatus?.roundsCompleted || 0;
  const aiHasFullContext = clarificationStatus?.aiHasFullContext || false;
  const requiredRounds = 2;

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  useEffect(() => {
    if (id) {
      dispatch(fetchGeneration(id));
      dispatch(fetchConversation(id)).unwrap().catch(() => {
        // If conversation doesn't exist, start clarification
        dispatch(startClarification(id));
      });
    }
  }, [dispatch, id]);

  // Initialize form with generation data
  useEffect(() => {
    if (currentGeneration) {
      setTopic(currentGeneration.requirements?.topic || '');
      setUseCase(currentGeneration.requirements?.useCase || '');
      setDifficulty(currentGeneration.requirements?.difficultyLevel || 'auto');
      setSelectedTypes(currentGeneration.requirements?.questionTypes || ['mcq', 'short_answer']);
      setQuestionsCount(currentGeneration.requirements?.questionsPerFile || DEFAULT_QUESTION_COUNT);
      setQuestionsCountInput(
        String(currentGeneration.requirements?.questionsPerFile || DEFAULT_QUESTION_COUNT)
      );
      setSelectedFormats(currentGeneration.requirements?.outputFormats || ['pdf']);
      setAdditionalInstructions(currentGeneration.requirements?.additionalInstructions || '');
      setExtractedTopics(currentGeneration.extractedTopics || []);
    }
  }, [currentGeneration]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages]);

  // Auto-switch to configure tab when ready
  useEffect(() => {
    if (readyToGenerate && activeTab === 'clarify') {
      toast.success('Clarification complete! You can now configure and start generation.');
    }
  }, [readyToGenerate, activeTab]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || isSending) return;
    
    setIsSending(true);
    try {
      await dispatch(sendMessage({ generationId: id, message: messageInput })).unwrap();
      setMessageInput('');
    } catch {
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  const handleTypeToggle = (type: QuestionType) => {
    setSelectedTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const handleFormatToggle = (format: OutputFormat) => {
    setSelectedFormats(prev => 
      prev.includes(format) 
        ? prev.filter(f => f !== format)
        : [...prev, format]
    );
  };

  const handleAddTopic = () => {
    if (newTopic.trim() && !extractedTopics.includes(newTopic.trim())) {
      setExtractedTopics([...extractedTopics, newTopic.trim()]);
      setNewTopic('');
    }
  };

  const handleRemoveTopic = (topicToRemove: string) => {
    setExtractedTopics(extractedTopics.filter(t => t !== topicToRemove));
  };

  const handleStartGeneration = async () => {
    if (!readyToGenerate) {
      toast.error(`Please complete ${requiredRounds - roundsCompleted} more clarification round(s) or wait for AI to confirm full context.`);
      return;
    }

    if (selectedTypes.length === 0) {
      toast.error('Please select at least one question type');
      return;
    }
    if (selectedFormats.length === 0) {
      toast.error('Please select at least one output format');
      return;
    }

    setIsStartingGeneration(true);
    try {
      const normalizedCount = parseQuestionCountInput(
        questionsCountInput,
        questionsCount || DEFAULT_QUESTION_COUNT
      );
      setQuestionsCount(normalizedCount);
      setQuestionsCountInput(String(normalizedCount));

      // First, save the requirements
      await dispatch(updateRequirements({
        id,
        requirements: {
          topic,
          useCase,
          difficultyLevel: difficulty,
          questionTypes: selectedTypes,
          questionsPerFile: normalizedCount,
          outputFormats: selectedFormats,
          additionalInstructions,
        },
      })).unwrap();
      
      // Then, start the generation process
      await dispatch(startGeneration(id)).unwrap();
      
      toast.success('Generation started! Tracking progress...');
      router.push(`/generate/${id}/progress`);
    } catch (error) {
      const errorMessage = typeof error === 'string' ? error : 'Failed to start generation';
      toast.error(errorMessage);
      console.error('Generation error:', error);
    } finally {
      setIsStartingGeneration(false);
    }
  };

  const messages = conversation?.messages || [];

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
              {/* Progress Steps */}
              <div className="flex items-center gap-2 text-sm text-dark-500">
                <span className="w-6 h-6 rounded-full bg-accent-500 text-white flex items-center justify-center text-xs">
                  <Check className="w-4 h-4" />
                </span>
                <span>Input</span>
                <ChevronRight className="w-4 h-4" />
                <span className="w-6 h-6 rounded-full bg-primary-500 text-white flex items-center justify-center text-xs font-bold">2</span>
                <span className="font-medium text-dark-900 dark:text-dark-100">Review</span>
                <ChevronRight className="w-4 h-4" />
                <span className="w-6 h-6 rounded-full bg-dark-300 text-white flex items-center justify-center text-xs">3</span>
                <span>Generate</span>
              </div>
              {isAuthenticated && (
                <Link href="/dashboard" className="btn-ghost">Dashboard</Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <h1 className="text-3xl font-bold mb-2">Review & Clarify Requirements</h1>
            <p className="text-dark-500 dark:text-dark-400">
              Answer a few questions to help us generate better questions for you
            </p>
          </motion.div>

          {/* Clarification Progress */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-4 mb-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  readyToGenerate 
                    ? 'bg-accent-500' 
                    : 'bg-primary-500/20'
                }`}>
                  {readyToGenerate ? (
                    <CheckCircle2 className="w-6 h-6 text-white" />
                  ) : (
                    <MessageSquare className="w-6 h-6 text-primary-500" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold">
                    {readyToGenerate ? 'Ready to Generate!' : 'Clarification in Progress'}
                  </h3>
                  <p className="text-sm text-dark-500">
                    {readyToGenerate 
                      ? 'AI has enough context. You can now start generation.'
                      : aiHasFullContext
                        ? 'AI confirms it has full context.'
                        : `Complete ${requiredRounds - roundsCompleted} more round(s) or wait for AI confirmation.`
                    }
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {/* Progress indicators */}
                <div className="flex items-center gap-2">
                  {[...Array(requiredRounds)].map((_, i) => (
                    <div
                      key={i}
                      className={`w-3 h-3 rounded-full transition-colors ${
                        i < roundsCompleted ? 'bg-accent-500' : 'bg-dark-300 dark:bg-dark-600'
                      }`}
                    />
                  ))}
                  <span className="text-sm text-dark-500 ml-2">
                    {roundsCompleted}/{requiredRounds} rounds
                  </span>
                </div>
                {aiHasFullContext && (
                  <span className="badge bg-accent-500/10 text-accent-600 dark:text-accent-400 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    AI Ready
                  </span>
                )}
              </div>
            </div>
          </motion.div>

          {/* Tab Navigation */}
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => setActiveTab('clarify')}
              className={`flex-1 py-3 px-6 rounded-xl font-medium transition-all ${
                activeTab === 'clarify'
                  ? 'bg-primary-500 text-white'
                  : 'bg-white dark:bg-dark-800 border border-dark-200 dark:border-dark-700 hover:border-primary-500'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <MessageSquare className="w-5 h-5" />
                AI Clarification
                {!readyToGenerate && (
                  <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                )}
              </div>
            </button>
            <button
              onClick={() => setActiveTab('configure')}
              className={`flex-1 py-3 px-6 rounded-xl font-medium transition-all ${
                activeTab === 'configure'
                  ? 'bg-primary-500 text-white'
                  : 'bg-white dark:bg-dark-800 border border-dark-200 dark:border-dark-700 hover:border-primary-500'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <FileText className="w-5 h-5" />
                Configure Output
              </div>
            </button>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {activeTab === 'clarify' ? (
                <motion.div
                  key="clarify"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="card overflow-hidden"
                >
                  {/* Chat Area */}
                  <div className="h-[500px] flex flex-col">
                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4">
                      {messages.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="w-16 h-16 mx-auto rounded-full bg-primary-500/10 flex items-center justify-center mb-4">
                            <Sparkles className="w-8 h-8 text-primary-500" />
                          </div>
                          <h3 className="font-semibold mb-2">Starting Clarification...</h3>
                          <p className="text-dark-500 text-sm">AI is preparing questions to understand your needs better.</p>
                        </div>
                      ) : (
                        messages.map((msg: ConversationMessage, idx: number) => (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div className={`flex items-start gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                                msg.role === 'user' 
                                  ? 'bg-primary-500' 
                                  : 'bg-gradient-to-r from-primary-500 to-secondary-500'
                              }`}>
                                {msg.role === 'user' ? (
                                  <span className="text-white text-sm font-bold">U</span>
                                ) : (
                                  <Sparkles className="w-4 h-4 text-white" />
                                )}
                              </div>
                              <div
                                className={`px-4 py-3 rounded-2xl ${
                                  msg.role === 'user'
                                    ? 'bg-primary-500 text-white rounded-tr-md'
                                    : 'bg-dark-100 dark:bg-dark-700 rounded-tl-md'
                                }`}
                              >
                                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                <p className={`text-xs mt-2 ${msg.role === 'user' ? 'text-primary-200' : 'text-dark-400'}`}>
                                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        ))
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Message Input */}
                    <div className="p-4 border-t border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-800/50">
                      <div className="flex gap-3">
                        <input
                          type="text"
                          value={messageInput}
                          onChange={(e) => setMessageInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                          placeholder="Type your response..."
                          className="flex-1 px-4 py-3 bg-white dark:bg-dark-700 border border-dark-200 dark:border-dark-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                        <button
                          onClick={handleSendMessage}
                          disabled={isSending || !messageInput.trim()}
                          className="px-6 py-3 bg-primary-500 text-white rounded-xl hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                        >
                          {isSending ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            <>
                              <Send className="w-5 h-5" />
                              Send
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-dark-400 mt-2 text-center">
                        {readyToGenerate 
                          ? 'You can continue chatting or proceed to configure output settings.'
                          : 'Answer the AI\'s questions to help generate better questions.'}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="configure"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  {/* Requirements Section */}
                  <div className="card p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-primary-500" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold">Requirements</h2>
                        <p className="text-sm text-dark-500">Review and edit as needed</p>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Topic */}
                      <div className="space-y-2">
                        <label className="label flex items-center gap-2">
                          Topic
                          <button 
                            onClick={() => setEditingField(editingField === 'topic' ? null : 'topic')}
                            className="text-primary-500 hover:text-primary-600"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </label>
                        {editingField === 'topic' ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={topic}
                              onChange={(e) => setTopic(e.target.value)}
                              className="input flex-1"
                              autoFocus
                            />
                            <button 
                              onClick={() => setEditingField(null)}
                              className="p-2 bg-primary-500 text-white rounded-lg"
                            >
                              <Check className="w-5 h-5" />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onClick={() => setEditingField('topic')}
                            className="p-3 bg-dark-50 dark:bg-dark-700 rounded-lg cursor-pointer hover:bg-dark-100 dark:hover:bg-dark-600 transition-colors"
                          >
                            {topic || <span className="text-dark-400">Click to add topic</span>}
                          </div>
                        )}
                      </div>

                      {/* Use Case */}
                      <div className="space-y-2">
                        <label className="label flex items-center gap-2">
                          Use Case
                          <button 
                            onClick={() => setEditingField(editingField === 'useCase' ? null : 'useCase')}
                            className="text-primary-500 hover:text-primary-600"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </label>
                        {editingField === 'useCase' ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={useCase}
                              onChange={(e) => setUseCase(e.target.value)}
                              className="input flex-1"
                              autoFocus
                            />
                            <button 
                              onClick={() => setEditingField(null)}
                              className="p-2 bg-primary-500 text-white rounded-lg"
                            >
                              <Check className="w-5 h-5" />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onClick={() => setEditingField('useCase')}
                            className="p-3 bg-dark-50 dark:bg-dark-700 rounded-lg cursor-pointer hover:bg-dark-100 dark:hover:bg-dark-600 transition-colors"
                          >
                            {useCase || <span className="text-dark-400">Click to add use case</span>}
                          </div>
                        )}
                      </div>

                      {/* Difficulty Level */}
                      <div className="md:col-span-2 space-y-3">
                        <label className="label">Difficulty Level</label>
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
                      <div className="md:col-span-2 space-y-3">
                        <label className="label">Question Types</label>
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

                      {/* Topics */}
                      <div className="md:col-span-2 space-y-3">
                        <label className="label">Topics & Concepts</label>
                        <div className="flex flex-wrap gap-2 mb-3">
                          {extractedTopics.map((t, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-500/10 text-primary-600 dark:text-primary-400 rounded-full text-sm"
                            >
                              {t}
                              <button 
                                onClick={() => handleRemoveTopic(t)}
                                className="hover:text-red-500 transition-colors"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </span>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newTopic}
                            onChange={(e) => setNewTopic(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddTopic()}
                            placeholder="Add a topic..."
                            className="input flex-1"
                          />
                          <button 
                            onClick={handleAddTopic}
                            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Additional Instructions */}
                      <div className="md:col-span-2 space-y-2">
                        <label className="label">Additional Instructions</label>
                        <textarea
                          value={additionalInstructions}
                          onChange={(e) => setAdditionalInstructions(e.target.value)}
                          placeholder="Any specific requirements or preferences..."
                          className="textarea min-h-[100px]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Output Format Configuration */}
                  <div className="card p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-xl bg-secondary-500/10 flex items-center justify-center">
                        <Download className="w-5 h-5 text-secondary-500" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold">Output Format</h2>
                        <p className="text-sm text-dark-500">Select your preferred file formats</p>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                      {/* File Formats */}
                      <div className="space-y-3">
                        <label className="label">File Formats</label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {outputFormats.map((format) => (
                            <button
                              key={format.value}
                              onClick={() => handleFormatToggle(format.value)}
                              className={`p-4 rounded-xl border-2 transition-all text-center ${
                                selectedFormats.includes(format.value)
                                  ? 'border-secondary-500 bg-secondary-500/10'
                                  : 'border-dark-200 dark:border-dark-700 hover:border-secondary-300'
                              }`}
                            >
                              <div className="text-2xl mb-1">{format.icon}</div>
                              <div className="font-medium text-sm">{format.label}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Questions Per File */}
                      <div className="space-y-3">
                        <label className="label flex items-center gap-2">
                          Questions Per File
                          <HelpCircle className="w-4 h-4 text-dark-400" />
                        </label>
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
                        <p className="text-sm text-dark-500">
                          {questionsCount > 1 
                            ? `Will generate ${questionsCount} questions total`
                            : 'Will generate 1 question'}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-4 justify-center pt-8"
          >
            <button
              onClick={() => router.back()}
              className="btn-ghost btn-lg"
            >
              <ChevronLeft className="w-5 h-5" />
              Back to Input
            </button>
            <motion.button
              whileHover={{ scale: readyToGenerate ? 1.02 : 1 }}
              whileTap={{ scale: readyToGenerate ? 0.98 : 1 }}
              onClick={handleStartGeneration}
              disabled={!readyToGenerate || isStartingGeneration || selectedTypes.length === 0 || selectedFormats.length === 0}
              className={`btn-lg min-w-[250px] flex items-center justify-center gap-2 ${
                readyToGenerate 
                  ? 'btn-primary' 
                  : 'bg-dark-300 dark:bg-dark-600 text-dark-500 cursor-not-allowed'
              }`}
            >
              {isStartingGeneration ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Starting...
                </>
              ) : !readyToGenerate ? (
                <>
                  <AlertCircle className="w-5 h-5" />
                  Complete Clarification First
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Start Question Generation
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </motion.button>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
