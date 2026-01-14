/**
 * API Response type definitions
 */

import type { IUser, IUserProfile } from '../models/user';
import type { IQuestion } from '../models/question';
import type { IInterview, IInterviewWithDetails } from '../models/interview';
import type { IEvaluation, IEvaluationSummary, IRubric } from '../models/evaluation';

// ============================================
// Base Response Types
// ============================================

export interface IApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: IApiError;
}

export interface IApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  stack?: string;
}

export interface IPaginatedResponse<T> {
  items: T[];
  pagination: IPaginationMeta;
}

export interface IPaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// ============================================
// Authentication Responses
// ============================================

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ILoginResponse {
  user: IUserProfile;
  tokens: IAuthTokens;
}

export interface IRegisterResponse extends ILoginResponse {}

export interface IRefreshTokenResponse {
  tokens: IAuthTokens;
}

// ============================================
// User Responses
// ============================================

export type IGetUserResponse = IUser;
export type IGetUsersResponse = IPaginatedResponse<IUser>;
export type ICreateUserResponse = IUser;
export type IUpdateUserResponse = IUser;
export type IGetProfileResponse = IUserProfile;

// ============================================
// Question Responses
// ============================================

export type IGetQuestionResponse = IQuestion;
export type IGetQuestionsResponse = IPaginatedResponse<IQuestion>;
export type ICreateQuestionResponse = IQuestion;
export type IUpdateQuestionResponse = IQuestion;

// ============================================
// Interview Responses
// ============================================

export type IGetInterviewResponse = IInterviewWithDetails;
export type IGetInterviewsResponse = IPaginatedResponse<IInterviewWithDetails>;
export type ICreateInterviewResponse = IInterview;
export type IUpdateInterviewResponse = IInterview;

// ============================================
// Evaluation Responses
// ============================================

export type IGetEvaluationResponse = IEvaluation;
export type IGetEvaluationsResponse = IPaginatedResponse<IEvaluation>;
export type ICreateEvaluationResponse = IEvaluation;
export type IGetEvaluationSummaryResponse = IEvaluationSummary;

export type IGetRubricResponse = IRubric;
export type IGetRubricsResponse = IPaginatedResponse<IRubric>;
export type ICreateRubricResponse = IRubric;

// ============================================
// Health Check Response
// ============================================

export interface IHealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  version: string;
  uptime: number;
  timestamp: string;
  services: {
    database: 'connected' | 'disconnected';
    storage?: 'connected' | 'disconnected';
    queue?: 'connected' | 'disconnected';
    ai?: 'connected' | 'disconnected';
  };
}
