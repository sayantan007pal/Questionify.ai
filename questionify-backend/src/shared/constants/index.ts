/**
 * Shared constants used across frontend and backend
 */

// ============================================
// Application Constants
// ============================================

export const APP_NAME = 'Questionify';
export const APP_VERSION = '1.0.0';

// ============================================
// Pagination Defaults
// ============================================

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const MIN_PAGE_SIZE = 1;

// ============================================
// Authentication Constants
// ============================================

export const AUTH_TOKEN_PREFIX = 'Bearer';
export const AUTH_HEADER = 'Authorization';
export const REFRESH_TOKEN_COOKIE = 'refreshToken';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

// ============================================
// Interview Constants
// ============================================

export const DEFAULT_INTERVIEW_DURATION = 60; // minutes
export const MIN_INTERVIEW_DURATION = 15; // minutes
export const MAX_INTERVIEW_DURATION = 180; // minutes

export const MAX_QUESTIONS_PER_INTERVIEW = 20;
export const MIN_QUESTIONS_PER_INTERVIEW = 1;

// ============================================
// Evaluation Constants
// ============================================

export const EVALUATION_SCORE_MIN = 0;
export const EVALUATION_SCORE_MAX = 100;

export const RUBRIC_WEIGHT_MIN = 0;
export const RUBRIC_WEIGHT_MAX = 100;
export const RUBRIC_TOTAL_WEIGHT = 100;

export const AI_CONFIDENCE_THRESHOLD = 0.7;
export const EVALUATION_TIMEOUT_MS = 30000;

// ============================================
// File Upload Constants
// ============================================

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const ALLOWED_DOCUMENT_TYPES = ['application/pdf', 'text/plain', 'text/markdown'];

// ============================================
// Rate Limiting Constants
// ============================================

export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const RATE_LIMIT_MAX_REQUESTS = 100;

export const AUTH_RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
export const AUTH_RATE_LIMIT_MAX_REQUESTS = 5;

// ============================================
// API Routes
// ============================================

export const API_PREFIX = '/api/v1';

export const API_ROUTES = {
  // Auth routes
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
  },
  // User routes
  USERS: {
    BASE: '/users',
    PROFILE: '/users/profile',
    BY_ID: (id: string) => `/users/${id}`,
  },
  // Question routes
  QUESTIONS: {
    BASE: '/questions',
    BY_ID: (id: string) => `/questions/${id}`,
  },
  // Interview routes
  INTERVIEWS: {
    BASE: '/interviews',
    BY_ID: (id: string) => `/interviews/${id}`,
    START: (id: string) => `/interviews/${id}/start`,
    COMPLETE: (id: string) => `/interviews/${id}/complete`,
    SUBMIT_ANSWER: (id: string) => `/interviews/${id}/answer`,
  },
  // Evaluation routes
  EVALUATIONS: {
    BASE: '/evaluations',
    BY_ID: (id: string) => `/evaluations/${id}`,
    BY_INTERVIEW: (interviewId: string) => `/evaluations/interview/${interviewId}`,
    SUMMARY: (interviewId: string) => `/evaluations/interview/${interviewId}/summary`,
  },
  // Rubric routes
  RUBRICS: {
    BASE: '/rubrics',
    BY_ID: (id: string) => `/rubrics/${id}`,
    DEFAULT: (questionType: string) => `/rubrics/default/${questionType}`,
  },
  // Health check
  HEALTH: '/health',
} as const;

// ============================================
// Recommendation Thresholds
// ============================================

export const RECOMMENDATION_THRESHOLDS = {
  STRONG_HIRE: 85,
  HIRE: 70,
  NO_HIRE: 50,
  // Below 50 is STRONG_NO_HIRE
} as const;

// ============================================
// Scoring Level Labels
// ============================================

export const SCORING_LEVEL_LABELS = {
  5: 'Excellent',
  4: 'Good',
  3: 'Satisfactory',
  2: 'Needs Improvement',
  1: 'Poor',
} as const;
