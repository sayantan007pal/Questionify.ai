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
 * Context check result
 */
export interface ContextCheckResult {
  hasFullContext: boolean;
  missingInformation: string[];
  confidence: number;
}

/**
 * Initial questions result
 */
export interface InitialQuestionsResult {
  questions: string;
}

/**
 * Generated question
 */
export interface GeneratedQuestion {
  content: string;
  type: string;
  difficulty: string;
  concept: string;
  explanation?: string;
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
      // Extract JSON from response with multiple fallback strategies
      let jsonStr = response.content.trim();
      
      // Strategy 1: Remove markdown code blocks if present
      const jsonCodeBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonCodeBlockMatch) {
        jsonStr = jsonCodeBlockMatch[1].trim();
      }
      
      // Strategy 2: Find JSON object or array boundaries
      if (!jsonStr.startsWith('{') && !jsonStr.startsWith('[')) {
        // Try to find the first { or [ and extract from there
        const objectStart = jsonStr.indexOf('{');
        const arrayStart = jsonStr.indexOf('[');
        
        let startIndex = -1;
        let isObject = true;
        
        if (objectStart !== -1 && (arrayStart === -1 || objectStart < arrayStart)) {
          startIndex = objectStart;
          isObject = true;
        } else if (arrayStart !== -1) {
          startIndex = arrayStart;
          isObject = false;
        }
        
        if (startIndex !== -1) {
          // Find the matching closing bracket
          const brackets = isObject ? ['{', '}'] : ['[', ']'];
          let depth = 0;
          let endIndex = -1;
          let inString = false;
          let escapeNext = false;
          
          for (let i = startIndex; i < jsonStr.length; i++) {
            const char = jsonStr[i];
            
            if (escapeNext) {
              escapeNext = false;
              continue;
            }
            
            if (char === '\\') {
              escapeNext = true;
              continue;
            }
            
            if (char === '"') {
              inString = !inString;
              continue;
            }
            
            if (!inString) {
              if (char === brackets[0]) depth++;
              else if (char === brackets[1]) {
                depth--;
                if (depth === 0) {
                  endIndex = i;
                  break;
                }
              }
            }
          }
          
          if (endIndex !== -1) {
            jsonStr = jsonStr.substring(startIndex, endIndex + 1);
          }
        }
      }
      
      // Strategy 3: Remove any trailing text after the JSON
      if (jsonStr.endsWith('}') || jsonStr.endsWith(']')) {
        // Good, already clean
      } else {
        // Find the last } or ] and trim there
        const lastBrace = jsonStr.lastIndexOf('}');
        const lastBracket = jsonStr.lastIndexOf(']');
        const lastIndex = Math.max(lastBrace, lastBracket);
        if (lastIndex !== -1) {
          jsonStr = jsonStr.substring(0, lastIndex + 1);
        }
      }

      return JSON.parse(jsonStr) as T;
    } catch (error) {
      logger.error('Failed to parse AI response as JSON:');
      logger.error(`Failed to parse AI response as JSON. Content Length: ${response.content.length}`);
      logger.error(`Raw response content: ${JSON.stringify(response.content.substring(0, 1000))}`);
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

    return this.generateAndParseJSON<TopicExtractionResult>(prompt, SYSTEM_PROMPT, {
      maxTokens: 20000
    });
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
   * Check if AI has full context from conversation
   */
  async checkIfHasFullContext(
    context: {
      topic: string;
      useCase: string;
      difficulty: string;
      sourceContentPreview: string;
    },
    conversationHistory: string
  ): Promise<ContextCheckResult> {
    logger.info('Checking if AI has full context');

    const prompt = `Based on the following information, determine if you have enough context to generate high-quality assessment questions.

REQUIREMENTS:
- Topic: ${context.topic}
- Use Case: ${context.useCase}
- Difficulty: ${context.difficulty}

SOURCE CONTENT PREVIEW:
${context.sourceContentPreview}

CONVERSATION HISTORY:
${conversationHistory}

Analyze whether you have sufficient information to:
1. Understand the exact scope and depth required
2. Know the target audience and their expected knowledge level
3. Identify specific topics/concepts to cover
4. Understand any special requirements or constraints

Set hasFullContext to true only if confidence is >= 80 and there's no critical missing information.

IMPORTANT: Respond with ONLY valid JSON. No additional text, explanations, or markdown formatting.
Required JSON structure:
{"hasFullContext":boolean,"missingInformation":["string"],"confidence":number}`;

    return this.generateAndParseJSON<ContextCheckResult>(prompt);
  }

  /**
   * Generate initial clarifying questions for a new generation
   */
  async generateInitialClarifyingQuestions(context: {
    topic: string;
    useCase: string;
    difficulty: string;
    sourceContentPreview: string;
  }): Promise<InitialQuestionsResult> {
    logger.info('Generating initial clarifying questions');

    const prompt = `You are starting a conversation to gather requirements for generating assessment questions.

INITIAL REQUIREMENTS:
- Topic: ${context.topic || 'Not specified'}
- Use Case: ${context.useCase || 'Not specified'}  
- Difficulty: ${context.difficulty || 'Not specified'}

SOURCE CONTENT PREVIEW:
${context.sourceContentPreview}

Generate 2-3 thoughtful clarifying questions to better understand:
1. The specific scope and focus areas within the topic
2. The target audience (students, professionals, certification prep, etc.)
3. Any specific concepts, chapters, or areas to emphasize or avoid
4. Preferred question formats and any special requirements

Be conversational and helpful. Don't ask about information that's already clearly provided.
Format your response as a friendly message with numbered questions.`;

    const provider = getLLMProvider();
    const response = await provider.generateCompletion(prompt, SYSTEM_PROMPT);
    
    return { questions: response.content };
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

    return this.generateAndParseJSON<QualityCheckResult>(prompt, SYSTEM_PROMPT, {
      maxTokens: 8000
    });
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

    return this.generateAndParseJSON<GeneratedQuestion>(prompt, SYSTEM_PROMPT, {
      maxTokens: 8000
    });
  }

  /**
   * Refine multiple questions based on feedback (for Judge Agent feedback loop)
   */
  async refineQuestions(
    questions: Array<GeneratedQuestion & { options: Array<{ text: string; isCorrect: boolean }> }>,
    feedback: string
  ): Promise<{ questions: GeneratedQuestion[] }> {
    logger.info(`Refining ${questions.length} questions based on feedback`);

    const prompt = `You are refining assessment questions based on quality feedback.

ORIGINAL QUESTIONS:
${JSON.stringify(questions, null, 2)}

FEEDBACK TO ADDRESS:
${feedback}

Please refine the questions to address all the feedback issues while maintaining:
- The original question type and format
- The target difficulty level
- Accurate content and explanations

IMPORTANT: Respond with ONLY valid JSON. No additional text, explanations, or markdown formatting.
Required JSON structure:
{"questions":[{"content":"string","type":"mcq|short_answer|long_answer|true_false|fill_blank","difficulty":"easy|medium|hard","concept":"string","explanation":"string","options":[{"text":"string","isCorrect":boolean}],"correctAnswer":"string"}]}`;

    return this.generateAndParseJSON<{ questions: GeneratedQuestion[] }>(prompt, SYSTEM_PROMPT, {
      maxTokens: 4000,
      temperature: 0.5,
    });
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

