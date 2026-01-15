/**
 * Generated Question Model - Mongoose Schema
 * 
 * Represents individual AI-generated questions with comprehensive
 * content, metadata, quality scoring, user feedback, and versioning.
 * This model stores questions produced by the generation pipeline.
 */

import mongoose, { Schema, Document, Types } from 'mongoose';

// ============================================
// Type Definitions
// ============================================

export type QuestionType = 
  | 'multiple_choice'
  | 'multiple_select'
  | 'true_false'
  | 'short_answer'
  | 'essay'
  | 'fill_in_blank'
  | 'matching'
  | 'ordering'
  | 'code'
  | 'diagram';

export type BloomLevel = 
  | 'remember'
  | 'understand'
  | 'apply'
  | 'analyze'
  | 'evaluate'
  | 'create';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface IQuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
  explanation?: string;
}

export interface IQuestionContent {
  questionText: string;
  questionType: QuestionType;
  options?: IQuestionOption[];
  correctAnswer: string | string[];
  explanation: string;
  hints?: string[];
  sampleAnswer?: string;
  rubric?: string;
  codeLanguage?: string;
  codeStartingTemplate?: string;
}

export interface IQuestionMetadata {
  topic: string;
  subtopics: string[];
  difficulty: DifficultyLevel;
  bloomLevel: BloomLevel;
  estimatedTime: number; // in minutes
  tags: string[];
  learningObjectives?: string[];
  prerequisites?: string[];
  gradeLevel?: string;
  subject?: string;
}

export interface IQuestionQuality {
  uniquenessScore: number;      // 0-1, how unique compared to existing questions
  relevanceScore: number;       // 0-1, relevance to the topic
  clarityScore: number;         // 0-1, clarity of question wording
  difficultyAccuracy: number;   // 0-1, accuracy of difficulty rating
  plagiarismCheck: {
    passed: boolean;
    similarity: number;
    flaggedSources?: string[];
    checkedAt: Date;
  };
  aiConfidence: number;         // 0-1, model's confidence in the question
  overallScore: number;         // Computed overall quality score
}

export interface IUserFeedback {
  rating?: number;              // 1-5 star rating
  comments?: string;
  regenerationRequested: boolean;
  regenerationReason?: string;
  approved?: boolean;
  approvedAt?: Date;
  editedByUser: boolean;
  originalContent?: string;     // Store original if user edited
}

export interface IGeneratedQuestion {
  generationId: Types.ObjectId;
  content: IQuestionContent;
  metadata: IQuestionMetadata;
  quality: IQuestionQuality;
  userFeedback: IUserFeedback;
  version: number;
  previousVersionId?: Types.ObjectId;
  isActive: boolean;
  exportedFormats?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IGeneratedQuestionDocument extends IGeneratedQuestion, Document {
  _id: Types.ObjectId;
  createNewVersion(updates: Partial<IQuestionContent>): Promise<IGeneratedQuestionDocument>;
  calculateOverallQuality(): number;
}

// ============================================
// Sub-Schemas
// ============================================

const questionOptionSchema = new Schema<IQuestionOption>(
  {
    id: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
    explanation: {
      type: String,
      maxlength: 2000,
    },
  },
  { _id: false }
);

const questionContentSchema = new Schema<IQuestionContent>(
  {
    questionText: {
      type: String,
      required: true,
      maxlength: 10000,
    },
    questionType: {
      type: String,
      enum: [
        'multiple_choice',
        'multiple_select',
        'true_false',
        'short_answer',
        'essay',
        'fill_in_blank',
        'matching',
        'ordering',
        'code',
        'diagram',
      ],
      required: true,
    },
    options: [questionOptionSchema],
    correctAnswer: {
      type: Schema.Types.Mixed, // String or array of strings
      required: true,
    },
    explanation: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    hints: [{
      type: String,
      maxlength: 1000,
    }],
    sampleAnswer: {
      type: String,
      maxlength: 10000,
    },
    rubric: {
      type: String,
      maxlength: 5000,
    },
    codeLanguage: {
      type: String,
    },
    codeStartingTemplate: {
      type: String,
      maxlength: 10000,
    },
  },
  { _id: false }
);

const questionMetadataSchema = new Schema<IQuestionMetadata>(
  {
    topic: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    subtopics: [{
      type: String,
      trim: true,
    }],
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      required: true,
    },
    bloomLevel: {
      type: String,
      enum: ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'],
      required: true,
    },
    estimatedTime: {
      type: Number,
      min: 1,
      max: 120,
      default: 5,
    },
    tags: [{
      type: String,
      trim: true,
      lowercase: true,
    }],
    learningObjectives: [{
      type: String,
    }],
    prerequisites: [{
      type: String,
    }],
    gradeLevel: {
      type: String,
    },
    subject: {
      type: String,
    },
  },
  { _id: false }
);

const plagiarismCheckSchema = new Schema(
  {
    passed: {
      type: Boolean,
      default: true,
    },
    similarity: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    flaggedSources: [{
      type: String,
    }],
    checkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const questionQualitySchema = new Schema<IQuestionQuality>(
  {
    uniquenessScore: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    relevanceScore: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    clarityScore: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    difficultyAccuracy: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    plagiarismCheck: {
      type: plagiarismCheckSchema,
      default: () => ({ passed: true, similarity: 0 }),
    },
    aiConfidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
  },
  { _id: false }
);

const userFeedbackSchema = new Schema<IUserFeedback>(
  {
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    comments: {
      type: String,
      maxlength: 2000,
    },
    regenerationRequested: {
      type: Boolean,
      default: false,
    },
    regenerationReason: {
      type: String,
      maxlength: 1000,
    },
    approved: {
      type: Boolean,
    },
    approvedAt: {
      type: Date,
    },
    editedByUser: {
      type: Boolean,
      default: false,
    },
    originalContent: {
      type: String,
    },
  },
  { _id: false }
);

// ============================================
// Main Question Schema
// ============================================

const generatedQuestionSchema = new Schema<IGeneratedQuestionDocument>(
  {
    generationId: {
      type: Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
      index: true,
    },
    content: {
      type: questionContentSchema,
      required: true,
    },
    metadata: {
      type: questionMetadataSchema,
      required: true,
    },
    quality: {
      type: questionQualitySchema,
      default: () => ({}),
    },
    userFeedback: {
      type: userFeedbackSchema,
      default: () => ({ regenerationRequested: false, editedByUser: false }),
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
    },
    previousVersionId: {
      type: Schema.Types.ObjectId,
      ref: 'GeneratedQuestion',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    exportedFormats: [{
      type: String,
    }],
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
generatedQuestionSchema.index({ generationId: 1 });

// Topic and difficulty for filtering
generatedQuestionSchema.index({ 'metadata.topic': 1, 'metadata.difficulty': 1 });

// Bloom's taxonomy queries
generatedQuestionSchema.index({ 'metadata.bloomLevel': 1 });

// Question type filtering
generatedQuestionSchema.index({ 'content.questionType': 1 });

// Quality-based filtering
generatedQuestionSchema.index({ 'quality.overallScore': -1 });

// Active questions by generation
generatedQuestionSchema.index({ generationId: 1, isActive: 1 });

// Tag-based search
generatedQuestionSchema.index({ 'metadata.tags': 1 });

// Version history tracking
generatedQuestionSchema.index({ previousVersionId: 1 }, { sparse: true });

// Text search on question content
generatedQuestionSchema.index({
  'content.questionText': 'text',
  'content.explanation': 'text',
  'metadata.topic': 'text',
});

// ============================================
// Instance Methods
// ============================================

/**
 * Calculate overall quality score from individual metrics
 */
generatedQuestionSchema.methods.calculateOverallQuality = function (): number {
  const weights = {
    uniqueness: 0.25,
    relevance: 0.30,
    clarity: 0.25,
    difficultyAccuracy: 0.10,
    aiConfidence: 0.10,
  };
  
  const score = 
    (this.quality.uniquenessScore * weights.uniqueness) +
    (this.quality.relevanceScore * weights.relevance) +
    (this.quality.clarityScore * weights.clarity) +
    (this.quality.difficultyAccuracy * weights.difficultyAccuracy) +
    (this.quality.aiConfidence * weights.aiConfidence);
  
  // Apply penalty if plagiarism check failed
  if (!this.quality.plagiarismCheck.passed) {
    return score * 0.5;
  }
  
  return Math.round(score * 100) / 100;
};

/**
 * Create a new version of this question with updates
 */
generatedQuestionSchema.methods.createNewVersion = async function (
  updates: Partial<IQuestionContent>
): Promise<IGeneratedQuestionDocument> {
  const newQuestion = new GeneratedQuestionModel({
    generationId: this.generationId,
    content: { ...this.content.toObject(), ...updates },
    metadata: this.metadata.toObject(),
    quality: {
      uniquenessScore: 0,
      relevanceScore: 0,
      clarityScore: 0,
      difficultyAccuracy: 0,
      plagiarismCheck: { passed: true, similarity: 0 },
      aiConfidence: 0,
      overallScore: 0,
    },
    userFeedback: { regenerationRequested: false, editedByUser: true },
    version: this.version + 1,
    previousVersionId: this._id,
    isActive: true,
  });
  
  // Deactivate old version
  this.isActive = false;
  await this.save();
  
  return newQuestion.save();
};

// ============================================
// Pre-save Middleware
// ============================================

generatedQuestionSchema.pre('save', function (this: IGeneratedQuestionDocument, next: () => void) {
  // Recalculate overall quality score
  if (this.isModified('quality')) {
    this.quality.overallScore = this.calculateOverallQuality();
  }
  next();
});

// ============================================
// Virtual for previous version
// ============================================

generatedQuestionSchema.virtual('previousVersion', {
  ref: 'GeneratedQuestion',
  localField: 'previousVersionId',
  foreignField: '_id',
  justOne: true,
});

generatedQuestionSchema.virtual('generation', {
  ref: 'Generation',
  localField: 'generationId',
  foreignField: '_id',
  justOne: true,
});

// ============================================
// Static Methods
// ============================================

generatedQuestionSchema.statics.findByGeneration = function (
  generationId: Types.ObjectId,
  activeOnly = true
) {
  const query: Record<string, unknown> = { generationId };
  if (activeOnly) {
    query.isActive = true;
  }
  return this.find(query).sort({ createdAt: 1 });
};

generatedQuestionSchema.statics.findByTopic = function (
  topic: string,
  difficulty?: DifficultyLevel
) {
  const query: Record<string, unknown> = { 
    'metadata.topic': new RegExp(topic, 'i'),
    isActive: true,
  };
  if (difficulty) {
    query['metadata.difficulty'] = difficulty;
  }
  return this.find(query).sort({ 'quality.overallScore': -1 });
};

// ============================================
// Export Model
// ============================================

export const GeneratedQuestionModel = mongoose.model<IGeneratedQuestionDocument>(
  'GeneratedQuestion',
  generatedQuestionSchema
);

// Keep backward compatibility alias
export const QuestionModel = GeneratedQuestionModel;

// Also export interface as type alias for backward compatibility  
export type IQuestionDocument = IGeneratedQuestionDocument;
