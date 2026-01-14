/**
 * Conversation Model - Mongoose Schema
 * 
 * Tracks chat conversations for the clarification flow during
 * question generation. Stores messages, context, and state for
 * the agentic dialogue between user and system.
 */

import mongoose, { Schema, Document, Types } from 'mongoose';

// ============================================
// Type Definitions
// ============================================

export type MessageRole = 'user' | 'assistant' | 'system';

export type ConversationStage = 
  | 'topic_extraction'
  | 'requirements_clarification'
  | 'format_selection'
  | 'quality_preferences'
  | 'final_confirmation'
  | 'completed';

export interface IMessageMetadata {
  intentDetected?: string;
  entitiesExtracted?: Record<string, string | string[]>;
  confidence?: number;
  tokensUsed?: number;
  latencyMs?: number;
  modelUsed?: string;
  isRetry?: boolean;
}

export interface IMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  metadata?: IMessageMetadata;
  attachments?: Array<{
    type: 'file' | 'image' | 'link';
    url: string;
    name: string;
  }>;
  isEdited?: boolean;
  editedAt?: Date;
}

export interface IPendingClarification {
  id: string;
  question: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  askedAt: Date;
  resolved: boolean;
  resolvedAt?: Date;
  response?: string;
}

export interface IResolvedIssue {
  clarificationId: string;
  originalQuestion: string;
  resolution: string;
  resolvedAt: Date;
  affectedFields: string[];
}

export interface IConversationContext {
  currentStage: ConversationStage;
  pendingClarifications: IPendingClarification[];
  resolvedIssues: IResolvedIssue[];
  extractedData: {
    topics?: string[];
    questionCount?: number;
    difficulty?: string;
    formats?: string[];
    targetAudience?: string;
    additionalRequirements?: string[];
  };
  stageHistory: Array<{
    stage: ConversationStage;
    enteredAt: Date;
    completedAt?: Date;
  }>;
}

export interface IConversation {
  generationId: Types.ObjectId;
  userId: Types.ObjectId;
  messages: IMessage[];
  context: IConversationContext;
  isActive: boolean;
  completedAt?: Date;
  totalTokensUsed: number;
  estimatedCost: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IConversationDocument extends IConversation, Document {
  _id: Types.ObjectId;
  addMessage(role: MessageRole, content: string, metadata?: IMessageMetadata): Promise<IMessage>;
  transitionStage(newStage: ConversationStage): Promise<void>;
  addClarification(question: string, category: string, priority?: 'high' | 'medium' | 'low'): Promise<string>;
  resolveClarification(clarificationId: string, response: string, affectedFields: string[]): Promise<void>;
  complete(): Promise<void>;
}

// ============================================
// Sub-Schemas
// ============================================

const messageMetadataSchema = new Schema<IMessageMetadata>(
  {
    intentDetected: { type: String },
    entitiesExtracted: { type: Map, of: Schema.Types.Mixed },
    confidence: { type: Number, min: 0, max: 1 },
    tokensUsed: { type: Number, min: 0 },
    latencyMs: { type: Number, min: 0 },
    modelUsed: { type: String },
    isRetry: { type: Boolean, default: false },
  },
  { _id: false }
);

const attachmentSchema = new Schema(
  {
    type: {
      type: String,
      enum: ['file', 'image', 'link'],
      required: true,
    },
    url: { type: String, required: true },
    name: { type: String, required: true },
  },
  { _id: false }
);

const messageSchema = new Schema<IMessage>(
  {
    id: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant', 'system'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 50000,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    metadata: messageMetadataSchema,
    attachments: [attachmentSchema],
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
    },
  },
  { _id: false }
);

const pendingClarificationSchema = new Schema<IPendingClarification>(
  {
    id: { type: String, required: true },
    question: { type: String, required: true },
    category: { type: String, required: true },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    askedAt: { type: Date, default: Date.now },
    resolved: { type: Boolean, default: false },
    resolvedAt: { type: Date },
    response: { type: String },
  },
  { _id: false }
);

const resolvedIssueSchema = new Schema<IResolvedIssue>(
  {
    clarificationId: { type: String, required: true },
    originalQuestion: { type: String, required: true },
    resolution: { type: String, required: true },
    resolvedAt: { type: Date, default: Date.now },
    affectedFields: [{ type: String }],
  },
  { _id: false }
);

const stageHistorySchema = new Schema(
  {
    stage: {
      type: String,
      enum: [
        'topic_extraction',
        'requirements_clarification',
        'format_selection',
        'quality_preferences',
        'final_confirmation',
        'completed',
      ],
      required: true,
    },
    enteredAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
  },
  { _id: false }
);

const extractedDataSchema = new Schema(
  {
    topics: [{ type: String }],
    questionCount: { type: Number },
    difficulty: { type: String },
    formats: [{ type: String }],
    targetAudience: { type: String },
    additionalRequirements: [{ type: String }],
  },
  { _id: false }
);

const conversationContextSchema = new Schema<IConversationContext>(
  {
    currentStage: {
      type: String,
      enum: [
        'topic_extraction',
        'requirements_clarification',
        'format_selection',
        'quality_preferences',
        'final_confirmation',
        'completed',
      ],
      default: 'topic_extraction',
    },
    pendingClarifications: [pendingClarificationSchema],
    resolvedIssues: [resolvedIssueSchema],
    extractedData: {
      type: extractedDataSchema,
      default: () => ({}),
    },
    stageHistory: [stageHistorySchema],
  },
  { _id: false }
);

// ============================================
// Main Conversation Schema
// ============================================

const conversationSchema = new Schema<IConversationDocument>(
  {
    generationId: {
      type: Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
    context: {
      type: conversationContextSchema,
      default: () => ({
        currentStage: 'topic_extraction',
        pendingClarifications: [],
        resolvedIssues: [],
        extractedData: {},
        stageHistory: [{ stage: 'topic_extraction', enteredAt: new Date() }],
      }),
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    completedAt: {
      type: Date,
    },
    totalTokensUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    estimatedCost: {
      type: Number,
      default: 0,
      min: 0,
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

// Primary lookup by generation
conversationSchema.index({ generationId: 1 });

// User's conversations
conversationSchema.index({ userId: 1, createdAt: -1 });

// Active conversations
conversationSchema.index({ isActive: 1, updatedAt: -1 });

// Stage-based queries
conversationSchema.index({ 'context.currentStage': 1, isActive: 1 });

// Full-text search on messages
conversationSchema.index({ 'messages.content': 'text' });

// ============================================
// Instance Methods
// ============================================

/**
 * Add a new message to the conversation
 */
conversationSchema.methods.addMessage = async function (
  role: MessageRole,
  content: string,
  metadata?: IMessageMetadata
): Promise<IMessage> {
  const message: IMessage = {
    id: new Types.ObjectId().toString(),
    role,
    content,
    timestamp: new Date(),
    metadata,
  };
  
  this.messages.push(message);
  
  // Update token usage if provided
  if (metadata?.tokensUsed) {
    this.totalTokensUsed += metadata.tokensUsed;
    // Rough cost estimate (adjust based on actual model pricing)
    this.estimatedCost += (metadata.tokensUsed / 1000) * 0.002;
  }
  
  await this.save();
  return message;
};

/**
 * Transition to a new conversation stage
 */
conversationSchema.methods.transitionStage = async function (
  newStage: ConversationStage
): Promise<void> {
  const now = new Date();
  
  // Mark current stage as completed
  const currentStageEntry = this.context.stageHistory.find(
    (h: { stage: ConversationStage; completedAt?: Date }) => 
      h.stage === this.context.currentStage && !h.completedAt
  );
  if (currentStageEntry) {
    currentStageEntry.completedAt = now;
  }
  
  // Add new stage to history
  this.context.stageHistory.push({
    stage: newStage,
    enteredAt: now,
  });
  
  this.context.currentStage = newStage;
  
  await this.save();
};

/**
 * Add a pending clarification question
 */
conversationSchema.methods.addClarification = async function (
  question: string,
  category: string,
  priority: 'high' | 'medium' | 'low' = 'medium'
): Promise<string> {
  const clarification: IPendingClarification = {
    id: new Types.ObjectId().toString(),
    question,
    category,
    priority,
    askedAt: new Date(),
    resolved: false,
  };
  
  this.context.pendingClarifications.push(clarification);
  await this.save();
  
  return clarification.id;
};

/**
 * Resolve a pending clarification
 */
conversationSchema.methods.resolveClarification = async function (
  clarificationId: string,
  response: string,
  affectedFields: string[]
): Promise<void> {
  const clarification = this.context.pendingClarifications.find(
    (c: IPendingClarification) => c.id === clarificationId
  );
  
  if (!clarification) {
    throw new Error(`Clarification ${clarificationId} not found`);
  }
  
  clarification.resolved = true;
  clarification.resolvedAt = new Date();
  clarification.response = response;
  
  // Add to resolved issues
  this.context.resolvedIssues.push({
    clarificationId,
    originalQuestion: clarification.question,
    resolution: response,
    resolvedAt: new Date(),
    affectedFields,
  });
  
  await this.save();
};

/**
 * Complete the conversation
 */
conversationSchema.methods.complete = async function (): Promise<void> {
  await this.transitionStage('completed');
  this.isActive = false;
  this.completedAt = new Date();
  await this.save();
};

// ============================================
// Virtuals
// ============================================

conversationSchema.virtual('generation', {
  ref: 'Generation',
  localField: 'generationId',
  foreignField: '_id',
  justOne: true,
});

conversationSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

conversationSchema.virtual('messageCount').get(function (this: IConversationDocument) {
  return this.messages.length;
});

conversationSchema.virtual('pendingClarificationCount').get(function (this: IConversationDocument) {
  return this.context.pendingClarifications.filter(
    (c: IPendingClarification) => !c.resolved
  ).length;
});

// ============================================
// Static Methods
// ============================================

conversationSchema.statics.findByGeneration = function (
  generationId: Types.ObjectId
) {
  return this.findOne({ generationId });
};

conversationSchema.statics.findActiveByUser = function (userId: Types.ObjectId) {
  return this.find({ userId, isActive: true }).sort({ updatedAt: -1 });
};

// ============================================
// Export Model
// ============================================

export const ConversationModel = mongoose.model<IConversationDocument>(
  'Conversation',
  conversationSchema
);
