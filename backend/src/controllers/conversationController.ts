import { Request, Response } from 'express';
import { Conversation, Generation } from '../models';
import { aiAgentService } from '../services';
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
    data: { conversation },
  });
});

/**
 * Send a message in the conversation
 * POST /api/conversations/:generationId/message
 */
export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const { generationId } = req.params;
  const { message } = req.body;

  // Verify generation belongs to user and is in clarifying state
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

  await conversation.save();

  logger.info(`Conversation message added for generation: ${generationId}`);

  res.json({
    success: true,
    data: {
      userMessage: message,
      assistantMessage: aiResponse.content,
      conversation,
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
    { messages: [] }
  );

  logger.info(`Conversation cleared for generation: ${generationId}`);

  res.json({
    success: true,
    message: 'Conversation cleared',
  });
});
