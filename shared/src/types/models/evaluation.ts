/**
 * Evaluation and Rubric-related type definitions
 * Supports Rubric-Based AI Evaluation
 */

export enum EvaluationStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum RubricCriteriaType {
  CORRECTNESS = 'correctness',
  CODE_QUALITY = 'code_quality',
  PROBLEM_SOLVING = 'problem_solving',
  COMMUNICATION = 'communication',
  SYSTEM_DESIGN = 'system_design',
  OPTIMIZATION = 'optimization',
  BEST_PRACTICES = 'best_practices',
  EDGE_CASES = 'edge_cases',
  TIME_COMPLEXITY = 'time_complexity',
  SPACE_COMPLEXITY = 'space_complexity',
}

export interface IRubricCriteria {
  id: string;
  type: RubricCriteriaType;
  name: string;
  description: string;
  weight: number; // 0-100, sum of all criteria weights should be 100
  maxScore: number;
  scoringGuidelines: IRubricScoringLevel[];
}

export interface IRubricScoringLevel {
  level: number;
  label: string; // e.g., "Excellent", "Good", "Satisfactory", "Needs Improvement", "Poor"
  description: string;
  minScore: number;
  maxScore: number;
}

export interface IRubric {
  id: string;
  name: string;
  description: string;
  questionType: string;
  criteria: IRubricCriteria[];
  isDefault: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IRubricCreate {
  name: string;
  description: string;
  questionType: string;
  criteria: Omit<IRubricCriteria, 'id'>[];
  isDefault?: boolean;
}

export interface ICriteriaScore {
  criteriaId: string;
  criteriaType: RubricCriteriaType;
  score: number;
  maxScore: number;
  weight: number;
  weightedScore: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface IEvaluation {
  id: string;
  interviewId: string;
  questionId: string;
  rubricId: string;
  candidateAnswer: string;
  status: EvaluationStatus;
  criteriaScores: ICriteriaScore[];
  overallScore: number; // 0-100
  overallFeedback: string;
  strengths: string[];
  areasForImprovement: string[];
  aiModelUsed: string;
  aiConfidenceScore: number; // 0-1
  processingTimeMs: number;
  rawAIResponse?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IEvaluationRequest {
  interviewId: string;
  questionId: string;
  candidateAnswer: string;
  rubricId?: string; // If not provided, use default rubric for question type
}

export interface IEvaluationSummary {
  interviewId: string;
  totalQuestions: number;
  evaluatedQuestions: number;
  overallScore: number;
  scoresByCategory: Record<string, number>;
  topStrengths: string[];
  keyImprovements: string[];
  recommendation: 'strong_hire' | 'hire' | 'no_hire' | 'strong_no_hire';
  confidenceLevel: 'high' | 'medium' | 'low';
}
