import { Request, Response } from 'express';
import { Conversation, Generation } from '../models';
import { aiAgentService, generationOrchestrator } from '../services';
import { asyncHandler } from '../middleware';
import { AppError } from '../utils';
import logger from '../config/logger';

/**
 * Get conversation for a generation
 * GET /api/conversations/:generationId
 */
export const getConversation = asyncHandler(async (req: Request, res: Response) => {
  const { generationId } = req.params;

  // Verify generation belongs to user
  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  const conversation = await Conversation.findOne({ generationId });

  if (!conversation) {
    throw AppError.notFound('Conversation not found');
  }

  res.json({
    success: true,
    data: { 
      conversation,
      clarificationStatus: conversation.clarificationStatus,
      readyToGenerate: conversation.isReadyToGenerate(),
    },
  });
});

/**
 * Get clarification status for a generation
 * GET /api/conversations/:generationId/status
 */
export const getClarificationStatus = asyncHandler(async (req: Request, res: Response) => {
  const { generationId } = req.params;

  // Verify generation belongs to user
  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  const conversation = await Conversation.findOne({ generationId });

  if (!conversation) {
    throw AppError.notFound('Conversation not found');
  }

  res.json({
    success: true,
    data: {
      roundsCompleted: conversation.clarificationStatus.roundsCompleted,
      aiHasFullContext: conversation.clarificationStatus.aiHasFullContext,
      readyToGenerate: conversation.isReadyToGenerate(),
      requiredRounds: 2,
    },
  });
});

/**
 * Send a message in the conversation
 * POST /api/conversations/:generationId/message
 */
export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const { generationId } = req.params;
  const { message } = req.body;

  // Verify generation belongs to user
  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  let conversation = await Conversation.findOne({ generationId });

  if (!conversation) {
    // Create conversation if it doesn't exist
    conversation = new Conversation({
      generationId,
      messages: [],
      clarificationStatus: {
        roundsCompleted: 0,
        aiHasFullContext: false,
      },
    });
  }

  // Add user message
  conversation.messages.push({
    role: 'user',
    content: message,
    timestamp: new Date(),
  });

  // Get AI response
  const previousClarifications = conversation.messages
    .map(m => `${m.role}: ${m.content}`)
    .join('\n');

  const aiResponse = await aiAgentService.continueConversation(
    {
      topic: generation.requirements.topic,
      useCase: generation.requirements.useCase,
      difficulty: generation.requirements.difficultyLevel,
      previousClarifications,
    },
    message
  );

  // Add AI response
  conversation.messages.push({
    role: 'assistant',
    content: aiResponse.content,
    timestamp: new Date(),
  });

  // Increment round count (user sent a message and got a response)
  conversation.clarificationStatus.roundsCompleted += 1;

  // Check if AI now has full context (after 1+ rounds)
  // Ask AI if it has sufficient information to proceed
  if (conversation.clarificationStatus.roundsCompleted >= 1) {
    try {
      const contextCheck = await aiAgentService.checkIfHasFullContext(
        {
          topic: generation.requirements.topic,
          useCase: generation.requirements.useCase,
          difficulty: generation.requirements.difficultyLevel,
          sourceContentPreview: generation.sourceContent.substring(0, 2000),
        },
        previousClarifications + `\nuser: ${message}\nassistant: ${aiResponse.content}`
      );
      
      conversation.clarificationStatus.aiHasFullContext = contextCheck.hasFullContext;
      conversation.clarificationStatus.lastCheckedAt = new Date();
      
      logger.info(`AI context check for ${generationId}: hasFullContext=${contextCheck.hasFullContext}`);
    } catch (error) {
      logger.warn('Failed to check AI context sufficiency:', error);
      // Don't block on context check failure
    }
  }

  await conversation.save();

  logger.info(`Conversation round ${conversation.clarificationStatus.roundsCompleted} completed for generation: ${generationId}`);

  // Auto-trigger generation when clarification is complete
  const isReadyToGenerate = conversation.isReadyToGenerate();
  let autoStarted = false;
  
  if (isReadyToGenerate) {
    // Check if generation is still in clarifying status (not already started)
    const currentGen = await Generation.findById(generationId);
    if (currentGen && currentGen.status === 'clarifying') {
      try {
        await generationOrchestrator.queueGenerationJob(generationId);
        await Generation.findByIdAndUpdate(generationId, { 
          status: 'researching', 
          progress: 25 
        });
        autoStarted = true;
        logger.info(`Auto-triggered generation for ${generationId}`);
      } catch (error) {
        logger.warn(`Failed to auto-trigger generation for ${generationId}:`, error);
        // Don't fail the request if auto-trigger fails
      }
    }
  }

  res.json({
    success: true,
    data: {
      userMessage: message,
      assistantMessage: aiResponse.content,
      conversation,
      clarificationStatus: conversation.clarificationStatus,
      readyToGenerate: isReadyToGenerate,
      autoStarted,
    },
  });
});

/**
 * Start initial clarification (AI asks first questions)
 * POST /api/conversations/:generationId/start
 */
export const startClarification = asyncHandler(async (req: Request, res: Response) => {
  const { generationId } = req.params;

  // Verify generation belongs to user
  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  let conversation = await Conversation.findOne({ generationId });

  if (!conversation) {
    conversation = new Conversation({
      generationId,
      messages: [],
      clarificationStatus: {
        roundsCompleted: 0,
        aiHasFullContext: false,
      },
    });
  }

  // Only start if no messages yet
  if (conversation.messages.length === 0) {
    // Get AI's initial clarifying questions
    const initialQuestions = await aiAgentService.generateInitialClarifyingQuestions({
      topic: generation.requirements.topic,
      useCase: generation.requirements.useCase,
      difficulty: generation.requirements.difficultyLevel,
      sourceContentPreview: generation.sourceContent.substring(0, 3000),
    });

    conversation.messages.push({
      role: 'assistant',
      content: initialQuestions.questions,
      timestamp: new Date(),
    });

    await conversation.save();
    logger.info(`Initial clarification started for generation: ${generationId}`);
  }

  res.json({
    success: true,
    data: {
      conversation,
      clarificationStatus: conversation.clarificationStatus,
      readyToGenerate: conversation.isReadyToGenerate(),
    },
  });
});

/**
 * Clear conversation
 * DELETE /api/conversations/:generationId
 */
export const clearConversation = asyncHandler(async (req: Request, res: Response) => {
  const { generationId } = req.params;

  // Verify generation belongs to user
  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  await Conversation.findOneAndUpdate(
    { generationId },
    { 
      messages: [],
      clarificationStatus: {
        roundsCompleted: 0,
        aiHasFullContext: false,
      },
    }
  );

  logger.info(`Conversation cleared for generation: ${generationId}`);

  res.json({
    success: true,
    message: 'Conversation cleared',
  });
});

