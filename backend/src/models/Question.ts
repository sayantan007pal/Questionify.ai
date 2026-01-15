import mongoose, { Schema, Document } from 'mongoose';
import { QuestionType, DifficultyLevel } from '../types';

// ===========================================
// Question Status Types (V2 Multi-Agent)
// ===========================================
export type QuestionStatus = 
  | 'pending'      // Initial state
  | 'generating'   // Being created by Question Generation Agent
  | 'reviewing'    // Being evaluated by Judge Agent
  | 'approved'     // Passed Judge evaluation
  | 'rejected'     // Failed Judge evaluation (will be regenerated)
  | 'user_editing' // User is manually editing
  | 'regenerating'; // Being regenerated after user feedback

// ===========================================
// Question Option Interface
// ===========================================
export interface IQuestionOptionDoc {
  text: string;
  isCorrect: boolean;
}

// ===========================================
// Evaluation History Entry (V2)
// ===========================================
export interface IEvaluationHistoryEntry {
  attemptNumber: number;
  judgeDecision: 'approved' | 'rejected';
  qualityScore: {
    requirementsAlignment: number;
    researchAccuracy: number;
    difficultyMatch: number;
    uniqueness: number;
    clarityGrammar: number;
    industryStandardsComparison: number;
    overallScore: number;
  };
  feedback?: {
    issues: Array<{
      category: string;
      description: string;
      severity: string;
    }>;
    requiredChanges: string[];
    suggestions: string[];
  };
  evaluatedAt: Date;
}

// ===========================================
// User Edit Entry (V2)
// ===========================================
export interface IUserEditEntry {
  editedBy: mongoose.Types.ObjectId;
  previousContent: string;
  newContent: string;
  editReason?: string;
  editedAt: Date;
}

// ===========================================
// Question Document Interface
// ===========================================
export interface IQuestionDocument extends Document {
  _id: mongoose.Types.ObjectId;
  generationId: mongoose.Types.ObjectId;
  requestId: string;                     // V2: Links to RequestTracking
  questionId: string;                    // V2: UUID for cross-system tracking
  status: QuestionStatus;                // V2: Multi-agent status
  currentVersion: number;                // V2: Iteration count
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  concept: string;
  explanation?: string;
  options?: IQuestionOptionDoc[];
  correctAnswer?: string;
  isEdited: boolean;
  order: number;
  evaluationHistory: IEvaluationHistoryEntry[];  // V2: Judge evaluations
  userEdits: IUserEditEntry[];                    // V2: User modifications
  createdAt: Date;
  updatedAt: Date;
}

// ===========================================
// Embedded Schemas
// ===========================================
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

const qualityScoreSchema = new Schema(
  {
    requirementsAlignment: { type: Number, min: 0, max: 100 },
    researchAccuracy: { type: Number, min: 0, max: 100 },
    difficultyMatch: { type: Number, min: 0, max: 100 },
    uniqueness: { type: Number, min: 0, max: 100 },
    clarityGrammar: { type: Number, min: 0, max: 100 },
    industryStandardsComparison: { type: Number, min: 0, max: 100 },
    overallScore: { type: Number, min: 0, max: 100 },
  },
  { _id: false }
);

const feedbackIssueSchema = new Schema(
  {
    category: { type: String, required: true },
    description: { type: String, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high'], required: true },
  },
  { _id: false }
);

const feedbackSchema = new Schema(
  {
    issues: [feedbackIssueSchema],
    requiredChanges: [String],
    suggestions: [String],
  },
  { _id: false }
);

const evaluationHistorySchema = new Schema<IEvaluationHistoryEntry>(
  {
    attemptNumber: { type: Number, required: true, min: 1 },
    judgeDecision: { type: String, enum: ['approved', 'rejected'], required: true },
    qualityScore: { type: qualityScoreSchema, required: true },
    feedback: { type: feedbackSchema },
    evaluatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userEditSchema = new Schema<IUserEditEntry>(
  {
    editedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    previousContent: { type: String, required: true },
    newContent: { type: String, required: true },
    editReason: { type: String, trim: true },
    editedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

// ===========================================
// Question Schema
// ===========================================
const questionSchema = new Schema<IQuestionDocument>(
  {
    generationId: {
      type: Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
      index: true,
    },
    // V2: Request tracking ID
    requestId: {
      type: String,
      index: true,
    },
    // V2: Unique question ID for cross-system tracking
    questionId: {
      type: String,
      unique: true,
      sparse: true,  // Allow null for V1 questions
      index: true,
    },
    // V2: Multi-agent status
    status: {
      type: String,
      enum: ['pending', 'generating', 'reviewing', 'approved', 'rejected', 'user_editing', 'regenerating'],
      default: 'pending',
      index: true,
    },
    // V2: Iteration count
    currentVersion: {
      type: Number,
      default: 1,
      min: 1,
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
    // V2: Evaluation history
    evaluationHistory: {
      type: [evaluationHistorySchema],
      default: [],
    },
    // V2: User edits history
    userEdits: {
      type: [userEditSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret: Record<string, unknown>) => {
        ret.id = (ret._id as mongoose.Types.ObjectId).toString();
        ret.generationId = (ret.generationId as mongoose.Types.ObjectId).toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ===========================================
// Indexes
// ===========================================
questionSchema.index({ generationId: 1, order: 1 });
questionSchema.index({ generationId: 1, type: 1 });
questionSchema.index({ generationId: 1, difficulty: 1 });
questionSchema.index({ concept: 'text', content: 'text' }); // Text search

// V2: New indexes for multi-agent workflow
questionSchema.index({ requestId: 1, status: 1 });
questionSchema.index({ questionId: 1 });
questionSchema.index({ status: 1, createdAt: -1 });
questionSchema.index({ generationId: 1, status: 1 });

export const Question = mongoose.model<IQuestionDocument>('Question', questionSchema);
export default Question;
