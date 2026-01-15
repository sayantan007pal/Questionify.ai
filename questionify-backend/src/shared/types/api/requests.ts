/**
 * API Request type definitions
 */

import type { IUserCreate, IUserUpdate, UserRole } from '../models/user';
import type { IQuestionCreate, IQuestionUpdate, QuestionCategory, QuestionDifficulty, QuestionType } from '../models/question';
import type { IInterviewCreate, IInterviewUpdate, InterviewType } from '../models/interview';
import type { IEvaluationRequest, IRubricCreate } from '../models/evaluation';

// ============================================
// Authentication Requests
// ============================================

export interface ILoginRequest {
  email: string;
  password: string;
}

export interface IRegisterRequest extends IUserCreate {
  confirmPassword: string;
}

export interface IRefreshTokenRequest {
  refreshToken: string;
}

export interface IForgotPasswordRequest {
  email: string;
}

export interface IResetPasswordRequest {
  token: string;
  password: string;
  confirmPassword: string;
}

// ============================================
// User Requests
// ============================================

export interface IGetUsersRequest {
  page?: number;
  limit?: number;
  role?: UserRole;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export type ICreateUserRequest = IUserCreate;
export type IUpdateUserRequest = IUserUpdate;

// ============================================
// Question Requests
// ============================================

export interface IGetQuestionsRequest {
  page?: number;
  limit?: number;
  type?: QuestionType;
  difficulty?: QuestionDifficulty;
  category?: QuestionCategory;
  tags?: string[];
  search?: string;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export type ICreateQuestionRequest = IQuestionCreate;
export type IUpdateQuestionRequest = IQuestionUpdate;

// ============================================
// Interview Requests
// ============================================

export interface IGetInterviewsRequest {
  page?: number;
  limit?: number;
  candidateId?: string;
  interviewerId?: string;
  type?: InterviewType;
  status?: string;
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export type ICreateInterviewRequest = IInterviewCreate;
export type IUpdateInterviewRequest = IInterviewUpdate;

export interface ISubmitAnswerRequest {
  interviewId: string;
  questionId: string;
  answer: string;
}

// ============================================
// Evaluation Requests
// ============================================

export type ICreateEvaluationRequest = IEvaluationRequest;
export type ICreateRubricRequest = IRubricCreate;

export interface IGetEvaluationsRequest {
  interviewId?: string;
  questionId?: string;
  page?: number;
  limit?: number;
}
