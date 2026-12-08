import mongoose, { Schema, Document } from 'mongoose';

// ===========================================
// Request Tracking Status Types
// ===========================================
export type RequestStatus = 
  | 'pending'      // Initial state
  | 'clarifying'   // User is providing clarification
  | 'researching'  // Research Agent is working
  | 'generating'   // Question Generation Agent is working
  | 'reviewing'    // Questions are being evaluated by Judge
  | 'complete'     // All questions approved
  | 'failed'       // Request failed
  | 'partial';     // Some questions approved, others stuck

export type StageStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

// ===========================================
// Stage Tracking Interfaces
// ===========================================
export interface IClarificationStage {
  status: StageStatus;
  conversationId?: string;
  messageCount: number;
  contextConfirmed: boolean;
  startedAt?: Date;
  completedAt?: Date;
}

export interface IResearchStage {
  status: StageStatus;
  searchQueries: string[];
  sourcesFound: number;
  startedAt?: Date;
  completedAt?: Date;
  researchDataRef?: string;  // Reference to stored research data
}

export interface IGenerationStage {
  status: StageStatus;
  totalExpected: number;
  generated: number;
  sentToJudge: number;
  startedAt?: Date;
  completedAt?: Date;
}

export interface IReviewStage {
  status: StageStatus;
  totalReceived: number;
  approved: number;
  rejected: number;
  averageAttempts: number;
  startedAt?: Date;
  completedAt?: Date;
}

// ===========================================
// Clarification Data Storage
// ===========================================
export interface IClarificationMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

export interface IStoredClarificationData {
  conversationId: string;
  messages: IClarificationMessage[];
  extractedRequirements: string;
  contextConfirmed: boolean;
}

// ===========================================
// User Requirements Storage
// ===========================================
export interface IStoredUserRequirements {
  topic: string;
  useCase: string;
  difficultyLevel: 'easy' | 'medium' | 'hard' | 'auto';
  outputFormats: Array<'pdf' | 'docx' | 'json' | 'csv' | 'txt'>;
  questionsPerFile: number;
  questionTypes: Array<'mcq' | 'short_answer' | 'long_answer' | 'true_false' | 'fill_blank'>;
  additionalInstructions?: string;
}

// ===========================================
// Request Tracking Document Interface
// ===========================================
export interface IRequestTrackingDocument extends Document {
  _id: mongoose.Types.ObjectId;
  requestId: string;               // UUID for cross-system tracking
  userId: mongoose.Types.ObjectId;
  generationId: mongoose.Types.ObjectId;
  status: RequestStatus;
  
  // Progress metrics
  totalQuestions: number;
  approvedQuestions: number;
  rejectedQuestions: number;
  stuckQuestions: number;          // Questions at max attempts
  countedEvents: string[];         // Judge/stuck events already counted, so a redelivered message is not counted twice
  
  // Stage tracking
  stages: {
    clarification: IClarificationStage;
    research: IResearchStage;
    generation: IGenerationStage;
    review: IReviewStage;
  };
  
  // Stored data for agents
  clarificationData: IStoredClarificationData;
  userRequirements: IStoredUserRequirements;
  
  // Source content preview (truncated for message passing)
  sourceContentPreview: string;
  
  // Topics extracted
  topics: string[];
  
  // Error tracking
  lastError?: string;
  errorCount: number;
  
  createdAt: Date;
  updatedAt: Date;
}

// ===========================================
// Embedded Schemas
// ===========================================
const clarificationMessageSchema = new Schema(
  {
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const clarificationDataSchema = new Schema(
  {
    conversationId: { type: String, required: true },
    messages: [clarificationMessageSchema],
    extractedRequirements: { type: String },
    contextConfirmed: { type: Boolean, default: false },
  },
  { _id: false }
);

const userRequirementsSchema = new Schema(
  {
    topic: { type: String, required: true },
    useCase: { type: String, required: true },
    difficultyLevel: { 
      type: String, 
      enum: ['easy', 'medium', 'hard', 'auto'],
      default: 'auto' 
    },
    outputFormats: [{ 
      type: String, 
      enum: ['pdf', 'docx', 'json', 'csv', 'txt'] 
    }],
    questionsPerFile: { type: Number, default: 10, min: 1, max: 100 },
    questionTypes: [{ 
      type: String, 
      enum: ['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'] 
    }],
    additionalInstructions: { type: String },
  },
  { _id: false }
);

const clarificationStageSchema = new Schema(
  {
    status: { type: String, enum: ['pending', 'in_progress', 'completed', 'failed'], default: 'pending' },
    conversationId: { type: String },
    messageCount: { type: Number, default: 0 },
    contextConfirmed: { type: Boolean, default: false },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { _id: false }
);

const researchStageSchema = new Schema(
  {
    status: { type: String, enum: ['pending', 'in_progress', 'completed', 'failed'], default: 'pending' },
    searchQueries: [{ type: String }],
    sourcesFound: { type: Number, default: 0 },
    startedAt: { type: Date },
    completedAt: { type: Date },
    researchDataRef: { type: String },
  },
  { _id: false }
);

const generationStageSchema = new Schema(
  {
    status: { type: String, enum: ['pending', 'in_progress', 'completed', 'failed'], default: 'pending' },
    totalExpected: { type: Number, default: 0 },
    generated: { type: Number, default: 0 },
    sentToJudge: { type: Number, default: 0 },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { _id: false }
);

const reviewStageSchema = new Schema(
  {
    status: { type: String, enum: ['pending', 'in_progress', 'completed', 'failed'], default: 'pending' },
    totalReceived: { type: Number, default: 0 },
    approved: { type: Number, default: 0 },
    rejected: { type: Number, default: 0 },
    averageAttempts: { type: Number, default: 1 },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { _id: false }
);

const stagesSchema = new Schema(
  {
    clarification: { type: clarificationStageSchema, default: () => ({}) },
    research: { type: researchStageSchema, default: () => ({}) },
    generation: { type: generationStageSchema, default: () => ({}) },
    review: { type: reviewStageSchema, default: () => ({}) },
  },
  { _id: false }
);

// ===========================================
// Request Tracking Schema
// ===========================================
const requestTrackingSchema = new Schema<IRequestTrackingDocument>(
  {
    requestId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    generationId: {
      type: Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'clarifying', 'researching', 'generating', 'reviewing', 'complete', 'failed', 'partial'],
      default: 'pending',
      index: true,
    },
    totalQuestions: {
      type: Number,
      default: 0,
      min: 0,
    },
    approvedQuestions: {
      type: Number,
      default: 0,
      min: 0,
    },
    rejectedQuestions: {
      type: Number,
      default: 0,
      min: 0,
    },
    stuckQuestions: {
      type: Number,
      default: 0,
      min: 0,
    },
    countedEvents: {
      type: [String],
      default: [],
    },
    stages: {
      type: stagesSchema,
      default: () => ({}),
    },
    clarificationData: {
      type: clarificationDataSchema,
    },
    userRequirements: {
      type: userRequirementsSchema,
    },
    sourceContentPreview: {
      type: String,
      maxlength: 5000,
    },
    topics: [{
      type: String,
    }],
    lastError: {
      type: String,
    },
    errorCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_: unknown, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        ret.userId = String(ret.userId);
        ret.generationId = String(ret.generationId);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ===========================================
// Indexes
// ===========================================
requestTrackingSchema.index({ userId: 1, createdAt: -1 });
requestTrackingSchema.index({ status: 1, createdAt: -1 });
requestTrackingSchema.index({ generationId: 1 });
requestTrackingSchema.index({ userId: 1, status: 1 });

// ===========================================
// Instance Methods
// ===========================================
requestTrackingSchema.methods.getProgress = function(): number {
  if (this.totalQuestions === 0) return 0;
  return Math.round((this.approvedQuestions / this.totalQuestions) * 100);
};

requestTrackingSchema.methods.isComplete = function(): boolean {
  return this.status === 'complete' || 
    (this.approvedQuestions > 0 && this.approvedQuestions === this.totalQuestions);
};

export const RequestTracking = mongoose.model<IRequestTrackingDocument>('RequestTracking', requestTrackingSchema);
export default RequestTracking;
