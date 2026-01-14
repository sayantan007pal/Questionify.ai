/**
 * Question Model - Mongoose Schema
 */

import mongoose, { Schema, Document } from 'mongoose';
import {
  QuestionType,
  QuestionDifficulty,
  QuestionCategory,
  type IQuestion,
} from '@questionify/shared';

export interface IQuestionDocument extends Omit<IQuestion, 'id'>, Document {}

const questionOptionSchema = new Schema(
  {
    text: { type: String, required: true },
    isCorrect: { type: Boolean, default: false },
  },
  { _id: true }
);

const questionSchema = new Schema<IQuestionDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      index: true,
    },
    description: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: Object.values(QuestionType),
      required: true,
      index: true,
    },
    difficulty: {
      type: String,
      enum: Object.values(QuestionDifficulty),
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: Object.values(QuestionCategory),
      required: true,
      index: true,
    },
    tags: [{ type: String, trim: true }],
    options: [questionOptionSchema],
    expectedAnswer: { type: String },
    timeLimit: { type: Number, min: 1 },
    points: { type: Number, default: 10, min: 1 },
    rubricId: { type: Schema.Types.ObjectId, ref: 'Rubric' },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: { type: Boolean, default: true },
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
questionSchema.index({ type: 1, difficulty: 1, category: 1 });
questionSchema.index({ tags: 1 });
questionSchema.index({ title: 'text', description: 'text' });

export const QuestionModel = mongoose.model<IQuestionDocument>('Question', questionSchema);
