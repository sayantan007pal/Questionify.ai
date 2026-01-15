/**
 * Evaluation Model - Mongoose Schema
 * Supports Rubric-Based AI Evaluation
 * 
 * Note: This model uses Schema.Types.ObjectId for reference fields internally.
 * The toJSON transform converts ObjectId → string for API responses,
 * matching the shared IEvaluation and IRubric type definitions.
 */

import mongoose, { Schema, Document, Types } from 'mongoose';
import { EvaluationStatus, RubricCriteriaType } from '@shared';

// ============================================
// Rubric Document Interfaces
// ============================================

interface IRubricScoringLevelDoc {
  level: number;
  label: string;
  description: string;
  minScore: number;
  maxScore: number;
}

interface IRubricCriteriaDoc {
  _id: Types.ObjectId;
  type: RubricCriteriaType;
  name: string;
  description: string;
  weight: number;
  maxScore: number;
  scoringGuidelines: IRubricScoringLevelDoc[];
}

export interface IRubricDocument extends Document {
  _id: Types.ObjectId;
  name: string;
  description: string;
  questionType: string;
  criteria: IRubricCriteriaDoc[];
  isDefault: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Evaluation Document Interfaces
// ============================================

interface ICriteriaScoreDoc {
  criteriaId: string;
  criteriaType: RubricCriteriaType;
  score: number;
  maxScore: number;
  weight: number;
  weightedScore: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface IEvaluationDocument extends Document {
  _id: Types.ObjectId;
  interviewId: Types.ObjectId;
  questionId: Types.ObjectId;
  rubricId: Types.ObjectId;
  candidateAnswer: string;
  status: EvaluationStatus;
  criteriaScores: ICriteriaScoreDoc[];
  overallScore?: number;
  overallFeedback?: string;
  strengths: string[];
  areasForImprovement: string[];
  aiModelUsed?: string;
  aiConfidenceScore?: number;
  processingTimeMs?: number;
  rawAIResponse?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Rubric Schema
// ============================================

const scoringLevelSchema = new Schema(
  {
    level: { type: Number, required: true, min: 1, max: 5 },
    label: { type: String, required: true },
    description: { type: String, required: true },
    minScore: { type: Number, required: true },
    maxScore: { type: Number, required: true },
  },
  { _id: false }
);

const rubricCriteriaSchema = new Schema(
  {
    type: {
      type: String,
      enum: Object.values(RubricCriteriaType),
      required: true,
    },
    name: { type: String, required: true, maxlength: 100 },
    description: { type: String, required: true },
    weight: { type: Number, required: true, min: 0, max: 100 },
    maxScore: { type: Number, required: true, min: 1 },
    scoringGuidelines: [scoringLevelSchema],
  },
  { _id: true }
);

const rubricSchema = new Schema<IRubricDocument>(
  {
    name: { type: String, required: true, maxlength: 100, index: true },
    description: { type: String, required: true },
    questionType: { type: String, required: true, index: true },
    criteria: [rubricCriteriaSchema],
    isDefault: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        const result = ret as Record<string, unknown>;
        result.id = String(ret._id);
        if (ret.createdBy) result.createdBy = String(ret.createdBy);
        
        // Convert criteria IDs
        if (Array.isArray(ret.criteria)) {
          result.criteria = ret.criteria.map((c: Record<string, unknown>) => ({
            ...c,
            id: c._id ? String(c._id) : undefined,
            _id: undefined,
          }));
        }
        
        delete result._id;
        delete result.__v;
        return result;
      },
    },
  }
);

rubricSchema.index({ questionType: 1, isDefault: 1 });

export const RubricModel = mongoose.model<IRubricDocument>('Rubric', rubricSchema);

// ============================================
// Evaluation Schema
// ============================================

const criteriaScoreSchema = new Schema(
  {
    criteriaId: { type: String, required: true },
    criteriaType: {
      type: String,
      enum: Object.values(RubricCriteriaType),
      required: true,
    },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
    weight: { type: Number, required: true },
    weightedScore: { type: Number, required: true },
    feedback: { type: String, required: true },
    strengths: [{ type: String }],
    improvements: [{ type: String }],
  },
  { _id: false }
);

const evaluationSchema = new Schema<IEvaluationDocument>(
  {
    interviewId: {
      type: Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
      index: true,
    },
    questionId: {
      type: Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    rubricId: {
      type: Schema.Types.ObjectId,
      ref: 'Rubric',
      required: true,
    },
    candidateAnswer: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(EvaluationStatus),
      default: EvaluationStatus.PENDING,
      index: true,
    },
    criteriaScores: [criteriaScoreSchema],
    overallScore: { type: Number, min: 0, max: 100 },
    overallFeedback: { type: String },
    strengths: [{ type: String }],
    areasForImprovement: [{ type: String }],
    aiModelUsed: { type: String },
    aiConfidenceScore: { type: Number, min: 0, max: 1 },
    processingTimeMs: { type: Number },
    rawAIResponse: { type: String, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        const result = ret as Record<string, unknown>;
        result.id = String(ret._id);
        
        // Convert ObjectId references to strings
        if (ret.interviewId) result.interviewId = String(ret.interviewId);
        if (ret.questionId) result.questionId = String(ret.questionId);
        if (ret.rubricId) result.rubricId = String(ret.rubricId);
        
        delete result._id;
        delete result.__v;
        return result;
      },
    },
  }
);

// ============================================
// Compound Indexes
// ============================================

evaluationSchema.index({ interviewId: 1, questionId: 1 }, { unique: true });
evaluationSchema.index({ interviewId: 1, status: 1 });

// ============================================
// Export Model
// ============================================

export const EvaluationModel = mongoose.model<IEvaluationDocument>('Evaluation', evaluationSchema);
