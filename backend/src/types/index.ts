// ===========================================
// User Types
// ===========================================
export interface IUser {
  _id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserCreate {
  email: string;
  name: string;
  password: string;
}

export interface IUserLogin {
  email: string;
  password: string;
}

export interface IUserResponse {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

// ===========================================
// Generation Types
// ===========================================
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

export interface IRequirements {
  topic: string;
  useCase: string;
  difficultyLevel: DifficultyLevel;
  outputFormats: OutputFormat[];
  questionsPerFile: number;
  questionTypes?: QuestionType[];
  additionalInstructions?: string;
}

export interface IGeneration {
  _id: string;
  userId: string;
  status: GenerationStatus;
  sourceContent: string;
  requirements: IRequirements;
  extractedTopics: string[];
  progress: number;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IGenerationCreate {
  sourceContent: string;
  requirements: Partial<IRequirements>;
}

export interface IGenerationUpdate {
  requirements?: Partial<IRequirements>;
  status?: GenerationStatus;
  progress?: number;
  errorMessage?: string;
}

// ===========================================
// Question Types
// ===========================================
export interface IQuestionOption {
  text: string;
  isCorrect: boolean;
}

export interface IQuestion {
  _id: string;
  generationId: string;
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  concept: string;
  explanation?: string;
  options?: IQuestionOption[];
  correctAnswer?: string;
  isEdited: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IQuestionCreate {
  generationId: string;
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  concept: string;
  explanation?: string;
  options?: IQuestionOption[];
  correctAnswer?: string;
  order: number;
}

export interface IQuestionUpdate {
  content?: string;
  type?: QuestionType;
  difficulty?: DifficultyLevel;
  explanation?: string;
  options?: IQuestionOption[];
  correctAnswer?: string;
  isEdited?: boolean;
}

// ===========================================
// Conversation Types
// ===========================================
export type MessageRole = 'user' | 'assistant' | 'system';

export interface IConversationMessage {
  role: MessageRole;
  content: string;
  timestamp: Date;
}

export interface IConversation {
  _id: string;
  generationId: string;
  messages: IConversationMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IConversationMessageCreate {
  role: MessageRole;
  content: string;
}

// ===========================================
// Research Types
// ===========================================
export interface IResearchResult {
  query: string;
  source: string;
  title: string;
  snippet: string;
  url: string;
  retrievedAt: Date;
}

export interface IResearchData {
  generationId: string;
  results: IResearchResult[];
  analyzedPatterns: string[];
  existingQuestions: string[];
  createdAt: Date;
}

// ===========================================
// File Generation Types
// ===========================================
export interface IGeneratedFile {
  _id: string;
  generationId: string;
  format: OutputFormat;
  fileName: string;
  fileSize: number;
  s3Key: string;
  downloadUrl?: string;
  urlExpiresAt?: Date;
  createdAt: Date;
}

// ===========================================
// API Response Types
// ===========================================
export interface IApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface IPaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ===========================================
// LLM Types
// ===========================================
export interface ILLMOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stopSequences?: string[];
}

export interface ILLMResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model: string;
  finishReason?: string;
}

// ===========================================
// Search Types
// ===========================================
export interface ISearchResult {
  title: string;
  link: string;
  snippet: string;
  position: number;
}

export interface ISearchResponse {
  query: string;
  results: ISearchResult[];
  totalResults?: number;
}

// ===========================================
// Job Types
// ===========================================
export type JobType = 'generation' | 'file_generation' | 'research';

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface IJob {
  id: string;
  type: JobType;
  status: JobStatus;
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: string;
  attempts: number;
  maxAttempts: number;
  createdAt: Date;
  updatedAt: Date;
}
