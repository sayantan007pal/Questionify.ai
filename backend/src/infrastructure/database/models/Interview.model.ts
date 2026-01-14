/**
 * Interview Model - Mongoose Schema
 */

import mongoose, { Schema, Document } from 'mongoose';
import { InterviewStatus, InterviewType, type IInterview } from '@questionify/shared';

export interface IInterviewDocument extends Omit<IInterview, 'id'>, Document {}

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
interviewSchema.index({ candidateId: 1, status: 1 });
interviewSchema.index({ interviewerId: 1, status: 1 });
interviewSchema.index({ scheduledAt: 1, status: 1 });

export const InterviewModel = mongoose.model<IInterviewDocument>('Interview', interviewSchema);
