import mongoose, { Schema, Document } from 'mongoose';
import { CodingJudgeScore } from '../types/codingQuestionTypes';

// ===========================================
// Coding Question Status
// ===========================================
export type CodingQuestionStatus =
  | 'pending'
  | 'jd_analyzing'
  | 'researching'
  | 'generating'
  | 'reviewing'
  | 'executing'
  | 'approved'
  | 'rejected'
  | 'regenerating';

// ===========================================
// Evaluation History Entry
// ===========================================
export interface ICodingEvaluationEntry {
  attemptNumber: number;
  judgeDecision: 'approved' | 'rejected';
  judgeScore: CodingJudgeScore;
  feedback?: {
    issues: Array<{ category: string; description: string; severity: string }>;
    requiredChanges: string[];
    suggestions: string[];
    similarityScore?: number;
  };
  executionResults?: Array<{
    language: string;
    status: string;
    actualOutput?: string;
    error?: string;
    executionTimeMs?: number;
    testsRun?: number;
    testsPassed?: number;
  }>;
  evaluatedAt: Date;
}

// ===========================================
// Test Case Document
// ===========================================
export interface ITestCaseDoc {
  id: number;
  input: string;
  expectedOutput: string;
  description?: string;
  original_input?: string;
  original_output?: string;
}

// ===========================================
// Language Code Document
// ===========================================
export interface ILanguageCodeDoc {
  c: string;
  cpp: string;
  java: string;
  javascript: string;
  python: string;
}

// ===========================================
// Coding Question Document Interface
// ===========================================
export interface ICodingQuestionDocument extends Document {
  _id: mongoose.Types.ObjectId;
  generationId: mongoose.Types.ObjectId;
  requestId: string;
  questionId: string;             // UUID for cross-system tracking
  status: CodingQuestionStatus;
  currentVersion: number;

  // Core question fields
  question_id: string;            // LLM-generated descriptive ID
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  slug: string;
  topic_tags: string[];
  content: string;
  constraints: string[];
  testCases: ITestCaseDoc[];
  starterCode: ILanguageCodeDoc;
  solutionCode: ILanguageCodeDoc;
  inputFormat: string;
  outputFormat: string;

  // V3 tracking
  order: number;
  evaluationHistory: ICodingEvaluationEntry[];

  createdAt: Date;
  updatedAt: Date;
}

// ===========================================
// Embedded Schemas
// ===========================================
const testCaseSchema = new Schema<ITestCaseDoc>(
  {
    id: { type: Number, required: true },
    input: { type: String, required: true },
    expectedOutput: { type: String, required: true },
    description: { type: String },
    original_input: { type: String },
    original_output: { type: String },
  },
  { _id: false }
);

const languageCodeSchema = new Schema<ILanguageCodeDoc>(
  {
    c: { type: String, required: true, default: '' },
    cpp: { type: String, required: true, default: '' },
    java: { type: String, required: true, default: '' },
    javascript: { type: String, required: true, default: '' },
    python: { type: String, required: true, default: '' },
  },
  { _id: false }
);

const executionResultSchema = new Schema(
  {
    language: { type: String, required: true },
    status: {
      type: String,
      enum: ['accepted', 'wrong_answer', 'runtime_error', 'compilation_error', 'time_limit_exceeded', 'skipped', 'pending'],
      required: true,
    },
    actualOutput: { type: String },
    error: { type: String },
    executionTimeMs: { type: Number },
    testsRun: { type: Number },
    testsPassed: { type: Number },
  },
  { _id: false }
);

const judgeScoreSchema = new Schema(
  {
    jdAlignment: { type: Number, min: 0, max: 100 },
    uniqueness: { type: Number, min: 0, max: 100 },
    problemClarity: { type: Number, min: 0, max: 100 },
    testCaseQuality: { type: Number, min: 0, max: 100 },
    solutionCorrectness: { type: Number, min: 0, max: 100 },
    difficultyMatch: { type: Number, min: 0, max: 100 },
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
    similarityScore: { type: Number, min: 0, max: 1 },
  },
  { _id: false }
);

const evaluationHistorySchema = new Schema<ICodingEvaluationEntry>(
  {
    attemptNumber: { type: Number, required: true, min: 1 },
    judgeDecision: { type: String, enum: ['approved', 'rejected'], required: true },
    judgeScore: { type: judgeScoreSchema, required: true },
    feedback: { type: feedbackSchema },
    executionResults: [executionResultSchema],
    evaluatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

// ===========================================
// Coding Question Schema
// ===========================================
const codingQuestionSchema = new Schema<ICodingQuestionDocument>(
  {
    generationId: {
      type: Schema.Types.ObjectId,
      ref: 'Generation',
      required: true,
      index: true,
    },
    requestId: {
      type: String,
      index: true,
    },
    questionId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'jd_analyzing', 'researching', 'generating', 'reviewing', 'executing', 'approved', 'rejected', 'regenerating'],
      default: 'pending',
      index: true,
    },
    currentVersion: {
      type: Number,
      default: 1,
      min: 1,
    },
    question_id: {
      type: String,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: true,
      index: true,
    },
    slug: {
      type: String,
      trim: true,
      index: true,
    },
    topic_tags: {
      type: [String],
      default: [],
      index: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20000,
    },
    constraints: {
      type: [String],
      default: [],
    },
    testCases: {
      type: [testCaseSchema],
      default: [],
    },
    starterCode: {
      type: languageCodeSchema,
      required: true,
    },
    solutionCode: {
      type: languageCodeSchema,
      required: true,
    },
    inputFormat: {
      type: String,
      trim: true,
    },
    outputFormat: {
      type: String,
      trim: true,
    },
    order: {
      type: Number,
      required: true,
      min: 0,
    },
    evaluationHistory: {
      type: [evaluationHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_: unknown, ret: Record<string, unknown>) => {
        ret['id'] = (ret['_id'] as { toString(): string }).toString();
        if (ret['generationId']) {
          ret['generationId'] = (ret['generationId'] as { toString(): string }).toString();
        }
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete (ret as Record<string, unknown>)['_id'];
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  }
);

// ===========================================
// Indexes
// ===========================================
codingQuestionSchema.index({ generationId: 1, order: 1 });
codingQuestionSchema.index({ generationId: 1, status: 1 });
codingQuestionSchema.index({ requestId: 1, status: 1 });
codingQuestionSchema.index({ difficulty: 1 });
codingQuestionSchema.index({ topic_tags: 1 });
codingQuestionSchema.index({ status: 1, createdAt: -1 });
codingQuestionSchema.index({ title: 'text', content: 'text' });

export const CodingQuestion = mongoose.model<ICodingQuestionDocument>('CodingQuestion', codingQuestionSchema);
export default CodingQuestion;
