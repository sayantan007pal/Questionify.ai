import { BaseAgent, QueueMessage } from './IAgent';
import { getQueueProvider } from '../../providers/cloud';
import { aiAgentService } from '../ai';
import config from '../../config';
import logger from '../../config/logger';
import { RequestTracking, Question, Generation } from '../../models';
import { v4 as uuidv4 } from 'uuid';
import { NonRetryableError } from '../../utils/AppError';
import { checkRequestComplete, markRequestFailed, recordQuestionStuck } from './requestCompletion';
import {
  ResearchCompleteMessageSchema,
  ResearchCompleteMessage,
  QuestionRejectedMessageSchema,
  QuestionRejectedMessage,
  createQuestionGenerated,
  ResearchData,
  ClarificationData,
  UserRequirements,
  JudgeFeedback,
  QuestionMetadata,
  GeneratedQuestion,
} from '../../types/messageTypes';

/**
 * Question Generation Agent
 * 
 * Consumes RESEARCH_COMPLETE and QUESTION_REJECTED messages,
 * generates unique questions using AI, and publishes individual
 * QUESTION_GENERATED messages to the Judge queue.
 * 
 * Key feature: Incorporates Judge feedback for rejected questions.
 * 
 * Microservices-ready: Can be extracted to its own service.
 */
export class QuestionGenerationAgent extends BaseAgent {
  readonly name = 'QuestionGenerationAgent';
  readonly version = '1.0.0';

  /**
   * Process a message (either research complete or feedback)
   */
  async processMessage(message: QueueMessage): Promise<void> {
    const startTime = Date.now();
    
    try {
      const messageType = (message.body as Record<string, unknown>)?.messageType;
      
      if (messageType === 'RESEARCH_COMPLETE') {
        await this.handleResearchComplete(message);
      } else if (messageType === 'QUESTION_REJECTED') {
        await this.handleQuestionRejected(message);
      } else {
        logger.warn(`${this.name}: Unknown message type: ${messageType}`);
        return;
      }

      const processingTime = Date.now() - startTime;
      this.recordProcessingSuccess(processingTime);
      
    } catch (error) {
      logger.error(`${this.name}: Failed to process message`, error);
      this.recordProcessingFailure();
      throw error;
    }
  }

  /**
   * Handle research complete - generate questions one at a time
   */
  private async handleResearchComplete(message: QueueMessage): Promise<void> {
    const validation = ResearchCompleteMessageSchema.safeParse(message.body);
    if (!validation.success) {
      logger.error(`${this.name}: Invalid RESEARCH_COMPLETE schema`, validation.error);
      throw new NonRetryableError('An internal error stopped this step. Please try again.');
    }

    const researchMsg: ResearchCompleteMessage = validation.data;
    const { generationId, clarificationData, userRequirements, researchData } = researchMsg.payload;
    const totalQuestions = userRequirements.questionsPerFile;

    logger.info(
      `${this.name}: Generating ${totalQuestions} questions for ${generationId} (one at a time)`
    );
    logger.info(`[TRACE] QuestionGeneration questionsPerFile: ${totalQuestions}`);

    await this.updateGenerationStatus(researchMsg.requestId, 'in_progress');
    await this.initGenerationProgress(researchMsg.requestId, totalQuestions);

    const researchSummary = await this.buildResearchSummary(researchData);
    const generation = await Generation.findById(generationId).select('sourceContent').lean();
    if (!generation) throw new Error(`Generation ${generationId} no longer exists`);
    const chat = clarificationData.messages.map(m => `${m.role}: ${m.content}`).join('\n');
    const alreadyGeneratedConcepts: string[] = [];
    let successCount = 0;

    for (let i = 0; i < totalQuestions; i++) {
      const questionNumber = i + 1;
      logger.info(`${this.name}: Generating question ${questionNumber}/${totalQuestions}`);

      try {
        const question = await this.generateSingleQuestion(
          userRequirements,
          researchData,
          researchSummary,
          questionNumber,
          totalQuestions,
          alreadyGeneratedConcepts,
          generation.sourceContent,
          chat
        );

        if (!question) {
          logger.warn(`${this.name}: Failed to generate question ${questionNumber}, skipping`);
          continue;
        }

        const metadata: QuestionMetadata = {
          topic: userRequirements.topic,
          concept: question.concept,
          difficulty: question.difficulty as 'easy' | 'medium' | 'hard',
          type: question.type,
          tags: [],
        };

        const questionId = uuidv4();
        await this.createQuestionRecord(
          generationId,
          researchMsg.requestId,
          questionId,
          question,
          i
        );

        await this.publishToJudge(
          researchMsg.requestId,
          generationId,
          questionId,
          question,
          metadata,
          clarificationData,
          userRequirements,
          researchData,
          1
        );

        await this.recordQuestionGenerated(researchMsg.requestId, successCount === 0);
        alreadyGeneratedConcepts.push(question.concept);
        successCount++;

        logger.info(
          `${this.name}: Question ${questionNumber} generated and sent to judge: ${question.concept}`
        );
      } catch (error) {
        logger.error(`${this.name}: Error generating question ${questionNumber}:`, error);
        if (error instanceof NonRetryableError) {
          if (successCount === 0) throw error;
          break; // keep the questions we have
        }
      }
    }

    await this.markGenerationStageComplete(researchMsg.requestId, successCount, totalQuestions);
    logger.info(
      `${this.name}: Completed generation: ${successCount}/${totalQuestions} questions generated`
    );
  }

  /**
   * Handle question rejected - regenerate with feedback
   */
  private async handleQuestionRejected(message: QueueMessage): Promise<void> {
    const validation = QuestionRejectedMessageSchema.safeParse(message.body);
    if (!validation.success) {
      logger.error(`${this.name}: Invalid QUESTION_REJECTED schema`, validation.error);
      // It cannot be regenerated from a broken message: count it as stuck so the request still finishes
      const { requestId, questionId } = (message.body ?? {}) as { requestId?: string; questionId?: string };
      if (requestId && questionId) await recordQuestionStuck(requestId, questionId);
      return;
    }

    const rejectionMsg: QuestionRejectedMessage = validation.data;
    const { 
      generationId, 
      originalQuestion, 
      feedback, 
      clarificationData, 
      userRequirements, 
      researchData,
      judgeResearchData,
    } = rejectionMsg.payload;

    const attemptNumber = rejectionMsg.attemptNumber;
    const maxAttempts = config.agents.maxRegenerationAttempts;

    logger.info(`${this.name}: Regenerating question ${rejectionMsg.questionId} (attempt ${attemptNumber})`);

    // Check if max attempts reached
    if (attemptNumber > maxAttempts) {
      logger.warn(`${this.name}: Question ${rejectionMsg.questionId} exceeded max attempts (${maxAttempts})`);
      await this.markQuestionStuck(rejectionMsg.questionId, rejectionMsg.requestId);
      return;
    }

    // Update question status
    await Question.findOneAndUpdate(
      { questionId: rejectionMsg.questionId },
      { 
        $set: { 
          status: 'regenerating',
          currentVersion: attemptNumber,
        }
      }
    );

    // Regenerate question incorporating feedback
    const regeneratedQuestion = await this.regenerateWithFeedback(
      originalQuestion,
      feedback,
      userRequirements,
      researchData,
      judgeResearchData
    );

    const metadata: QuestionMetadata = {
      topic: userRequirements.topic,
      concept: regeneratedQuestion.concept,
      difficulty: regeneratedQuestion.difficulty as 'easy' | 'medium' | 'hard',
      type: regeneratedQuestion.type,
      tags: [],
    };

    // Update question record
    await Question.findOneAndUpdate(
      { questionId: rejectionMsg.questionId },
      {
        $set: {
          content: regeneratedQuestion.content,
          type: regeneratedQuestion.type,
          difficulty: regeneratedQuestion.difficulty,
          concept: regeneratedQuestion.concept,
          explanation: regeneratedQuestion.explanation,
          // Mongoose skips undefined in $set, which would keep the old question's answer
          options: regeneratedQuestion.options ?? [],
          correctAnswer: regeneratedQuestion.correctAnswer ?? '',
          status: 'reviewing',
        }
      }
    );

    // Publish regenerated question to Judge
    await this.publishToJudge(
      rejectionMsg.requestId,
      generationId,
      rejectionMsg.questionId,
      regeneratedQuestion,
      metadata,
      clarificationData,
      userRequirements,
      researchData,
      attemptNumber,
      feedback
    );
  }

  /**
   * Generate a single question using AI (with diversity from prior questions)
   */
  private async generateSingleQuestion(
    requirements: UserRequirements,
    researchData: ResearchData,
    researchSummary: string,
    questionNumber: number,
    totalQuestions: number,
    alreadyGeneratedConcepts: string[],
    sourceMaterial: string,
    chat: string
  ): Promise<GeneratedQuestion | null> {
    const maxRetries = 3;
    const diversityNote = alreadyGeneratedConcepts.length > 0
      ? `\n\nAlready covered concepts (do NOT repeat):\n${alreadyGeneratedConcepts.map((c, i) => `${i + 1}. ${c}`).join('\n')}`
      : '\n\nThis is the first question — establish strong coverage of a core concept.';

    const additionalInstructions = [
      requirements.additionalInstructions || '',
      chat && `What the user told us in the chat:\n${chat}\n`,
      `Generate exactly 1 question. This is question ${questionNumber} of ${totalQuestions}.`,
      diversityNote,
    ].filter(Boolean).join('\n');

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const questions = await this.generateQuestions(
          requirements,
          researchData,
          researchSummary,
          sourceMaterial,
          1,
          additionalInstructions
        );

        if (questions.length > 0 && questions[0]) {
          return questions[0];
        }

        logger.warn(
          `${this.name}: No valid question returned for ${questionNumber} (attempt ${attempt}/${maxRetries})`
        );
      } catch (error) {
        logger.error(
          `${this.name}: Error on attempt ${attempt} for question ${questionNumber}:`,
          error
        );
        if (error instanceof NonRetryableError) throw error;
      }

      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }

    return null;
  }

  /**
   * Generate questions using AI
   */
  private async generateQuestions(
    requirements: UserRequirements,
    researchData: ResearchData,
    researchSummary: string,
    sourceMaterial: string,
    questionCount?: number,
    additionalInstructions?: string
  ): Promise<GeneratedQuestion[]> {
    const count = questionCount ?? requirements.questionsPerFile;
    // Build topic analysis from research data
    const topicAnalysis = {
      topics: Object.keys(researchData.topicCoverage || {}).map(topic => ({
        name: topic,
        subTopics: researchData.topicCoverage[topic] || [],
        keyTerms: [],
        relationships: [],
        misconceptions: [],
      })),
      overallTheme: requirements.topic,
      suggestedDifficulty: requirements.difficultyLevel,
      estimatedQuestionCount: count,
    };

    // Use AIAgentService to synthesize questions
    const result = await aiAgentService.synthesizeQuestions(
      topicAnalysis,
      researchSummary,
      {
        topic: requirements.topic,
        useCase: requirements.useCase,
        difficulty: requirements.difficultyLevel,
        questionTypes: requirements.questionTypes,
        questionCount: count,
        additionalInstructions: additionalInstructions ?? requirements.additionalInstructions,
        sourceMaterial,
      }
    );

    // Validate AI response with null-safety
    if (!result?.questions || !Array.isArray(result.questions)) {
      logger.error('AI returned invalid questions structure:', JSON.stringify(result).substring(0, 500));
      throw new Error('AI failed to generate valid questions array');
    }

    return result.questions.map(q => ({
      content: q.content,
      type: q.type as GeneratedQuestion['type'],
      difficulty: q.difficulty as GeneratedQuestion['difficulty'],
      concept: q.concept,
      explanation: q.explanation,
      options: q.options,
      correctAnswer: q.correctAnswer,
    }));
  }

  /**
   * Regenerate a question incorporating Judge feedback
   */
  private async regenerateWithFeedback(
    original: GeneratedQuestion,
    feedback: JudgeFeedback,
    requirements: UserRequirements,
    researchData: ResearchData,
    judgeResearchData?: ResearchData
  ): Promise<GeneratedQuestion> {
    // Build feedback prompt
    const feedbackPrompt = this.buildFeedbackPrompt(feedback, judgeResearchData);
    
    // Use AIAgentService with refinement
    const refined = await aiAgentService.refineQuestions(
      [{ ...original, explanation: original.explanation || '', options: original.options || [] }],
      feedbackPrompt
    );

    if (refined.questions && refined.questions.length > 0) {
      return {
        ...refined.questions[0],
        type: refined.questions[0].type as GeneratedQuestion['type'],
        difficulty: refined.questions[0].difficulty as GeneratedQuestion['difficulty'],
      };
    }

    // Fallback: return original with minor modifications
    return original;
  }

  /**
   * Build feedback prompt for regeneration
   */
  private buildFeedbackPrompt(
    feedback: JudgeFeedback,
    judgeResearchData?: ResearchData
  ): string {
    let prompt = 'Please address the following issues:\n\n';
    
    feedback.issues.forEach((issue, i) => {
      prompt += `${i + 1}. [${issue.severity.toUpperCase()}] ${issue.category}: ${issue.description}\n`;
    });

    if (feedback.requiredChanges.length > 0) {
      prompt += '\nRequired changes:\n';
      feedback.requiredChanges.forEach(change => {
        prompt += `- ${change}\n`;
      });
    }

    if (feedback.suggestions.length > 0) {
      prompt += '\nSuggestions:\n';
      feedback.suggestions.forEach(suggestion => {
        prompt += `- ${suggestion}\n`;
      });
    }

    if (judgeResearchData?.industryStandards && judgeResearchData.industryStandards.length > 0) {
      prompt += '\nIndustry standard references:\n';
      judgeResearchData.industryStandards.forEach(standard => {
        prompt += `- ${standard.pattern}: ${standard.description}\n`;
      });
    }

    return prompt;
  }

  /**
   * Build research summary for AI
   */
  private async buildResearchSummary(researchData: ResearchData): Promise<string> {
    let summary = 'Research Summary:\n\n';
    
    summary += 'Existing Question Patterns:\n';
    researchData.existingQuestions.slice(0, 10).forEach(q => {
      summary += `- ${q.content}\n`;
    });

    summary += '\nTopic Coverage:\n';
    Object.entries(researchData.topicCoverage).forEach(([topic, subtopics]) => {
      summary += `- ${topic}: ${subtopics.join(', ')}\n`;
    });

    summary += '\nDifficulty Distribution:\n';
    Object.entries(researchData.difficultyAnalysis.recommendedDistribution).forEach(([level, percent]) => {
      summary += `- ${level}: ${percent}%\n`;
    });

    if (researchData.industryStandards && researchData.industryStandards.length > 0) {
      summary += '\nIndustry Standards:\n';
      researchData.industryStandards.forEach(s => {
        summary += `- ${s.pattern}: ${s.description}\n`;
      });
    }

    return summary;
  }

  /**
   * Create question record in database
   */
  private async createQuestionRecord(
    generationId: string,
    requestId: string,
    questionId: string,
    question: GeneratedQuestion,
    order: number
  ): Promise<void> {
    await Question.create({
      generationId,
      requestId,
      questionId,
      status: 'reviewing',
      currentVersion: 1,
      content: question.content,
      type: question.type,
      difficulty: question.difficulty,
      concept: question.concept,
      explanation: question.explanation,
      options: question.options,
      correctAnswer: question.correctAnswer,
      isEdited: false,
      order,
      evaluationHistory: [],
      userEdits: [],
    });
  }

  /**
   * Publish question to Judge queue
   */
  private async publishToJudge(
    requestId: string,
    generationId: string,
    questionId: string,
    question: GeneratedQuestion,
    metadata: QuestionMetadata,
    clarificationData: ClarificationData,
    userRequirements: UserRequirements,
    researchData: ResearchData,
    attemptNumber: number,
    previousFeedback?: JudgeFeedback
  ): Promise<void> {
    const queueUrl = config.queue.judgeQueueUrl;
    if (!queueUrl) {
      throw new Error('Judge queue URL not configured');
    }

    const message = createQuestionGenerated(
      requestId,
      generationId,
      question,
      metadata,
      clarificationData,
      userRequirements,
      researchData,
      attemptNumber,
      previousFeedback
    );

    // Override questionId to maintain identity
    (message as unknown as { questionId: string }).questionId = questionId;

    const queue = getQueueProvider();
    await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);
    
    logger.debug(`${this.name}: Published question ${questionId} to Judge queue (attempt ${attemptNumber})`);
  }

  /**
   * Update generation status
   */
  private async updateGenerationStatus(requestId: string, status: 'pending' | 'in_progress' | 'completed' | 'failed'): Promise<void> {
    try {
      await RequestTracking.findOneAndUpdate(
        { requestId },
        {
          $set: {
            status: 'generating',
            'stages.generation.status': status,
            'stages.generation.startedAt': new Date(),
          }
        }
      );
    } catch (error) {
      logger.warn(`${this.name}: Failed to update generation status`, error);
    }
  }

  /**
   * Initialize generation progress with the requested question count (do not shrink to AI output size)
   */
  private async initGenerationProgress(requestId: string, expectedTotal: number): Promise<void> {
    try {
      await RequestTracking.findOneAndUpdate(
        { requestId },
        {
          $set: {
            'stages.generation.totalExpected': expectedTotal,
            'stages.generation.generated': 0,
            'stages.generation.sentToJudge': 0,
          },
        }
      );
    } catch (error) {
      logger.warn(`${this.name}: Failed to init generation progress`, error);
    }
  }

  /**
   * Record each question as it is sent to the judge
   */
  private async recordQuestionGenerated(requestId: string, isFirst: boolean): Promise<void> {
    try {
      const update: Record<string, unknown> = {
        $inc: {
          'stages.generation.generated': 1,
          'stages.generation.sentToJudge': 1,
        },
      };

      if (isFirst) {
        update.$set = {
          'stages.review.status': 'in_progress',
          'stages.review.startedAt': new Date(),
        };
      }

      await RequestTracking.findOneAndUpdate({ requestId }, update);
    } catch (error) {
      logger.warn(`${this.name}: Failed to record question generated`, error);
    }
  }

  /**
   * Mark generation stage complete after all questions are processed
   */
  private async markGenerationStageComplete(
    requestId: string,
    successCount: number,
    expectedTotal: number
  ): Promise<void> {
    try {
      const update: Record<string, unknown> = {
        'stages.generation.status': 'completed',
        'stages.generation.completedAt': new Date(),
        'stages.generation.generated': successCount,
        'stages.generation.sentToJudge': successCount,
      };

      if (successCount < expectedTotal) {
        logger.warn(
          `${this.name}: Generated ${successCount}/${expectedTotal} questions for request ${requestId}; adjusting totalQuestions for completion tracking`
        );
        update.totalQuestions = successCount;
        update['stages.generation.totalExpected'] = successCount;
      }

      await RequestTracking.findOneAndUpdate(
        { requestId },
        { $set: update }
      );

      if (successCount === 0) {
        await markRequestFailed(requestId, 'No questions could be generated. Please try again.');
      } else {
        // The judge may already have reviewed every question before the total was lowered.
        await checkRequestComplete(requestId);
      }
    } catch (error) {
      logger.warn(`${this.name}: Failed to mark generation stage complete`, error);
    }
  }

  /**
   * Mark question as stuck (exceeded max attempts)
   */
  private async markQuestionStuck(questionId: string, requestId: string): Promise<void> {
    await Question.findOneAndUpdate(
      { questionId },
      { $set: { status: 'rejected' } }
    );

    await recordQuestionStuck(requestId, questionId);
  }
}

// Singleton instance
let questionGenerationAgentInstance: QuestionGenerationAgent | null = null;

export function getQuestionGenerationAgent(): QuestionGenerationAgent {
  if (!questionGenerationAgentInstance) {
    questionGenerationAgentInstance = new QuestionGenerationAgent();
  }
  return questionGenerationAgentInstance;
}

export default QuestionGenerationAgent;
