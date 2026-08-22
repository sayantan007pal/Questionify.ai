import { Generation, Question, Conversation, IGenerationDocument, IQuestionDocument, RequestTracking } from '../../models';
import { aiAgentService, GeneratedQuestion, TopicExtractionResult } from '../ai';
import { webResearchService, ResearchResult } from '../research';
import { getQueueProvider, getPubSubProvider } from '../../providers/cloud';
import config from '../../config';
import logger from '../../config/logger';
import { AppError } from '../../utils';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import {
  createResearchRequest,
  ClarificationData,
  UserRequirements,
} from '../../types/messageTypes';

/**
 * Generation Status Update
 */
interface StatusUpdate {
  status: string;
  progress: number;
  message?: string;
}

/**
 * Question Generation Orchestrator
 * Coordinates the entire question generation workflow
 */
export class GenerationOrchestrator {
  private static instance: GenerationOrchestrator;

  private constructor() {}

  public static getInstance(): GenerationOrchestrator {
    if (!GenerationOrchestrator.instance) {
      GenerationOrchestrator.instance = new GenerationOrchestrator();
    }
    return GenerationOrchestrator.instance;
  }

  /**
   * Start a new generation process
   */
  async startGeneration(generationId: string): Promise<void> {
    logger.info(`Starting generation process for: ${generationId}`);

    const generation = await Generation.findById(generationId);
    if (!generation) {
      throw AppError.notFound('Generation not found');
    }

    try {
      // Update status to processing
      await this.updateStatus(generationId, {
        status: 'researching',
        progress: 5,
      });

      // Step 1: Extract topics from source content
      const topicAnalysis = await this.extractTopics(generation);
      await this.updateProgress(generationId, 15);

      // Step 2: Check if clarification is needed
      const needsClarification = await this.checkClarification(generation, topicAnalysis);
      
      if (needsClarification) {
        await this.updateStatus(generationId, {
          status: 'clarifying',
          progress: 20,
        });
        return; // Wait for user input
      }

      // Step 3: Perform web research
      await this.updateStatus(generationId, {
        status: 'researching',
        progress: 25,
      });
      
      const research = await this.performResearch(generation);
      await this.updateProgress(generationId, 40);

      // Step 4: Generate questions
      await this.updateStatus(generationId, {
        status: 'generating',
        progress: 50,
      });
      
      const questions = await this.generateQuestions(
        generation,
        topicAnalysis,
        research
      );
      await this.updateProgress(generationId, 75);

      // Step 5: Quality check
      const qualityResult = await aiAgentService.checkQuality(
        questions,
        research.rawContent.substring(0, 5000)
      );
      await this.updateProgress(generationId, 85);

      // Step 6: Save questions to database
      await this.saveQuestions(generationId, questions);
      await this.updateProgress(generationId, 95);

      // Step 7: Mark as completed
      await this.updateStatus(generationId, {
        status: 'completed',
        progress: 100,
      });

      logger.info(`Generation completed successfully: ${generationId}`);
    } catch (error) {
      logger.error(`Generation failed for ${generationId}:`, error);
      
      await this.updateStatus(generationId, {
        status: 'failed',
        progress: 0,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      });

      throw error;
    }
  }

  /**
   * Queue a generation job for async processing
   */
  async queueGenerationJob(generationId: string): Promise<string> {
    try {
      const queue = getQueueProvider();
      
      return await queue.sendMessage(config.queue.generationQueueUrl!, {
        type: 'generation',
        generationId,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.warn('Queue not available, processing synchronously');
      // If queue is not available, start synchronously
      await this.startGeneration(generationId);
      return 'sync';
    }
  }

  /**
   * Extract topics from source content
   */
  private async extractTopics(
    generation: IGenerationDocument
  ): Promise<TopicExtractionResult> {
    logger.info('Extracting topics from source content');

    const result = await aiAgentService.extractTopics(generation.sourceContent);

    // Update generation with extracted topics (with null-safety)
    if (result?.topics && Array.isArray(result.topics)) {
      generation.extractedTopics = result.topics.map(t => t.name);
    } else {
      logger.warn('AI returned invalid topics structure, using empty array');
      generation.extractedTopics = [];
      // Create a default result if AI returned invalid structure
      if (!result?.topics) {
        (result as TopicExtractionResult).topics = [];
      }
    }
    // Use atomic update to avoid VersionError
    await Generation.updateOne(
      { _id: generation._id },
      { $set: { extractedTopics: generation.extractedTopics } }
    );

    return result;
  }

  /**
   * Check if clarification is needed
   */
  private async checkClarification(
    generation: IGenerationDocument,
    topicAnalysis: TopicExtractionResult
  ): Promise<boolean> {
    const contentSummary = `
Topic: ${topicAnalysis.overallTheme}
Sub-topics: ${topicAnalysis.topics.map(t => t.name).join(', ')}
Estimated questions: ${topicAnalysis.estimatedQuestionCount}
    `.trim();

    const result = await aiAgentService.checkClarificationNeeded(
      generation.requirements.topic,
      generation.requirements.useCase,
      generation.requirements.difficultyLevel,
      contentSummary
    );

    if (result.needsClarification) {
      // Check if conversation already exists (from clarification flow)
      const existingConversation = await Conversation.findOne({ generationId: generation._id });
      
      if (!existingConversation) {
        // Create conversation with clarifying questions only if one doesn't exist
        const conversation = new Conversation({
          generationId: generation._id,
          messages: [{
            role: 'assistant',
            content: result.questions.join('\n\n'),
            timestamp: new Date(),
          }],
        });
        await conversation.save();
      }
    }

    return result.needsClarification;
  }

  /**
   * Perform web research
   */
  private async performResearch(
    generation: IGenerationDocument
  ): Promise<ResearchResult> {
    return webResearchService.performComprehensiveResearch(
      generation.requirements.topic,
      generation.requirements.difficultyLevel,
      generation.requirements.useCase
    );
  }

  /**
   * Generate questions using AI
   */
  private async generateQuestions(
    generation: IGenerationDocument,
    topicAnalysis: TopicExtractionResult,
    research: ResearchResult
  ): Promise<GeneratedQuestion[]> {
    const researchSummary = await webResearchService.getResearchSummary(research);

    const result = await aiAgentService.synthesizeQuestions(
      topicAnalysis,
      researchSummary,
      {
        topic: generation.requirements.topic,
        useCase: generation.requirements.useCase,
        difficulty: generation.requirements.difficultyLevel,
        questionTypes: generation.requirements.questionTypes,
        questionCount: generation.requirements.questionsPerFile,
        additionalInstructions: generation.requirements.additionalInstructions,
      }
    );

    // Validate that AI returned questions array
    if (!result || !result.questions || !Array.isArray(result.questions)) {
      logger.error('AI returned invalid questions structure:', JSON.stringify(result).substring(0, 500));
      throw new Error('AI failed to generate valid questions array');
    }

    logger.info(`Generated ${result.questions.length} questions successfully`);
    return result.questions;
  }

  /**
   * Save generated questions to database
   */
  private async saveQuestions(
    generationId: string,
    questions: GeneratedQuestion[]
  ): Promise<IQuestionDocument[]> {
    const questionDocs = questions.map((q, index) => ({
      generationId: new mongoose.Types.ObjectId(generationId),
      content: q.content,
      type: q.type,
      difficulty: q.difficulty,
      concept: q.concept,
      explanation: q.explanation,
      options: q.options,
      correctAnswer: q.correctAnswer,
      isEdited: false,
      order: index,
    }));

    return Question.insertMany(questionDocs);
  }

  /**
   * Update generation status
   */
  private async updateStatus(
    generationId: string,
    update: StatusUpdate
  ): Promise<void> {
    const updateData: Record<string, unknown> = {
      status: update.status,
      progress: update.progress,
    };

    if (update.message) {
      updateData.errorMessage = update.message;
    }

    await Generation.findByIdAndUpdate(generationId, updateData);

    // Publish status update event
    try {
      const pubsub = getPubSubProvider();
      await pubsub.publish(config.pubsub.generationTopicArn!, {
        type: 'status_update',
        generationId,
        ...update,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      // PubSub might not be available in development
      logger.debug('PubSub not available for status update');
    }
  }

  /**
   * Update generation progress
   */
  private async updateProgress(generationId: string, progress: number): Promise<void> {
    await Generation.findByIdAndUpdate(generationId, { progress });
  }

  /**
   * Continue generation after clarification
   */
  async continueAfterClarification(generationId: string): Promise<void> {
    const generation = await Generation.findById(generationId);
    if (!generation) {
      throw AppError.notFound('Generation not found');
    }

    if (generation.status !== 'clarifying') {
      throw AppError.badRequest('Generation is not in clarifying state');
    }

    // Resume the generation process
    await this.startGeneration(generationId);
  }

  /**
   * Regenerate specific questions
   */
  async regenerateQuestions(
    generationId: string,
    questionIds: string[]
  ): Promise<IQuestionDocument[]> {
    const generation = await Generation.findById(generationId);
    if (!generation) {
      throw AppError.notFound('Generation not found');
    }

    const questions = await Question.find({
      _id: { $in: questionIds },
      generationId,
    });

    const regenerated: IQuestionDocument[] = [];

    for (const question of questions) {
      const refined = await aiAgentService.refineQuestion(
        {
          content: question.content,
          type: question.type,
          difficulty: question.difficulty,
          concept: question.concept,
          explanation: question.explanation,
          options: question.options?.map(o => ({ text: o.text, isCorrect: o.isCorrect })),
          correctAnswer: question.correctAnswer,
        },
        'Please regenerate this question with a different approach while testing the same concept.',
        {
          topic: generation.requirements.topic,
          difficulty: generation.requirements.difficultyLevel,
          questionType: question.type,
        }
      );

      question.content = refined.content;
      question.explanation = refined.explanation;
      question.options = refined.options;
      question.correctAnswer = refined.correctAnswer;
      question.isEdited = true;

      await question.save();
      regenerated.push(question);
    }

    return regenerated;
  }

  // ===========================================
  // V2 Multi-Agent Flow Methods
  // ===========================================

  /**
   * Start the V2 multi-agent generation workflow
   * This publishes to the Research Agent queue instead of inline processing
   */
  async startMultiAgentGeneration(generationId: string): Promise<{ requestId: string }> {
    logger.info(`Starting V2 multi-agent generation for: ${generationId}`);

    // Atomically check status and lock to 'researching' to prevent race conditions
    const generation = await Generation.findOneAndUpdate(
      { 
        _id: generationId,
        status: { $in: ['pending', 'clarifying'] } // Only allow start if pending/clarifying
      },
      { 
        status: 'researching', 
        progress: 5 
      },
      { new: true }
    );

    if (!generation) {
      // If null, it means generation doesn't exist OR status was already 'researching'/'generating'
      // We check if it exists differently to give better error
      const exists = await Generation.findById(generationId);
      if (exists) {
         logger.warn(`Generation ${generationId} already started (race condition prevented)`);
         // Return existing tracking logic or throw. Throwing is safer.
         throw AppError.badRequest('Generation already in progress');
      }
      throw AppError.notFound('Generation not found');
    }

    try {
      // Generate unique request ID for tracking
      const requestId = uuidv4();

      // Step 1: Extract topics
      const topicAnalysis = await this.extractTopics(generation);

      // Step 2: Aggregate clarification data from conversation
      const clarificationData = await this.aggregateClarificationData(generationId);

      // Step 3: Build user requirements from generation
      const userRequirements = this.buildUserRequirements(generation);
      logger.info(
        `V2 generation questionsPerFile: ${userRequirements.questionsPerFile} for ${generationId}`
      );

      // Step 4: Create RequestTracking record
      await RequestTracking.create({
        requestId,
        userId: generation.userId,
        generationId: generation._id,
        status: 'researching',
        totalQuestions: generation.requirements.questionsPerFile || 10,
        approvedQuestions: 0,
        rejectedQuestions: 0,
        stuckQuestions: 0,
        stages: {
          clarification: {
            status: 'completed',
            conversationId: clarificationData.conversationId,
            messageCount: clarificationData.messages.length,
            contextConfirmed: clarificationData.contextConfirmed,
            completedAt: new Date(),
          },
          research: { status: 'pending' },
          generation: { status: 'pending' },
          review: { status: 'pending' },
        },
        clarificationData,
        userRequirements,
        sourceContentPreview: generation.sourceContent.substring(0, 5000),
        topics: topicAnalysis.topics.map(t => t.name),
      });

      // Step 5: Update generation status
      await this.updateStatus(generationId, {
        status: 'researching',
        progress: 10,
      });

      // Step 6: Publish to Research Agent queue
      await this.publishToResearchQueue(
        requestId,
        generationId,
        clarificationData,
        userRequirements,
        topicAnalysis.topics.map(t => t.name),
        generation.sourceContent.substring(0, 5000)
      );

      logger.info(`V2 generation initiated with requestId: ${requestId}`);
      return { requestId };

    } catch (error) {
      logger.error(`V2 generation failed for ${generationId}:`, error);
      
      await this.updateStatus(generationId, {
        status: 'failed',
        progress: 0,
        message: error instanceof Error ? error.message : 'Unknown error occurred',
      });

      throw error;
    }
  }

  /**
   * Aggregate clarification data from conversation
   */
  private async aggregateClarificationData(generationId: string): Promise<ClarificationData> {
    const conversation = await Conversation.findOne({ 
      generationId: new mongoose.Types.ObjectId(generationId) 
    });

    if (!conversation) {
      return {
        conversationId: '',
        messages: [],
        extractedRequirements: '',
        contextConfirmed: false,
      };
    }

    return {
      conversationId: conversation._id.toString(),
      messages: conversation.messages.map(m => ({
        role: m.role as 'user' | 'assistant' | 'system',
        content: m.content,
        timestamp: m.timestamp.toISOString(),
      })),
      extractedRequirements: this.extractRequirementsFromConversation(conversation.messages),
      contextConfirmed: true, // If we're starting generation, context is confirmed
    };
  }

  /**
   * Extract requirements from conversation messages
   */
  private extractRequirementsFromConversation(messages: Array<{ role: string; content: string }>): string {
    // Combine user messages to form the extracted requirements
    const userMessages = messages
      .filter(m => m.role === 'user')
      .map(m => m.content);
    
    return userMessages.join('\n\n');
  }

  /**
   * Build UserRequirements from generation document
   */
  private buildUserRequirements(generation: IGenerationDocument): UserRequirements {
    const validQuestionTypes = ['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'] as const;
    const validOutputFormats = ['pdf', 'docx', 'json', 'csv', 'txt'] as const;
    const validDifficulty = ['easy', 'medium', 'hard', 'auto'] as const;

    return {
      topic: generation.requirements.topic,
      useCase: generation.requirements.useCase,
      difficultyLevel: (validDifficulty.includes(generation.requirements.difficultyLevel as typeof validDifficulty[number]) 
        ? generation.requirements.difficultyLevel 
        : 'auto') as typeof validDifficulty[number],
      outputFormats: (generation.requirements.outputFormats || ['json']).filter(
        (f): f is typeof validOutputFormats[number] => validOutputFormats.includes(f as typeof validOutputFormats[number])
      ),
      questionsPerFile: generation.requirements.questionsPerFile || 10,
      questionTypes: (generation.requirements.questionTypes || ['mcq']).filter(
        (t): t is typeof validQuestionTypes[number] => validQuestionTypes.includes(t as typeof validQuestionTypes[number])
      ),
      additionalInstructions: generation.requirements.additionalInstructions,
    };
  }

  /**
   * Publish research request to Research Agent queue
   */
  private async publishToResearchQueue(
    requestId: string,
    generationId: string,
    clarificationData: ClarificationData,
    userRequirements: UserRequirements,
    topics: string[],
    sourceContentPreview: string
  ): Promise<void> {
    const queueUrl = config.queue.researchQueueUrl;
    
    if (!queueUrl) {
      throw new Error('Research queue URL not configured');
    }

    const message = createResearchRequest(
      generationId,
      clarificationData,
      userRequirements,
      topics,
      sourceContentPreview
    );

    // Override requestId to use the tracking ID
    (message as unknown as { requestId: string }).requestId = requestId;

    const queue = getQueueProvider();
    await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);
    
    logger.info(`Published research request to queue for generation ${generationId}`);
  }

  /**
   * Get the status of a multi-agent generation request
   */
  async getMultiAgentRequestStatus(requestId: string): Promise<{
    status: string;
    progress: number;
    totalQuestions: number;
    approvedQuestions: number;
    rejectedQuestions: number;
    stuckQuestions: number;
    stages: Record<string, unknown>;
  } | null> {
    const tracking = await RequestTracking.findOne({ requestId });
    
    if (!tracking) {
      return null;
    }

    // Calculate overall progress based on stages
    let progress = 0;
    if (tracking.stages.clarification.status === 'completed') progress += 15;
    if (tracking.stages.research.status === 'completed') progress += 25;
    if (tracking.stages.generation.status === 'completed') progress += 30;
    if (tracking.status === 'complete') {
      progress = 100;
    } else if (tracking.stages.review.status === 'in_progress') {
      // Calculate based on approved questions
      const reviewProgress = tracking.totalQuestions > 0 
        ? (tracking.approvedQuestions / tracking.totalQuestions) * 30
        : 0;
      progress = 70 + Math.round(reviewProgress);
    }

    return {
      status: tracking.status,
      progress,
      totalQuestions: tracking.totalQuestions,
      approvedQuestions: tracking.approvedQuestions,
      rejectedQuestions: tracking.rejectedQuestions,
      stuckQuestions: tracking.stuckQuestions,
      stages: tracking.stages,
    };
  }
}

export const generationOrchestrator = GenerationOrchestrator.getInstance();
export default generationOrchestrator;

