/**
 * Evaluation Model - Mongoose Schema
 * Supports Rubric-Based AI Evaluation
 */

import mongoose, { Schema, Document } from 'mongoose';
import {
  EvaluationStatus,
  RubricCriteriaType,
  type IEvaluation,
  type IRubric,
} from '@questionify/shared';

// ============================================
// Rubric Model
// ============================================

export interface IRubricDocument extends Omit<IRubric, 'id'>, Document {}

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
      transform: (_, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

rubricSchema.index({ questionType: 1, isDefault: 1 });

export const RubricModel = mongoose.model<IRubricDocument>('Rubric', rubricSchema);

// ============================================
// Evaluation Model
// ============================================

export interface IEvaluationDocument extends Omit<IEvaluation, 'id'>, Document {}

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
      transform: (_, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes
evaluationSchema.index({ interviewId: 1, questionId: 1 }, { unique: true });
evaluationSchema.index({ interviewId: 1, status: 1 });

export const EvaluationModel = mongoose.model<IEvaluationDocument>('Evaluation', evaluationSchema);
