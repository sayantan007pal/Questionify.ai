// User types
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

// Auth types
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  name: string;
  password: string;
}

// Generation types
export type GenerationStatus = 
  | 'pending'
  | 'clarifying'
  | 'researching'
  | 'generating'
  | 'completed'
  | 'failed';

export type QuestionType = 
  | 'mcq'
  | 'short_answer'
  | 'long_answer'
  | 'true_false'
  | 'fill_blank';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'auto';

export type OutputFormat = 'pdf' | 'docx' | 'json' | 'csv' | 'txt';

export interface Requirements {
  topic: string;
  useCase: string;
  difficultyLevel: DifficultyLevel;
  outputFormats: OutputFormat[];
  questionsPerFile: number;
  questionTypes: QuestionType[];
  additionalInstructions?: string;
}

// Question generation statistics for real-time progress tracking
export interface QuestionStats {
  total: number;
  approved: number;
  generating: number;
  reviewing: number;
  rejected: number;
  pending: number;
}

export interface Generation {
  id: string;
  userId: string;
  status: GenerationStatus;
  sourceContent: string;
  requirements: Requirements;
  extractedTopics: string[];
  progress: number;
  errorMessage?: string;
  questionStats?: QuestionStats;
  questionCategory?: 'educational' | 'coding';
  createdAt: string;
  updatedAt: string;
}

export interface GenerationState {
  currentGeneration: Generation | null;
  generations: Generation[];
  isLoading: boolean;
  error: string | null;
}

// Question types
export interface QuestionOption {
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  generationId: string;
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  concept: string;
  explanation?: string;
  options?: QuestionOption[];
  correctAnswer?: string;
  isEdited: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
  status?: string;
}

export interface QuestionsState {
  questions: Question[];
  selectedQuestion: Question | null;
  isLoading: boolean;
  error: string | null;
}

// Conversation types
export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ClarificationStatus {
  roundsCompleted: number;
  aiHasFullContext: boolean;
  lastCheckedAt?: string;
}

export interface Conversation {
  id: string;
  generationId: string;
  messages: ConversationMessage[];
  clarificationStatus: ClarificationStatus;
  createdAt: string;
  updatedAt: string;
}

// File types
export interface GeneratedFile {
  id: string;
  generationId: string;
  format: OutputFormat;
  fileName: string;
  fileSize: number;
  downloadUrl?: string;
  expiresAt?: string;
  createdAt: string;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// UI State types
export interface UIState {
  sidebarOpen: boolean;
  chatPanelOpen: boolean;
  theme: 'light' | 'dark' | 'system';
}

// ===========================================
// V2 Multi-Agent Types
// ===========================================

// V2 Question status for multi-agent pipeline
export type V2QuestionStatus = 
  | 'pending'
  | 'generating'
  | 'reviewing'
  | 'approved'
  | 'rejected'
  | 'user_editing'
  | 'regenerating';

// V2 Request status
export type V2RequestStatus = 
  | 'pending'
  | 'clarifying'
  | 'researching'
  | 'generating'
  | 'reviewing'
  | 'complete'
  | 'failed'
  | 'partial';

// Stage status
export type StageStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

// Pipeline stage tracking
export interface PipelineStage {
  status: StageStatus;
  startedAt?: string;
  completedAt?: string;
}

export interface ClarificationStage extends PipelineStage {
  conversationId?: string;
  messageCount: number;
  contextConfirmed: boolean;
}

export interface ResearchStage extends PipelineStage {
  searchQueries: string[];
  sourcesFound: number;
}

export interface GenerationStage extends PipelineStage {
  totalExpected: number;
  generated: number;
  sentToJudge: number;
}

export interface ReviewStage extends PipelineStage {
  totalReceived: number;
  approved: number;
  rejected: number;
  averageAttempts: number;
}

// Request tracking for V2 multi-agent
export interface RequestTracking {
  requestId: string;
  status: V2RequestStatus;
  progress: number;
  totalQuestions: number;
  approvedQuestions: number;
  rejectedQuestions: number;
  stuckQuestions: number;
  stages: {
    clarification: ClarificationStage;
    research: ResearchStage;
    generation: GenerationStage;
    review: ReviewStage;
  };
}

// Quality score from Judge
export interface QualityScore {
  requirementsAlignment: number;
  researchAccuracy: number;
  difficultyMatch: number;
  uniqueness: number;
  clarityGrammar: number;
  industryStandardsComparison: number;
  overallScore: number;
}

// Evaluation history entry
export interface EvaluationHistoryEntry {
  attemptNumber: number;
  judgeDecision: 'approved' | 'rejected';
  qualityScore: QualityScore;
  feedback?: {
    issues: Array<{
      category: string;
      description: string;
      severity: 'low' | 'medium' | 'high';
    }>;
    requiredChanges: string[];
    suggestions: string[];
  };
  evaluatedAt: string;
}

// User edit entry
export interface UserEditEntry {
  editedBy?: string;
  previousContent: string;
  newContent: string;
  editReason?: string;
  editedAt: string;
}

// V2 Question with multi-agent tracking
export interface V2Question extends Question {
  questionId: string;
  requestId?: string;
  status: V2QuestionStatus;
  currentVersion: number;
  evaluationHistory: EvaluationHistoryEntry[];
  userEdits: UserEditEntry[];
}

// ===========================================
// V3 Coding Question Types
// ===========================================

export type CodingDifficulty = 'Easy' | 'Medium' | 'Hard';
export type ExperienceLevel = 'junior' | 'mid' | 'senior' | 'lead';
export type CodingLanguage = 'python' | 'javascript' | 'java' | 'cpp' | 'c';

export interface JDRequirements {
  companies: string[];
  targetRole: string;
  experienceLevel: ExperienceLevel;
  requiredSkills: string[];
  preferredLanguages: string[];
  problemDomains: string[];
  difficultyLevel: CodingDifficulty | 'auto';
  questionsCount: number;
}

export interface TestCase {
  id: number;
  input: string;
  expectedOutput: string;
  description?: string;
  original_input?: string;
  original_output?: string;
}

export interface LanguageCode {
  c: string;
  cpp: string;
  java: string;
  javascript: string;
  python: string;
}

export interface CodingJudgeScore {
  jdAlignment: number;
  uniqueness: number;
  problemClarity: number;
  testCaseQuality: number;
  solutionCorrectness: number;
  difficultyMatch: number;
  overallScore: number;
}

export type CodingQuestionStatus =
  | 'pending'
  | 'jd_analyzing'
  | 'researching'
  | 'generating'
  | 'reviewing'
  | 'executing'
  | 'approved'
  | 'rejected'
  | 'regenerating';

export interface CodingQuestion {
  id: string;
  generationId: string;
  questionId: string;
  status: CodingQuestionStatus;
  currentVersion: number;
  question_id: string;
  title: string;
  difficulty: CodingDifficulty;
  slug: string;
  topic_tags: string[];
  content: string;
  constraints: string[];
  testCases: TestCase[];
  starterCode: LanguageCode;
  solutionCode: LanguageCode;
  inputFormat: string;
  outputFormat: string;
  order: number;
  evaluationHistory: Array<{
    attemptNumber: number;
    judgeDecision: 'approved' | 'rejected';
    judgeScore: CodingJudgeScore;
    feedback?: {
      issues: Array<{
        category: string;
        description: string;
        severity: 'low' | 'medium' | 'high';
      }>;
      requiredChanges: string[];
      suggestions: string[];
    };
    evaluatedAt: string;
    executionResults?: CodeExecutionResult[];
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface CodeExecutionResult {
  language: string;
  status: 'accepted' | 'wrong_answer' | 'runtime_error' | 'compilation_error' | 'time_limit_exceeded' | 'skipped' | 'pending';
  actualOutput?: string;
  expectedOutput?: string;
  error?: string;
  executionTimeMs?: number;
}

export interface V3QuestionStats {
  total: number;
  approved: number;
  reviewing: number;
  executing: number;
  rejected: number;
  regenerating: number;
  generating: number;
  pending: number;
}

export interface V3GenerationStatus {
  generationId: string;
  status: string;
  progress: number;
  questionCategory: 'coding' | 'educational';
  questionStats: V3QuestionStats;
  tracking: {
    requestId: string;
    status: string;
    totalQuestions: number;
    approvedQuestions: number;
    stages: {
      clarification: { status: string };
      research: { status: string };
      generation: { status: string; totalExpected?: number; generated?: number };
      review: { status: string; approved?: number; rejected?: number };
    };
  } | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AgentHealth {
  status: 'active' | 'inactive';
  metrics: {
    messagesProcessed: number;
    successCount: number;
    failureCount: number;
    averageProcessingTime: number;
    lastProcessed?: string;
  };
}

export interface AgentHealthStatus {
  researchAgent: AgentHealth;
  questionGenerationAgent: AgentHealth;
  judgeAgent: AgentHealth;
  feedbackWorker: AgentHealth;
}

