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
  Settings,
  Edit3,
  Plus,
  X,
  Check,
  Loader2,
  ArrowRight,
  Download,
  HelpCircle
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchGeneration, updateRequirements, sendMessage, fetchConversation, startGeneration } from '@/store/slices/generationSlice';
import { checkAuth } from '@/store/slices/authSlice';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { ConversationMessage, DifficultyLevel, OutputFormat, QuestionType } from '@/types';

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
  const { currentGeneration, conversation, isLoading } = useAppSelector((state) => state.generation);
  
  // UI State
  const [chatOpen, setChatOpen] = useState(true);
  const [messageInput, setMessageInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  
  // Requirements State (editable)
  const [topic, setTopic] = useState('');
  const [useCase, setUseCase] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('auto');
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(['mcq', 'short_answer']);
  const [questionsCount, setQuestionsCount] = useState(10);
  const [selectedFormats, setSelectedFormats] = useState<OutputFormat[]>(['pdf']);
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [extractedTopics, setExtractedTopics] = useState<string[]>([]);
  const [newTopic, setNewTopic] = useState('');
  
  // Editing states
  const [editingField, setEditingField] = useState<string | null>(null);

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  useEffect(() => {
    if (id) {
      dispatch(fetchGeneration(id));
      dispatch(fetchConversation(id));
    }
  }, [dispatch, id]);

  // Initialize form with generation data
  useEffect(() => {
    if (currentGeneration) {
      setTopic(currentGeneration.requirements?.topic || '');
      setUseCase(currentGeneration.requirements?.useCase || '');
      setDifficulty(currentGeneration.requirements?.difficultyLevel || 'auto');
      setSelectedTypes(currentGeneration.requirements?.questionTypes || ['mcq', 'short_answer']);
      setQuestionsCount(currentGeneration.requirements?.questionsPerFile || 10);
      setSelectedFormats(currentGeneration.requirements?.outputFormats || ['pdf']);
      setAdditionalInstructions(currentGeneration.requirements?.additionalInstructions || '');
      setExtractedTopics(currentGeneration.extractedTopics || []);
    }
  }, [currentGeneration]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages]);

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

  const handleRemoveTopic = (topic: string) => {
    setExtractedTopics(extractedTopics.filter(t => t !== topic));
  };

  const handleSaveAndContinue = async () => {
    if (selectedTypes.length === 0) {
      toast.error('Please select at least one question type');
      return;
    }
    if (selectedFormats.length === 0) {
      toast.error('Please select at least one output format');
      return;
    }

    try {
      // First, save the requirements
      await dispatch(updateRequirements({
        id,
        requirements: {
          topic,
          useCase,
          difficultyLevel: difficulty,
          questionTypes: selectedTypes,
          questionsPerFile: questionsCount,
          outputFormats: selectedFormats,
          additionalInstructions,
        },
      })).unwrap();
      
      // Then, start the generation process
      await dispatch(startGeneration(id)).unwrap();
      
      toast.success('Generation started! Tracking progress...');
      router.push(`/generate/${id}/progress`);
    } catch (error) {
      toast.error('Failed to start generation');
      console.error('Generation error:', error);
    }
  };

  const messages = conversation?.messages || [];

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900 flex">
      {/* AI Conversation Panel (Sidebar) */}
      <AnimatePresence>
        {chatOpen && (
          <motion.aside
            initial={{ x: -400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -400, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="w-96 bg-white dark:bg-dark-800 border-r border-dark-200 dark:border-dark-700 flex flex-col h-screen fixed left-0 top-0 z-20"
          >
            {/* Chat Header */}
            <div className="p-4 border-b border-dark-200 dark:border-dark-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-primary-500 to-secondary-500 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold">AI Assistant</h3>
                  <p className="text-xs text-dark-500">Helping clarify requirements</p>
                </div>
              </div>
              <button 
                onClick={() => setChatOpen(false)}
                className="p-2 hover:bg-dark-100 dark:hover:bg-dark-700 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="w-12 h-12 mx-auto text-dark-400 mb-3" />
                  <p className="text-dark-500 text-sm">No messages yet.</p>
                  <p className="text-dark-400 text-xs mt-1">Ask questions about your content or requirements.</p>
                </div>
              ) : (
                messages.map((msg: ConversationMessage, idx: number) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] px-4 py-3 rounded-2xl ${
                        msg.role === 'user'
                          ? 'bg-primary-500 text-white rounded-br-md'
                          : 'bg-dark-100 dark:bg-dark-700 rounded-bl-md'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                      <p className={`text-xs mt-1 ${msg.role === 'user' ? 'text-primary-200' : 'text-dark-400'}`}>
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </motion.div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-dark-200 dark:border-dark-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                  placeholder="Ask about requirements..."
                  className="flex-1 px-4 py-3 bg-dark-50 dark:bg-dark-700 border border-dark-200 dark:border-dark-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={isSending || !messageInput.trim()}
                  className="px-4 py-3 bg-primary-500 text-white rounded-xl hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSending ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Toggle Chat Button (when closed) */}
      {!chatOpen && (
        <button
          onClick={() => setChatOpen(true)}
          className="fixed left-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-primary-500 text-white rounded-full shadow-lg hover:bg-primary-600 transition-colors"
        >
          <MessageSquare className="w-6 h-6" />
        </button>
      )}

      {/* Main Content */}
      <div className={`flex-1 transition-all duration-300 ${chatOpen ? 'ml-96' : 'ml-0'}`}>
        {/* Header */}
        <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800 sticky top-0 z-10">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-primary-500" />
                <span className="text-xl font-bold gradient-text">Questionify</span>
              </Link>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm text-dark-500">
                  <span className="w-6 h-6 rounded-full bg-primary-500 text-white flex items-center justify-center text-xs font-bold">1</span>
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
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto"
          >
            {/* Page Header */}
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold mb-2">Review & Refine Requirements</h1>
              <p className="text-dark-500 dark:text-dark-400">
                Review the extracted requirements and configure output settings
              </p>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              </div>
            ) : (
              <div className="space-y-6">
                {/* Extracted Requirements Section */}
                <div className="card p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-primary-500" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold">Extracted Requirements</h2>
                      <p className="text-sm text-dark-500">Click any field to edit</p>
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

                    {/* Extracted Topics/Concepts */}
                    <div className="md:col-span-2 space-y-3">
                      <label className="label">Topics & Concepts Identified</label>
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
                        {extractedTopics.length === 0 && (
                          <span className="text-dark-400 text-sm">No topics extracted yet</span>
                        )}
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
                      <h2 className="text-xl font-semibold">Output Format Configuration</h2>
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
                        value={questionsCount}
                        onChange={(e) => setQuestionsCount(Math.max(1, Math.min(100, parseInt(e.target.value) || 1)))}
                        min={1}
                        max={100}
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

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                  <button
                    onClick={() => router.back()}
                    className="btn-ghost btn-lg"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Back to Input
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSaveAndContinue}
                    disabled={isLoading || selectedTypes.length === 0 || selectedFormats.length === 0}
                    className="btn-primary btn-lg min-w-[200px] disabled:opacity-50"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        Start Generation
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
