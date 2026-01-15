/**
 * Interview Model - Mongoose Schema
 * 
 * Note: This model uses Schema.Types.ObjectId for reference fields internally.
 * The toJSON transform converts ObjectId → string for API responses,
 * matching the shared IInterview type definition.
 */

import mongoose, { Schema, Document, Types } from 'mongoose';
import { InterviewStatus, InterviewType } from '@shared';

// ============================================
// Local Document Interfaces
// ============================================

/**
 * Interview question subdocument interface.
 * Uses ObjectId for questionId (converted to string in JSON output).
 */
interface IInterviewQuestionDoc {
  questionId: Types.ObjectId;
  order: number;
  startedAt?: Date;
  completedAt?: Date;
  candidateAnswer?: string;
  timeSpent?: number;
}

/**
 * Interview Mongoose document interface.
 * Defines the shape of the document as stored in MongoDB.
 * Reference fields use ObjectId internally, converted to string in toJSON.
 */
export interface IInterviewDocument extends Document {
  _id: Types.ObjectId;
  candidateId: Types.ObjectId;
  interviewerId?: Types.ObjectId;
  type: InterviewType;
  status: InterviewStatus;
  title: string;
  description?: string;
  questions: IInterviewQuestionDoc[];
  scheduledAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  duration?: number;
  evaluationId?: Types.ObjectId;
  notes?: string;
  recordingUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Subdocument Schema
// ============================================

const interviewQuestionSchema = new Schema(
  {
    questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
    order: { type: Number, required: true },
    startedAt: { type: Date },
    completedAt: { type: Date },
    candidateAnswer: { type: String },
    timeSpent: { type: Number },
  },
  { _id: false }
);

// ============================================
// Main Schema
// ============================================

const interviewSchema = new Schema<IInterviewDocument>(
  {
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    interviewerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(InterviewType),
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(InterviewStatus),
      default: InterviewStatus.SCHEDULED,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: { type: String },
    questions: [interviewQuestionSchema],
    scheduledAt: { type: Date, required: true, index: true },
    startedAt: { type: Date },
    completedAt: { type: Date },
    duration: { type: Number, default: 60 },
    evaluationId: { type: Schema.Types.ObjectId, ref: 'Evaluation' },
    notes: { type: String },
    recordingUrl: { type: String },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        // Convert _id to id string for API responses
        const result = ret as Record<string, unknown>;
        result.id = String(ret._id);
        
        // Convert ObjectId references to strings
        if (ret.candidateId) result.candidateId = String(ret.candidateId);
        if (ret.interviewerId) result.interviewerId = String(ret.interviewerId);
        if (ret.evaluationId) result.evaluationId = String(ret.evaluationId);
        
        // Convert question references
        if (Array.isArray(ret.questions)) {
          result.questions = ret.questions.map((q: Record<string, unknown>) => ({
            ...q,
            questionId: q.questionId ? String(q.questionId) : undefined,
          }));
        }
        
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

interviewSchema.index({ candidateId: 1, status: 1 });
interviewSchema.index({ interviewerId: 1, status: 1 });
interviewSchema.index({ scheduledAt: 1, status: 1 });

// ============================================
// Export Model
// ============================================

export const InterviewModel = mongoose.model<IInterviewDocument>('Interview', interviewSchema);
