/**
 * Generation Model - Mongoose Schema
 * 
 * Tracks the complete lifecycle of a question generation workflow,
 * from requirements gathering through research to final output.
 * This is the central model for the agentic question generation pipeline.
 */

import mongoose, { Schema, Document, Types } from 'mongoose';

// ============================================
// Type Definitions
// ============================================

export type GenerationStatus = 
  | 'requirements_gathering'
  | 'researching'
  | 'generating'
  | 'reviewing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface IGenerationInput {
  sourceText?: string;
  sourceUrls?: string[];
  uploadedFiles?: Array<{
    fileId: string;
    fileName: string;
    fileType: string;
    fileSize: number;
  }>;
  extractedTopics: string[];
  userRequirements: string;
}

export interface IGenerationChat {
  conversationId?: Types.ObjectId;
  clarificationComplete: boolean;
  totalMessages: number;
}

export interface IRefinedRequirements {
  topics: Array<{
    name: string;
    weight: number;
    subtopics: string[];
  }>;
  exportFormats: string[];
  questionTypes: Array<{
    type: string;
    count: number;
  }>;
  difficultyDistribution: {
    easy: number;
    medium: number;
    hard: number;
  };
  qualityThresholds: {
    minimumUniqueness: number;
    minimumRelevance: number;
    minimumClarity: number;
  };
  targetAudience?: string;
  bloomLevelDistribution?: Record<string, number>;
}

export interface IResearchQuery {
  query: string;
  provider: string;
  executedAt: Date;
  resultCount: number;
}

export interface IResearchSource {
  url: string;
  title: string;
  relevanceScore: number;
  extractedAt: Date;
  contentSummary?: string;
}

export interface IExistingQuestion {
  questionText: string;
  source: string;
  similarity: number;
  detectedAt: Date;
}

export interface IGenerationResearch {
  queries: IResearchQuery[];
  sources: IResearchSource[];
  existingQuestions: IExistingQuestion[];
  researchCompletedAt?: Date;
}

export interface IGenerationProgress {
  stage: string;
  percentage: number;
  message: string;
  subTasks?: Array<{
    name: string;
    status: 'pending' | 'in_progress' | 'completed' | 'failed';
  }>;
  updatedAt: Date;
}

export interface IGenerationError {
  message: string;
  code?: string;
  stack?: string;
  retryable: boolean;
  occurredAt: Date;
}

export interface IGeneration {
  userId: Types.ObjectId;
  status: GenerationStatus;
  input: IGenerationInput;
  chat: IGenerationChat;
  refinedRequirements?: IRefinedRequirements;
  research: IGenerationResearch;
  questions: Types.ObjectId[];
  jobId?: string;
  progress: IGenerationProgress;
  error?: IGenerationError;
  completedAt?: Date;
  totalQuestionsRequested: number;
  totalQuestionsGenerated: number;
  processingTimeMs?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IGenerationDocument extends IGeneration, Document {
  _id: Types.ObjectId;
  updateProgress(stage: string, percentage: number, message: string): Promise<void>;
  markCompleted(): Promise<void>;
  markFailed(error: Error): Promise<void>;
}

// ============================================
// Sub-Schemas
// ============================================

const uploadedFileSchema = new Schema(
  {
    fileId: { type: String, required: true },
    fileName: { type: String, required: true },
    fileType: { type: String, required: true },
    fileSize: { type: Number, required: true },
  },
  { _id: false }
);

const generationInputSchema = new Schema<IGenerationInput>(
  {
    sourceText: {
      type: String,
      maxlength: 100000, // ~100KB of text
    },
    sourceUrls: [{
      type: String,
      trim: true,
    }],
    uploadedFiles: [uploadedFileSchema],
    extractedTopics: [{
      type: String,
      trim: true,
    }],
    userRequirements: {
      type: String,
      maxlength: 10000,
    },
  },
  { _id: false }
);

const generationChatSchema = new Schema<IGenerationChat>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
    },
    clarificationComplete: {
      type: Boolean,
      default: false,
    },
    totalMessages: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const topicSchema = new Schema(
  {
    name: { type: String, required: true },
    weight: { type: Number, default: 1, min: 0, max: 100 },
    subtopics: [{ type: String }],
  },
  { _id: false }
);

const questionTypeDistSchema = new Schema(
  {
    type: { type: String, required: true },
    count: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const refinedRequirementsSchema = new Schema<IRefinedRequirements>(
  {
    topics: [topicSchema],
    exportFormats: [{
      type: String,
      enum: ['json', 'csv', 'pdf', 'docx', 'moodle', 'canvas', 'qti', 'gift'],
    }],
    questionTypes: [questionTypeDistSchema],
    difficultyDistribution: {
      easy: { type: Number, default: 0.33 },
      medium: { type: Number, default: 0.34 },
      hard: { type: Number, default: 0.33 },
    },
    qualityThresholds: {
      minimumUniqueness: { type: Number, default: 0.8, min: 0, max: 1 },
      minimumRelevance: { type: Number, default: 0.7, min: 0, max: 1 },
      minimumClarity: { type: Number, default: 0.7, min: 0, max: 1 },
    },
    targetAudience: { type: String },
    bloomLevelDistribution: {
      type: Map,
      of: Number,
    },
  },
  { _id: false }
);

const researchQuerySchema = new Schema<IResearchQuery>(
  {
    query: { type: String, required: true },
    provider: { type: String, required: true },
    executedAt: { type: Date, default: Date.now },
    resultCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const researchSourceSchema = new Schema<IResearchSource>(
  {
    url: { type: String, required: true },
    title: { type: String },
    relevanceScore: { type: Number, min: 0, max: 1 },
    extractedAt: { type: Date, default: Date.now },
    contentSummary: { type: String, maxlength: 1000 },
  },
  { _id: false }
);

const existingQuestionSchema = new Schema<IExistingQuestion>(
  {
    questionText: { type: String, required: true },
    source: { type: String },
    similarity: { type: Number, min: 0, max: 1 },
    detectedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const generationResearchSchema = new Schema<IGenerationResearch>(
  {
    queries: [researchQuerySchema],
    sources: [researchSourceSchema],
    existingQuestions: [existingQuestionSchema],
    researchCompletedAt: { type: Date },
  },
  { _id: false }
);

const subTaskSchema = new Schema(
  {
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'failed'],
      default: 'pending',
    },
  },
  { _id: false }
);

const generationProgressSchema = new Schema<IGenerationProgress>(
  {
    stage: {
      type: String,
      default: 'initializing',
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    message: {
      type: String,
      default: 'Initializing generation...',
    },
    subTasks: [subTaskSchema],
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const generationErrorSchema = new Schema<IGenerationError>(
  {
    message: { type: String, required: true },
    code: { type: String },
    stack: { type: String, select: false },
    retryable: { type: Boolean, default: false },
    occurredAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

// ============================================
// Main Generation Schema
// ============================================

const generationSchema = new Schema<IGenerationDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        'requirements_gathering',
        'researching',
        'generating',
        'reviewing',
        'completed',
        'failed',
        'cancelled',
      ],
      default: 'requirements_gathering',
      index: true,
    },
    input: {
      type: generationInputSchema,
      required: true,
      default: () => ({ extractedTopics: [], userRequirements: '' }),
    },
    chat: {
      type: generationChatSchema,
      default: () => ({ clarificationComplete: false, totalMessages: 0 }),
    },
    refinedRequirements: refinedRequirementsSchema,
    research: {
      type: generationResearchSchema,
      default: () => ({ queries: [], sources: [], existingQuestions: [] }),
    },
    questions: [{
      type: Schema.Types.ObjectId,
      ref: 'Question',
    }],
    jobId: {
      type: String,
      sparse: true,
      index: true,
    },
    progress: {
      type: generationProgressSchema,
      default: () => ({}),
    },
    error: generationErrorSchema,
    completedAt: {
      type: Date,
    },
    totalQuestionsRequested: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalQuestionsGenerated: {
      type: Number,
      default: 0,
      min: 0,
    },
    processingTimeMs: {
      type: Number,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc: Document, ret: Record<string, unknown>) => {
        ret.id = (ret._id as { toString(): string }).toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
    },
  }
);

// ============================================
// Indexes
// ============================================

// Compound index for user's generation history
generationSchema.index({ userId: 1, createdAt: -1 });

// Compound index for status-based queries with time ordering
generationSchema.index({ status: 1, createdAt: -1 });

// Job ID for background processing lookups
generationSchema.index({ jobId: 1 }, { sparse: true });

// Active generations (not completed/failed) for monitoring
generationSchema.index(
  { status: 1, updatedAt: 1 },
  { 
    partialFilterExpression: { 
      status: { $nin: ['completed', 'failed', 'cancelled'] } 
    } 
  }
);

// Text search on user requirements and topics
generationSchema.index({ 
  'input.userRequirements': 'text',
  'input.extractedTopics': 'text' 
});

// ============================================
// Instance Methods
// ============================================

/**
 * Update generation progress
 */
generationSchema.methods.updateProgress = async function (
  stage: string, 
  percentage: number, 
  message: string
): Promise<void> {
  this.progress.stage = stage;
  this.progress.percentage = percentage;
  this.progress.message = message;
  this.progress.updatedAt = new Date();
  await this.save();
};

/**
 * Mark generation as completed
 */
generationSchema.methods.markCompleted = async function (): Promise<void> {
  this.status = 'completed';
  this.completedAt = new Date();
  this.progress.stage = 'completed';
  this.progress.percentage = 100;
  this.progress.message = 'Generation completed successfully';
  this.progress.updatedAt = new Date();
  
  // Calculate processing time
  this.processingTimeMs = this.completedAt.getTime() - this.createdAt.getTime();
  this.totalQuestionsGenerated = this.questions.length;
  
  await this.save();
};

/**
 * Mark generation as failed
 */
generationSchema.methods.markFailed = async function (error: Error): Promise<void> {
  this.status = 'failed';
  this.error = {
    message: error.message,
    stack: error.stack,
    retryable: false,
    occurredAt: new Date(),
  };
  this.progress.stage = 'failed';
  this.progress.message = `Failed: ${error.message}`;
  this.progress.updatedAt = new Date();
  
  await this.save();
};

// ============================================
// Virtuals
// ============================================

generationSchema.virtual('conversation', {
  ref: 'Conversation',
  localField: 'chat.conversationId',
  foreignField: '_id',
  justOne: true,
});

generationSchema.virtual('questionDocs', {
  ref: 'Question',
  localField: 'questions',
  foreignField: '_id',
});

// ============================================
// Static Methods
// ============================================

generationSchema.statics.findActiveByUser = function (userId: Types.ObjectId) {
  return this.find({
    userId,
    status: { $nin: ['completed', 'failed', 'cancelled'] },
  }).sort({ createdAt: -1 });
};

generationSchema.statics.findRecentByUser = function (
  userId: Types.ObjectId,
  limit = 10
) {
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit);
};

// ============================================
// Export Model
// ============================================

export const GenerationModel = mongoose.model<IGenerationDocument>(
  'Generation',
  generationSchema
);
