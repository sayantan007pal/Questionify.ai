import { Request, Response } from 'express';
import { Generation, Conversation, Question } from '../models';
import { generationOrchestrator } from '../services';
import { asyncHandler } from '../middleware';
import { AppError } from '../utils';
import logger from '../config/logger';
import config from '../config';
import mongoose from 'mongoose';

/**
 * Create a new generation
 * POST /api/generations
 */
export const createGeneration = asyncHandler(async (req: Request, res: Response) => {
  const { sourceContent, requirements } = req.body;

  const generation = new Generation({
    userId: new mongoose.Types.ObjectId(req.userId),
    sourceContent,
    requirements: {
      topic: requirements.topic || 'Auto-detect',
      useCase: requirements.useCase || 'General Assessment',
      difficultyLevel: requirements.difficultyLevel || 'auto',
      outputFormats: requirements.outputFormats || ['pdf'],
      questionsPerFile: requirements.questionsPerFile || 10,
      questionTypes: requirements.questionTypes || ['mcq', 'short_answer'],
      additionalInstructions: requirements.additionalInstructions,
    },
    status: 'pending',
    progress: 0,
  });

  await generation.save();

  // Create empty conversation
  const conversation = new Conversation({
    generationId: generation._id,
    messages: [],
  });
  await conversation.save();

  logger.info(`Generation created: ${generation._id}`);

  res.status(201).json({
    success: true,
    data: { generation },
    message: 'Generation created successfully',
  });
});

/**
 * Get generation by ID
 * GET /api/generations/:id
 */
export const getGeneration = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const generation = await Generation.findOne({
    _id: id,
    userId: req.userId,
  });

  if (!generation) {
    logger.warn(`Generation not found: ${id} for user: ${req.userId}`);
    throw AppError.notFound('Generation not found');
  }

  logger.info(`Fetched generation: ${id}`);

  res.json({
    success: true,
    data: { generation },
  });
});

/**
 * Get generation progress (for polling)
 * GET /api/generations/:id/progress
 */
export const getProgress = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const generation = await Generation.findOne(
    { _id: id, userId: req.userId },
    { status: 1, progress: 1, errorMessage: 1 }
  );

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  // Aggregate question statistics by status
  const questionStats = await Question.aggregate([
    { $match: { generationId: new mongoose.Types.ObjectId(id) } },
    { $group: { 
      _id: '$status',
      count: { $sum: 1 }
    }}
  ]);

  // Transform aggregation result to stats object
  const stats: Record<string, number> = {
    total: 0,
    approved: 0,
    generating: 0,
    reviewing: 0,
    rejected: 0,
    pending: 0,
  };

  questionStats.forEach((s: { _id: string; count: number }) => {
    const key = s._id || 'pending';
    if (key in stats) {
      stats[key] = s.count;
    }
    stats.total += s.count;
  });

  logger.debug(`Progress for generation ${id}: status=${generation.status}, questionStats=${JSON.stringify(stats)}`);

  res.json({
    success: true,
    data: {
      status: generation.status,
      progress: generation.progress,
      errorMessage: generation.errorMessage,
      questionStats: stats,
    },
  });
});

/**
 * Get all generations for current user
 * GET /api/generations
 */
export const getGenerations = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const skip = (page - 1) * limit;

  const [generations, total] = await Promise.all([
    Generation.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-sourceContent'),
    Generation.countDocuments({ userId: req.userId }),
  ]);

  res.json({
    success: true,
    data: generations,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

/**
 * Update generation requirements
 * PUT /api/generations/:id/requirements
 */
export const updateRequirements = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { requirements } = req.body;

  const generation = await Generation.findOne({
    _id: id,
    userId: req.userId,
    status: { $in: ['pending', 'clarifying', 'failed'] },
  });

  if (!generation) {
    logger.warn(`Generation not found or cannot be modified: ${id}`);
    throw AppError.notFound('Generation not found or cannot be modified');
  }

  // Update only provided fields
  if (requirements.topic) generation.requirements.topic = requirements.topic;
  if (requirements.useCase) generation.requirements.useCase = requirements.useCase;
  if (requirements.difficultyLevel) generation.requirements.difficultyLevel = requirements.difficultyLevel;
  if (requirements.outputFormats) generation.requirements.outputFormats = requirements.outputFormats;
  if (requirements.questionsPerFile) generation.requirements.questionsPerFile = requirements.questionsPerFile;
  if (requirements.questionTypes) generation.requirements.questionTypes = requirements.questionTypes;
  if (requirements.additionalInstructions !== undefined) {
    generation.requirements.additionalInstructions = requirements.additionalInstructions;
  }

  await generation.save();

  logger.info(`Requirements updated for generation: ${id}`);

  res.json({
    success: true,
    data: { generation },
    message: 'Requirements updated successfully',
  });
});

/**
 * Start question generation
 * POST /api/generations/:id/start
 */
export const startGeneration = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const generation = await Generation.findOne({
    _id: id,
    userId: req.userId,
    status: { $in: ['pending', 'clarifying', 'failed'] },
  });

  if (!generation) {
    logger.warn(`Cannot start generation - not found or already started: ${id}`);
    throw AppError.notFound('Generation not found or already started');
  }

  // Check if clarification requirements are met
  const conversation = await Conversation.findOne({ generationId: id });
  
  if (!conversation) {
    throw AppError.badRequest('Please start the clarification process first');
  }

  const { roundsCompleted, aiHasFullContext } = conversation.clarificationStatus;
  const isReadyToGenerate = roundsCompleted >= 2 || aiHasFullContext === true;

  if (!isReadyToGenerate) {
    throw AppError.badRequest(
      `Clarification not complete. You need ${2 - roundsCompleted} more conversation round(s) or AI confirmation of full context.`
    );
  }

  // Use V2 multi-agent flow if queue is configured, otherwise fallback to V1
  if (config.queue.researchQueueUrl) {
    // V2 Multi-Agent Flow: enables incremental question saving
    logger.info(`Starting V2 multi-agent generation for: ${id}`);
    const { requestId } = await generationOrchestrator.startMultiAgentGeneration(id);
    
    logger.info(`V2 generation started: ${id}, requestId: ${requestId}`);

    res.json({
      success: true,
      data: {
        generationId: id,
        requestId,
        status: 'queued',
        mode: 'v2-multi-agent',
      },
      message: 'Generation started (V2 multi-agent flow)',
    });
  } else {
    // V1 Fallback: synchronous batch processing
    logger.info(`Starting V1 synchronous generation for: ${id} (queue not configured)`);
    const jobId = await generationOrchestrator.queueGenerationJob(id);

    logger.info(`V1 generation started: ${id}, job: ${jobId}`);

    res.json({
      success: true,
      data: {
        generationId: id,
        jobId,
        status: 'queued',
        mode: 'v1-synchronous',
      },
      message: 'Generation started',
    });
  }
});

/**
 * Delete generation
 * DELETE /api/generations/:id
 */
export const deleteGeneration = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const generation = await Generation.findOneAndDelete({
    _id: id,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  // Also delete related conversation and questions
  await Conversation.deleteOne({ generationId: id });
  // Questions will be deleted by the question controller or cascade

  logger.info(`Generation deleted: ${id}`);

  res.json({
    success: true,
    message: 'Generation deleted successfully',
  });
});
