/**
 * Zod validators for shared types
 * Runtime validation schemas that match TypeScript types
 */

import { z } from 'zod';
import {
  UserRole,
  UserStatus,
  QuestionType,
  QuestionDifficulty,
  QuestionCategory,
  InterviewStatus,
  InterviewType,
  EvaluationStatus,
  RubricCriteriaType,
} from '../types/enums';

// ============================================
// Common Validators
// ============================================

export const emailSchema = z.string().email('Invalid email address');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character');

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID format');

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

// ============================================
// User Validators
// ============================================

export const userRoleSchema = z.nativeEnum(UserRole);
export const userStatusSchema = z.nativeEnum(UserStatus);

export const createUserSchema = z.object({
  email: emailSchema,
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  password: passwordSchema,
  role: userRoleSchema.optional().default(UserRole.CANDIDATE),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  avatarUrl: z.string().url().optional(),
  status: userStatusSchema.optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = createUserSchema.extend({
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

// ============================================
// Question Validators
// ============================================

export const questionTypeSchema = z.nativeEnum(QuestionType);
export const questionDifficultySchema = z.nativeEnum(QuestionDifficulty);
export const questionCategorySchema = z.nativeEnum(QuestionCategory);

export const questionOptionSchema = z.object({
  text: z.string().min(1, 'Option text is required'),
  isCorrect: z.boolean().optional(),
});

export const createQuestionSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().min(1, 'Description is required'),
  type: questionTypeSchema,
  difficulty: questionDifficultySchema,
  category: questionCategorySchema,
  tags: z.array(z.string()).optional().default([]),
  options: z.array(questionOptionSchema).optional(),
  expectedAnswer: z.string().optional(),
  timeLimit: z.number().int().positive().optional(),
  points: z.number().int().positive().optional().default(10),
  rubricId: objectIdSchema.optional(),
});

export const updateQuestionSchema = createQuestionSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const getQuestionsQuerySchema = paginationSchema.extend({
  type: questionTypeSchema.optional(),
  difficulty: questionDifficultySchema.optional(),
  category: questionCategorySchema.optional(),
  tags: z.array(z.string()).optional(),
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
});

// ============================================
// Interview Validators
// ============================================

export const interviewStatusSchema = z.nativeEnum(InterviewStatus);
export const interviewTypeSchema = z.nativeEnum(InterviewType);

export const createInterviewSchema = z.object({
  candidateId: objectIdSchema,
  interviewerId: objectIdSchema.optional(),
  type: interviewTypeSchema,
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().optional(),
  questionIds: z.array(objectIdSchema).min(1, 'At least one question is required'),
  scheduledAt: z.coerce.date(),
  duration: z.number().int().positive().optional().default(60),
});

export const updateInterviewSchema = z.object({
  status: interviewStatusSchema.optional(),
  notes: z.string().optional(),
  scheduledAt: z.coerce.date().optional(),
});

export const submitAnswerSchema = z.object({
  interviewId: objectIdSchema,
  questionId: objectIdSchema,
  answer: z.string().min(1, 'Answer is required'),
});

// ============================================
// Evaluation Validators
// ============================================

export const evaluationStatusSchema = z.nativeEnum(EvaluationStatus);
export const rubricCriteriaTypeSchema = z.nativeEnum(RubricCriteriaType);

export const rubricScoringLevelSchema = z.object({
  level: z.number().int().min(1).max(5),
  label: z.string().min(1),
  description: z.string().min(1),
  minScore: z.number().min(0),
  maxScore: z.number().min(0),
});

export const rubricCriteriaSchema = z.object({
  type: rubricCriteriaTypeSchema,
  name: z.string().min(1).max(100),
  description: z.string().min(1),
  weight: z.number().min(0).max(100),
  maxScore: z.number().positive(),
  scoringGuidelines: z.array(rubricScoringLevelSchema).min(1),
});

export const createRubricSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().min(1, 'Description is required'),
  questionType: z.string().min(1),
  criteria: z.array(rubricCriteriaSchema).min(1, 'At least one criterion is required'),
  isDefault: z.boolean().optional().default(false),
}).refine(
  (data) => {
    const totalWeight = data.criteria.reduce((sum, c) => sum + c.weight, 0);
    return totalWeight === 100;
  },
  {
    message: 'Total weight of all criteria must equal 100',
    path: ['criteria'],
  }
);

export const createEvaluationSchema = z.object({
  interviewId: objectIdSchema,
  questionId: objectIdSchema,
  candidateAnswer: z.string().min(1, 'Candidate answer is required'),
  rubricId: objectIdSchema.optional(),
});

// ============================================
// Type exports for inferred types
// ============================================

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
export type GetQuestionsQuery = z.infer<typeof getQuestionsQuerySchema>;

export type CreateInterviewInput = z.infer<typeof createInterviewSchema>;
export type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;
export type SubmitAnswerInput = z.infer<typeof submitAnswerSchema>;

export type CreateRubricInput = z.infer<typeof createRubricSchema>;
export type CreateEvaluationInput = z.infer<typeof createEvaluationSchema>;
