/**
 * Database models exports
 * 
 * Central export point for all Mongoose models used in the application.
 * Models are organized by domain: Users, Generations, Questions, Conversations.
 */

// ============================================
// User Management
// ============================================
export { 
  UserModel, 
  type IUserDocument,
  type IUser,
  type IUserProfile,
  type IUserPreferences,
  type IUserSubscription,
  type IUserUsage,
} from './User.model';

// ============================================
// Question Generation Pipeline
// ============================================
export { 
  GenerationModel,
  type IGenerationDocument,
  type IGeneration,
  type GenerationStatus,
  type IGenerationInput,
  type IGenerationChat,
  type IRefinedRequirements,
  type IGenerationResearch,
  type IGenerationProgress,
  type IGenerationError,
} from './Generation.model';

// ============================================
// Generated Questions
// ============================================
export { 
  GeneratedQuestionModel,
  QuestionModel, // Backward compatibility alias
  type IGeneratedQuestionDocument,
  type IQuestionDocument, // Backward compatibility alias
  type IGeneratedQuestion,
  type IQuestionContent,
  type IQuestionMetadata,
  type IQuestionQuality,
  type IUserFeedback,
  type QuestionType,
  type BloomLevel,
  type DifficultyLevel,
} from './Question.model';

// ============================================
// Conversation / Clarification Flow
// ============================================
export { 
  ConversationModel,
  type IConversationDocument,
  type IConversation,
  type IMessage,
  type IMessageMetadata,
  type IConversationContext,
  type IPendingClarification,
  type IResolvedIssue,
  type MessageRole,
  type ConversationStage,
} from './Conversation.model';

// ============================================
// Legacy Exports (Backward Compatibility)
// ============================================
// These exports maintain compatibility with existing code
// that may reference the old model structure

export { InterviewModel, type IInterviewDocument } from './Interview.model';
export {
  RubricModel,
  EvaluationModel,
  type IRubricDocument,
  type IEvaluationDocument,
} from './Evaluation.model';
