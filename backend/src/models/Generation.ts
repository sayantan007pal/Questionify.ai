import mongoose, { Schema, Document } from 'mongoose';
import { GenerationStatus, DifficultyLevel, OutputFormat, QuestionType } from '../types';

// Requirements subdocument interface
export interface IRequirementsDoc {
  topic: string;
  useCase: string;
  difficultyLevel: DifficultyLevel;
  outputFormats: OutputFormat[];
  questionsPerFile: number;
  questionTypes: QuestionType[];
  additionalInstructions?: string;
}

// Generation document interface
export interface IGenerationDocument extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  status: GenerationStatus;
  sourceContent: string;
  requirements: IRequirementsDoc;
  extractedTopics: string[];
  progress: number;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Requirements schema
const requirementsSchema = new Schema<IRequirementsDoc>(
  {
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    useCase: {
      type: String,
      required: true,
      trim: true,
    },
    difficultyLevel: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'auto'],
      default: 'auto',
    },
    outputFormats: {
      type: [String],
      enum: ['pdf', 'docx', 'json', 'csv', 'txt'],
      default: ['pdf'],
    },
    questionsPerFile: {
      type: Number,
      default: 10,
      min: 1,
      max: 100,
    },
    questionTypes: {
      type: [String],
      enum: ['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'],
      default: ['mcq', 'short_answer'],
    },
    additionalInstructions: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
  },
  { _id: false }
);

// Generation schema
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
      enum: ['pending', 'clarifying', 'researching', 'generating', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    sourceContent: {
      type: String,
      required: [true, 'Source content is required'],
      maxlength: [100000, 'Source content cannot exceed 100,000 characters'],
    },
    requirements: {
      type: requirementsSchema,
      required: true,
    },
    extractedTopics: {
      type: [String],
      default: [],
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    errorMessage: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret: Record<string, unknown>) => {
        ret.id = (ret._id as mongoose.Types.ObjectId).toString();
        ret.userId = (ret.userId as mongoose.Types.ObjectId).toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes for performance
generationSchema.index({ userId: 1, createdAt: -1 });
generationSchema.index({ status: 1, createdAt: -1 });
generationSchema.index({ userId: 1, status: 1 });

export const Generation = mongoose.model<IGenerationDocument>('Generation', generationSchema);
export default Generation;
