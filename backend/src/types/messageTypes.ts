import { z } from 'zod';

// ===========================================
// Agent Message Types
// ===========================================
// These types define the contract between agents
// for microservices-ready communication

export const MessageTypeEnum = z.enum([
  'RESEARCH_REQUEST',
  'RESEARCH_COMPLETE',
  'QUESTION_GENERATED',
  'QUESTION_REJECTED',
  'QUESTION_APPROVED',
  'USER_REGENERATION_REQUEST',
  // V3 Coding Question Types
  'JD_ANALYSIS_REQUEST',
  'JD_ANALYSIS_COMPLETE',
  'CODING_RESEARCH_COMPLETE',
  'CODING_QUESTION_GENERATED',
  'CODING_QUESTION_REJECTED',
  'CODING_QUESTION_APPROVED',
]);

export type MessageType = z.infer<typeof MessageTypeEnum>;

// ===========================================
// Base Message Schema
// ===========================================
export const BaseMessageSchema = z.object({
  messageType: MessageTypeEnum,
  requestId: z.string().uuid(),
  timestamp: z.string().datetime(),
});

export type BaseMessage = z.infer<typeof BaseMessageSchema>;

// ===========================================
// Clarification Data (passed between agents)
// ===========================================
export const ClarificationDataSchema = z.object({
  conversationId: z.string(),
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant', 'system']),
    content: z.string(),
    timestamp: z.string().datetime().optional(),
  })),
  extractedRequirements: z.string().optional(),
  contextConfirmed: z.boolean().default(false),
});

export type ClarificationData = z.infer<typeof ClarificationDataSchema>;

// ===========================================
// User Requirements Schema
// ===========================================
export const UserRequirementsSchema = z.object({
  topic: z.string(),
  useCase: z.string(),
  difficultyLevel: z.enum(['easy', 'medium', 'hard', 'auto']),
  outputFormats: z.array(z.enum(['pdf', 'docx', 'json', 'csv', 'txt'])),
  questionsPerFile: z.number().min(1).max(100),
  questionTypes: z.array(z.enum(['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'])),
  additionalInstructions: z.string().optional(),
});

export type UserRequirements = z.infer<typeof UserRequirementsSchema>;

// ===========================================
// Research Data Schema
// ===========================================
export const ResearchDataSchema = z.object({
  existingQuestions: z.array(z.object({
    content: z.string(),
    source: z.string(),
    difficulty: z.string().optional(),
  })),
  topicCoverage: z.record(z.string(), z.array(z.string())),
  difficultyAnalysis: z.object({
    recommendedDistribution: z.record(z.string(), z.number()),
    benchmarks: z.array(z.string()),
  }),
  industryStandards: z.array(z.object({
    pattern: z.string(),
    description: z.string(),
    examples: z.array(z.string()),
  })).optional(),
  sources: z.array(z.object({
    title: z.string(),
    url: z.string(),
    snippet: z.string(),
  })),
  rawContent: z.string(),
});

export type ResearchData = z.infer<typeof ResearchDataSchema>;

// ===========================================
// Question Metadata Schema
// ===========================================
export const QuestionMetadataSchema = z.object({
  topic: z.string(),
  concept: z.string(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  type: z.enum(['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank']),
  tags: z.array(z.string()).optional(),
});

export type QuestionMetadata = z.infer<typeof QuestionMetadataSchema>;

// ===========================================
// Generated Question Schema
// ===========================================
export const GeneratedQuestionSchema = z.object({
  content: z.string(),
  type: z.enum(['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  concept: z.string(),
  explanation: z.string().optional(),
  options: z.array(z.object({
    text: z.string(),
    isCorrect: z.boolean(),
  })).optional(),
  correctAnswer: z.string().optional(),
});

export type GeneratedQuestion = z.infer<typeof GeneratedQuestionSchema>;

// ===========================================
// Judge Feedback Schema
// ===========================================
export const JudgeFeedbackSchema = z.object({
  issues: z.array(z.object({
    category: z.enum([
      'requirement_mismatch',
      'difficulty_mismatch',
      'clarity_issue',
      'accuracy_issue',
      'uniqueness_issue',
      'format_issue',
      'industry_standard_deviation',
    ]),
    description: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
  })),
  requiredChanges: z.array(z.string()),
  qualityGaps: z.array(z.string()),
  suggestions: z.array(z.string()),
  industryBenchmarkReferences: z.array(z.object({
    standard: z.string(),
    deviation: z.string(),
    recommendation: z.string(),
  })).optional(),
});

export type JudgeFeedback = z.infer<typeof JudgeFeedbackSchema>;

// ===========================================
// Quality Score Schema
// ===========================================
export const QualityScoreSchema = z.object({
  requirementsAlignment: z.number().min(0).max(100),
  researchAccuracy: z.number().min(0).max(100),
  difficultyMatch: z.number().min(0).max(100),
  uniqueness: z.number().min(0).max(100),
  clarityGrammar: z.number().min(0).max(100),
  industryStandardsComparison: z.number().min(0).max(100),
  overallScore: z.number().min(0).max(100),
});

export type QualityScore = z.infer<typeof QualityScoreSchema>;

// ===========================================
// Message Schemas
// ===========================================

/**
 * Research Request Message
 * Sent from Orchestrator to Research Agent
 */
export const ResearchRequestMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('RESEARCH_REQUEST'),
  payload: z.object({
    generationId: z.string(),
    clarificationData: ClarificationDataSchema,
    userRequirements: UserRequirementsSchema,
    topics: z.array(z.string()),
    sourceContentPreview: z.string(),
  }),
});

export type ResearchRequestMessage = z.infer<typeof ResearchRequestMessageSchema>;

/**
 * Research Complete Message
 * Sent from Research Agent to Question Generation Agent
 */
export const ResearchCompleteMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('RESEARCH_COMPLETE'),
  payload: z.object({
    generationId: z.string(),
    clarificationData: ClarificationDataSchema,
    userRequirements: UserRequirementsSchema,
    researchData: ResearchDataSchema,
  }),
});

export type ResearchCompleteMessage = z.infer<typeof ResearchCompleteMessageSchema>;

/**
 * Question Generated Message (per question)
 * Sent from Question Generation Agent to Judge Agent
 */
export const QuestionGeneratedMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('QUESTION_GENERATED'),
  questionId: z.string().uuid(),
  attemptNumber: z.number().min(1),
  payload: z.object({
    generationId: z.string(),
    question: GeneratedQuestionSchema,
    metadata: QuestionMetadataSchema,
    clarificationData: ClarificationDataSchema,
    userRequirements: UserRequirementsSchema,
    researchData: ResearchDataSchema,
    previousFeedback: JudgeFeedbackSchema.optional(),
  }),
});

export type QuestionGeneratedMessage = z.infer<typeof QuestionGeneratedMessageSchema>;

/**
 * Question Rejected Message
 * Sent from Judge Agent to Question Generation Agent
 */
export const QuestionRejectedMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('QUESTION_REJECTED'),
  questionId: z.string().uuid(),
  attemptNumber: z.number().min(1),
  payload: z.object({
    generationId: z.string(),
    originalQuestion: GeneratedQuestionSchema,
    feedback: JudgeFeedbackSchema,
    qualityScore: QualityScoreSchema,
    clarificationData: ClarificationDataSchema,
    userRequirements: UserRequirementsSchema,
    researchData: ResearchDataSchema,
    judgeResearchData: ResearchDataSchema.optional(), // Judge's own research
  }),
});

export type QuestionRejectedMessage = z.infer<typeof QuestionRejectedMessageSchema>;

/**
 * Question Approved Message
 * Sent from Judge Agent to Approval Queue
 */
export const QuestionApprovedMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('QUESTION_APPROVED'),
  questionId: z.string().uuid(),
  payload: z.object({
    generationId: z.string(),
    approvedQuestion: GeneratedQuestionSchema,
    qualityScore: QualityScoreSchema,
    metadata: QuestionMetadataSchema,
    attemptCount: z.number().min(1),
  }),
});

export type QuestionApprovedMessage = z.infer<typeof QuestionApprovedMessageSchema>;

/**
 * User Regeneration Request Message
 * Sent when user triggers regeneration from Review page
 */
export const UserRegenerationRequestMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('USER_REGENERATION_REQUEST'),
  payload: z.object({
    generationId: z.string(),
    selectedQuestionIds: z.array(z.string()),
    userFeedback: z.string(),
    newRequirements: z.record(z.string(), z.unknown()).optional(),
    originalClarificationData: ClarificationDataSchema,
    originalRequirements: UserRequirementsSchema,
    researchData: ResearchDataSchema,
    needsNewResearch: z.boolean().default(false),
  }),
});

export type UserRegenerationRequestMessage = z.infer<typeof UserRegenerationRequestMessageSchema>;

// ===========================================
// Message Factory Functions
// ===========================================
import { v4 as uuidv4 } from 'uuid';

export function createResearchRequest(
  generationId: string,
  clarificationData: ClarificationData,
  userRequirements: UserRequirements,
  topics: string[],
  sourceContentPreview: string
): ResearchRequestMessage {
  return {
    messageType: 'RESEARCH_REQUEST',
    requestId: uuidv4(),
    timestamp: new Date().toISOString(),
    payload: {
      generationId,
      clarificationData,
      userRequirements,
      topics,
      sourceContentPreview,
    },
  };
}

export function createResearchComplete(
  requestId: string,
  generationId: string,
  clarificationData: ClarificationData,
  userRequirements: UserRequirements,
  researchData: ResearchData
): ResearchCompleteMessage {
  return {
    messageType: 'RESEARCH_COMPLETE',
    requestId,
    timestamp: new Date().toISOString(),
    payload: {
      generationId,
      clarificationData,
      userRequirements,
      researchData,
    },
  };
}

export function createQuestionGenerated(
  requestId: string,
  generationId: string,
  question: GeneratedQuestion,
  metadata: QuestionMetadata,
  clarificationData: ClarificationData,
  userRequirements: UserRequirements,
  researchData: ResearchData,
  attemptNumber: number = 1,
  previousFeedback?: JudgeFeedback
): QuestionGeneratedMessage {
  return {
    messageType: 'QUESTION_GENERATED',
    requestId,
    questionId: uuidv4(),
    attemptNumber,
    timestamp: new Date().toISOString(),
    payload: {
      generationId,
      question,
      metadata,
      clarificationData,
      userRequirements,
      researchData,
      previousFeedback,
    },
  };
}

export function createQuestionRejected(
  requestId: string,
  questionId: string,
  attemptNumber: number,
  generationId: string,
  originalQuestion: GeneratedQuestion,
  feedback: JudgeFeedback,
  qualityScore: QualityScore,
  clarificationData: ClarificationData,
  userRequirements: UserRequirements,
  researchData: ResearchData,
  judgeResearchData?: ResearchData
): QuestionRejectedMessage {
  return {
    messageType: 'QUESTION_REJECTED',
    requestId,
    questionId,
    attemptNumber: attemptNumber + 1,
    timestamp: new Date().toISOString(),
    payload: {
      generationId,
      originalQuestion,
      feedback,
      qualityScore,
      clarificationData,
      userRequirements,
      researchData,
      judgeResearchData,
    },
  };
}

export function createQuestionApproved(
  requestId: string,
  questionId: string,
  generationId: string,
  approvedQuestion: GeneratedQuestion,
  qualityScore: QualityScore,
  metadata: QuestionMetadata,
  attemptCount: number
): QuestionApprovedMessage {
  return {
    messageType: 'QUESTION_APPROVED',
    requestId,
    questionId,
    timestamp: new Date().toISOString(),
    payload: {
      generationId,
      approvedQuestion,
      qualityScore,
      metadata,
      attemptCount,
    },
  };
}

export function createUserRegenerationRequest(
  generationId: string,
  selectedQuestionIds: string[],
  userFeedback: string,
  clarificationData: ClarificationData,
  userRequirements: UserRequirements,
  researchData: ResearchData,
  needsNewResearch: boolean = false,
  newRequirements?: Record<string, unknown>
): UserRegenerationRequestMessage {
  return {
    messageType: 'USER_REGENERATION_REQUEST',
    requestId: uuidv4(),
    timestamp: new Date().toISOString(),
    payload: {
      generationId,
      selectedQuestionIds,
      userFeedback,
      newRequirements,
      originalClarificationData: clarificationData,
      originalRequirements: userRequirements,
      researchData,
      needsNewResearch,
    },
  };
}

// ===========================================
// Message Validation Helpers
// ===========================================
export function validateMessage<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: z.ZodError } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, errors: result.error };
}

export function parseMessageType(data: unknown): MessageType | null {
  if (typeof data !== 'object' || data === null) return null;
  const obj = data as Record<string, unknown>;
  const result = MessageTypeEnum.safeParse(obj.messageType);
  return result.success ? result.data : null;
}


// ===========================================
// V3 Coding Question Schemas
// ===========================================
import {
  JDRequirementsSchema,
  JDRequirements,
  CodingResearchDataSchema,
  CodingResearchData,
  CodingQuestionSchema,
  CodingQuestion,
  CodingJudgeScoreSchema,
  CodingJudgeScore,
  CodingJudgeFeedbackSchema,
  CodingJudgeFeedback,
  CodeExecutionResult,
} from './codingQuestionTypes';

export {
  JDRequirements,
  CodingResearchData,
  CodingQuestion,
  CodingJudgeScore,
  CodingJudgeFeedback,
  CodeExecutionResult,
};

// ===========================================
// V3 JD Analysis Request
// ===========================================
export const JDAnalysisRequestMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('JD_ANALYSIS_REQUEST'),
  payload: z.object({
    generationId: z.string(),
    jdText: z.string(),
    jdRequirements: JDRequirementsSchema,
  }),
});
export type JDAnalysisRequestMessage = z.infer<typeof JDAnalysisRequestMessageSchema>;

// ===========================================
// V3 JD Analysis Complete
// ===========================================
export const JDAnalysisCompleteMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('JD_ANALYSIS_COMPLETE'),
  payload: z.object({
    generationId: z.string(),
    jdRequirements: JDRequirementsSchema,
    extractedTopics: z.array(z.string()),
    companyPatterns: z.array(z.string()),
    recommendedDifficulty: z.string(),
  }),
});
export type JDAnalysisCompleteMessage = z.infer<typeof JDAnalysisCompleteMessageSchema>;

// ===========================================
// V3 Coding Research Complete
// ===========================================
export const CodingResearchCompleteMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('CODING_RESEARCH_COMPLETE'),
  payload: z.object({
    generationId: z.string(),
    jdRequirements: JDRequirementsSchema,
    researchData: CodingResearchDataSchema,
  }),
});
export type CodingResearchCompleteMessage = z.infer<typeof CodingResearchCompleteMessageSchema>;

// ===========================================
// V3 Coding Question Generated
// ===========================================
export const CodingQuestionGeneratedMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('CODING_QUESTION_GENERATED'),
  questionId: z.string(),
  attemptNumber: z.number().min(1),
  payload: z.object({
    generationId: z.string(),
    question: CodingQuestionSchema,
    jdRequirements: JDRequirementsSchema,
    researchData: CodingResearchDataSchema,
    previousFeedback: CodingJudgeFeedbackSchema.optional(),
  }),
});
export type CodingQuestionGeneratedMessage = z.infer<typeof CodingQuestionGeneratedMessageSchema>;

// ===========================================
// V3 Coding Question Rejected
// ===========================================
export const CodingQuestionRejectedMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('CODING_QUESTION_REJECTED'),
  questionId: z.string(),
  attemptNumber: z.number().min(1),
  payload: z.object({
    generationId: z.string(),
    originalQuestion: CodingQuestionSchema,
    feedback: CodingJudgeFeedbackSchema,
    judgeScore: CodingJudgeScoreSchema,
    jdRequirements: JDRequirementsSchema,
    researchData: CodingResearchDataSchema,
  }),
});
export type CodingQuestionRejectedMessage = z.infer<typeof CodingQuestionRejectedMessageSchema>;

// ===========================================
// V3 Coding Question Approved
// ===========================================
export const CodingQuestionApprovedMessageSchema = BaseMessageSchema.extend({
  messageType: z.literal('CODING_QUESTION_APPROVED'),
  questionId: z.string(),
  payload: z.object({
    generationId: z.string(),
    approvedQuestion: CodingQuestionSchema,
    judgeScore: CodingJudgeScoreSchema,
    attemptCount: z.number(),
    executionResults: z.array(z.object({
      language: z.string(),
      status: z.string(),
      actualOutput: z.string().optional(),
      error: z.string().optional(),
      executionTimeMs: z.number().optional(),
    })).optional(),
  }),
});
export type CodingQuestionApprovedMessage = z.infer<typeof CodingQuestionApprovedMessageSchema>;

// ===========================================
// V3 Factory Functions
// ===========================================
export function createJDAnalysisRequest(
  requestId: string,
  generationId: string,
  jdText: string,
  jdRequirements: JDRequirements
): JDAnalysisRequestMessage {
  return {
    messageType: 'JD_ANALYSIS_REQUEST',
    requestId,
    timestamp: new Date().toISOString(),
    payload: { generationId, jdText, jdRequirements },
  };
}

export function createJDAnalysisComplete(
  requestId: string,
  generationId: string,
  jdRequirements: JDRequirements,
  extractedTopics: string[],
  companyPatterns: string[],
  recommendedDifficulty: string
): JDAnalysisCompleteMessage {
  return {
    messageType: 'JD_ANALYSIS_COMPLETE',
    requestId,
    timestamp: new Date().toISOString(),
    payload: { generationId, jdRequirements, extractedTopics, companyPatterns, recommendedDifficulty },
  };
}

export function createCodingResearchComplete(
  requestId: string,
  generationId: string,
  jdRequirements: JDRequirements,
  researchData: CodingResearchData
): CodingResearchCompleteMessage {
  return {
    messageType: 'CODING_RESEARCH_COMPLETE',
    requestId,
    timestamp: new Date().toISOString(),
    payload: { generationId, jdRequirements, researchData },
  };
}

export function createCodingQuestionGenerated(
  requestId: string,
  generationId: string,
  questionId: string,
  question: CodingQuestion,
  jdRequirements: JDRequirements,
  researchData: CodingResearchData,
  attemptNumber = 1,
  previousFeedback?: CodingJudgeFeedback
): CodingQuestionGeneratedMessage {
  return {
    messageType: 'CODING_QUESTION_GENERATED',
    requestId,
    questionId,
    attemptNumber,
    timestamp: new Date().toISOString(),
    payload: { generationId, question, jdRequirements, researchData, previousFeedback },
  };
}

export function createCodingQuestionRejected(
  requestId: string,
  questionId: string,
  attemptNumber: number,
  generationId: string,
  originalQuestion: CodingQuestion,
  feedback: CodingJudgeFeedback,
  judgeScore: CodingJudgeScore,
  jdRequirements: JDRequirements,
  researchData: CodingResearchData
): CodingQuestionRejectedMessage {
  return {
    messageType: 'CODING_QUESTION_REJECTED',
    requestId,
    questionId,
    attemptNumber: attemptNumber + 1,
    timestamp: new Date().toISOString(),
    payload: { generationId, originalQuestion, feedback, judgeScore, jdRequirements, researchData },
  };
}

export function createCodingQuestionApproved(
  requestId: string,
  questionId: string,
  generationId: string,
  approvedQuestion: CodingQuestion,
  judgeScore: CodingJudgeScore,
  attemptCount: number,
  executionResults?: CodeExecutionResult[]
): CodingQuestionApprovedMessage {
  return {
    messageType: 'CODING_QUESTION_APPROVED',
    requestId,
    questionId,
    timestamp: new Date().toISOString(),
    payload: { generationId, approvedQuestion, judgeScore, attemptCount, executionResults },
  };
}
