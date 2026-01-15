import mongoose, { Schema, Document } from 'mongoose';
import { QuestionType, DifficultyLevel } from '../types';

// Question option interface
export interface IQuestionOptionDoc {
  text: string;
  isCorrect: boolean;
}

// Question document interface
export interface IQuestionDocument extends Document {
  _id: mongoose.Types.ObjectId;
  generationId: mongoose.Types.ObjectId;
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  concept: string;
  explanation?: string;
  options?: IQuestionOptionDoc[];
  correctAnswer?: string;
  isEdited: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

// Question option schema
const questionOptionSchema = new Schema<IQuestionOptionDoc>(
  {
    text: {
      type: String,
      required: true,
      trim: true,
    },
    isCorrect: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  { _id: false }
);

// Question schema
const questionSchema = new Schema<IQuestionDocument>(
  {
    generationId: {
      type: Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: [true, 'Question content is required'],
      trim: true,
      maxlength: [5000, 'Question content cannot exceed 5,000 characters'],
    },
    type: {
      type: String,
      enum: ['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'auto'],
      required: true,
    },
    concept: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    explanation: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    options: {
      type: [questionOptionSchema],
      validate: {
        validator: function (this: IQuestionDocument, options: IQuestionOptionDoc[]) {
          // MCQ must have options
          if (this.type === 'mcq' && (!options || options.length < 2)) {
            return false;
          }
          // MCQ must have exactly one correct answer
          if (this.type === 'mcq' && options) {
            const correctCount = options.filter(o => o.isCorrect).length;
            return correctCount === 1;
          }
          return true;
        },
        message: 'MCQ questions must have at least 2 options with exactly 1 correct answer',
      },
    },
    correctAnswer: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret) => {
        ret.id = ret._id.toString();
        ret.generationId = ret.generationId.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes for performance
questionSchema.index({ generationId: 1, order: 1 });
questionSchema.index({ generationId: 1, type: 1 });
questionSchema.index({ generationId: 1, difficulty: 1 });
questionSchema.index({ concept: 'text', content: 'text' }); // Text search

export const Question = mongoose.model<IQuestionDocument>('Question', questionSchema);
export default Question;
