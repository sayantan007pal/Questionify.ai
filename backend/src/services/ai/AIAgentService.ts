import { getLLMProvider } from '../../providers/llm';
import { ILLMOptions, ILLMResponse } from '../../types';
import {
  SYSTEM_PROMPT,
  TOPIC_EXTRACTION_PROMPT,
  CLARIFICATION_PROMPT,
  QUESTION_SYNTHESIS_PROMPT,
  QUALITY_CHECK_PROMPT,
  REFINEMENT_PROMPT,
  CONVERSATION_PROMPT,
  fillPromptTemplate,
} from './prompts';
import logger from '../../config/logger';

/**
 * Topic extraction result
 */
export interface TopicExtractionResult {
  topics: Array<{
    name: string;
    subTopics: string[];
    keyTerms: string[];
    relationships: string[];
    misconceptions: string[];
  }>;
  overallTheme: string;
  suggestedDifficulty: string;
  estimatedQuestionCount: number;
}

/**
 * Clarification result
 */
export interface ClarificationResult {
  needsClarification: boolean;
  questions: string[];
  reasoning: string;
}

/**
 * Generated question
 */
export interface GeneratedQuestion {
  content: string;
  type: string;
  difficulty: string;
  concept: string;
  explanation: string;
  options?: Array<{ text: string; isCorrect: boolean }>;
  correctAnswer?: string;
}

/**
 * Quality check result
 */
export interface QualityCheckResult {
  overallScore: number;
  questionsNeedingRevision: number[];
  evaluations: Array<{
    questionIndex: number;
    uniqueness: number;
    clarity: number;
    depth: number;
    difficultyAlignment: number;
    conceptCoverage: number;
    issues: string[];
    suggestions: string[];
  }>;
  missingConcepts: string[];
  overallFeedback: string;
}

/**
 * AI Agent Service
 * Manages all AI-powered operations for question generation
 */
export class AIAgentService {
  private static instance: AIAgentService;

  private constructor() {}

  public static getInstance(): AIAgentService {
    if (!AIAgentService.instance) {
      AIAgentService.instance = new AIAgentService();
    }
    return AIAgentService.instance;
  }

  /**
   * Generate a completion and parse JSON response
   */
  private async generateAndParseJSON<T>(
    prompt: string,
    systemPrompt: string = SYSTEM_PROMPT,
    options?: ILLMOptions
  ): Promise<T> {
    const provider = getLLMProvider();
    
    const response = await provider.generateCompletion(
      prompt,
      systemPrompt,
      options
    );

    try {
      // Extract JSON from response (handle markdown code blocks)
      let jsonStr = response.content;
      
      // Remove markdown code blocks if present
      const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonStr = jsonMatch[1];
      }

      return JSON.parse(jsonStr.trim()) as T;
    } catch (error) {
      logger.error('Failed to parse AI response as JSON:', response.content);
      throw new Error('Failed to parse AI response');
    }
  }

  /**
   * Extract topics from source content
   */
  async extractTopics(content: string): Promise<TopicExtractionResult> {
    logger.info('Extracting topics from source content');

    const prompt = fillPromptTemplate(TOPIC_EXTRACTION_PROMPT, {
      content: content.substring(0, 10000), // Limit content length
    });

    return this.generateAndParseJSON<TopicExtractionResult>(prompt);
  }

  /**
   * Check if clarification is needed
   */
  async checkClarificationNeeded(
    topic: string,
    useCase: string,
    difficulty: string,
    contentSummary: string
  ): Promise<ClarificationResult> {
    logger.info('Checking if clarification is needed');

    const prompt = fillPromptTemplate(CLARIFICATION_PROMPT, {
      topic,
      useCase,
      difficulty,
      contentSummary: contentSummary.substring(0, 2000),
    });

    return this.generateAndParseJSON<ClarificationResult>(prompt);
  }

  /**
   * Generate questions based on requirements and research
   */
  async synthesizeQuestions(
    topicAnalysis: TopicExtractionResult,
    researchInsights: string,
    requirements: {
      topic: string;
      useCase: string;
      difficulty: string;
      questionTypes: string[];
      questionCount: number;
      additionalInstructions?: string;
    }
  ): Promise<{ questions: GeneratedQuestion[] }> {
    logger.info(`Synthesizing ${requirements.questionCount} questions`);

    const prompt = fillPromptTemplate(QUESTION_SYNTHESIS_PROMPT, {
      topicAnalysis: JSON.stringify(topicAnalysis),
      researchInsights,
      topic: requirements.topic,
      useCase: requirements.useCase,
      difficulty: requirements.difficulty,
      questionTypes: requirements.questionTypes.join(', '),
      questionCount: String(requirements.questionCount),
      additionalInstructions: requirements.additionalInstructions || 'None',
    });

    return this.generateAndParseJSON<{ questions: GeneratedQuestion[] }>(prompt, SYSTEM_PROMPT, {
      maxTokens: 8000,
      temperature: 0.7,
    });
  }

  /**
   * Check quality of generated questions
   */
  async checkQuality(
    questions: GeneratedQuestion[],
    researchResults: string
  ): Promise<QualityCheckResult> {
    logger.info('Checking question quality');

    const prompt = fillPromptTemplate(QUALITY_CHECK_PROMPT, {
      questions: JSON.stringify(questions),
      researchResults,
    });

    return this.generateAndParseJSON<QualityCheckResult>(prompt);
  }

  /**
   * Refine a question based on feedback
   */
  async refineQuestion(
    question: GeneratedQuestion,
    feedback: string,
    requirements: {
      topic: string;
      difficulty: string;
      questionType: string;
    }
  ): Promise<GeneratedQuestion> {
    logger.info('Refining question based on feedback');

    const prompt = fillPromptTemplate(REFINEMENT_PROMPT, {
      question: JSON.stringify(question),
      feedback,
      topic: requirements.topic,
      difficulty: requirements.difficulty,
      questionType: requirements.questionType,
    });

    return this.generateAndParseJSON<GeneratedQuestion>(prompt);
  }

  /**
   * Continue clarification conversation
   */
  async continueConversation(
    context: {
      topic: string;
      useCase: string;
      difficulty: string;
      previousClarifications: string;
    },
    userMessage: string
  ): Promise<ILLMResponse> {
    logger.info('Continuing clarification conversation');

    const prompt = fillPromptTemplate(CONVERSATION_PROMPT, {
      topic: context.topic,
      useCase: context.useCase,
      difficulty: context.difficulty,
      previousClarifications: context.previousClarifications,
      userMessage,
    });

    const provider = getLLMProvider();
    return provider.generateCompletion(prompt, SYSTEM_PROMPT);
  }
}

export const aiAgentService = AIAgentService.getInstance();
export default aiAgentService;
