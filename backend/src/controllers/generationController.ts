import { Request, Response } from 'express';
import { Generation, Conversation, Question, RequestTracking } from '../models';
import { RequestStatus } from '../models/RequestTracking';
import { generationOrchestrator } from '../services';
import { asyncHandler } from '../middleware';
import { AppError } from '../utils';
import logger from '../config/logger';
import config from '../config';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { getQueueProvider } from '../providers/cloud';
import { createJDAnalysisRequest } from '../types/messageTypes';
import { JDRequirementsSchema } from '../types/codingQuestionTypes';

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

// ===========================================
// V3 Coding Question Generation
// ===========================================

/**
 * Start JD-based coding question generation
 * POST /api/generations/coding
 */
export const createCodingGeneration = asyncHandler(async (req: Request, res: Response) => {
  const { jdText, jdRequirements: rawRequirements } = req.body;

  if (!jdText && !rawRequirements?.targetRole) {
    throw AppError.badRequest('Either jdText or jdRequirements with targetRole is required');
  }

  // Validate questionsCount is provided and within range
  if (!rawRequirements?.questionsCount) {
    throw AppError.badRequest('questionsCount is required (range: 1-15)');
  }

  // Validate JD requirements
  const reqValidation = JDRequirementsSchema.safeParse({
    ...rawRequirements,
    questionsCount: Number(rawRequirements.questionsCount),
  });

  if (!reqValidation.success) {
    throw AppError.badRequest(`Invalid jdRequirements: ${reqValidation.error.issues.map(i => i.message).join(', ')}`);
  }

  const jdRequirements = reqValidation.data;

  // [TRACE] Log questionsCount at controller level
  logger.info(`[TRACE] Controller questionsCount: ${jdRequirements.questionsCount}`);

  // Create generation
  const generation = new Generation({
    userId: new mongoose.Types.ObjectId(req.userId),
    sourceContent: jdText || `JD for ${jdRequirements.targetRole} at ${jdRequirements.companies.join(', ')}`,
    requirements: {
      topic: jdRequirements.targetRole || 'Software Engineering',
      useCase: 'Coding Interview',
      difficultyLevel: jdRequirements.difficultyLevel === 'auto' ? 'auto' : jdRequirements.difficultyLevel.toLowerCase(),
      outputFormats: ['json'],
      questionsPerFile: jdRequirements.questionsCount,
      questionTypes: ['coding'],
    },
    questionCategory: 'coding',
    jdRequirements,
    status: 'pending',
    progress: 0,
  });

  await generation.save();

  const generationId = generation._id.toString();
  const requestId = uuidv4();

  // Create request tracking
  await RequestTracking.create({
    requestId,
    generationId: generation._id,
    userId: new mongoose.Types.ObjectId(req.userId),
    status: 'researching' as RequestStatus,
    totalQuestions: jdRequirements.questionsCount,
    approvedQuestions: 0,
    rejectedQuestions: 0,
    stuckQuestions: 0,
    stages: {
      clarification: { status: 'pending', messageCount: 0, contextConfirmed: false },
      research: { status: 'pending', searchQueries: [], sourcesFound: 0 },
      generation: { status: 'pending', totalExpected: 0, generated: 0, sentToJudge: 0 },
      review: { status: 'pending', totalReceived: 0, approved: 0, rejected: 0, averageAttempts: 1 },
    },
    sourceContentPreview: (jdText || '').substring(0, 500),
  });

  // Publish JD_ANALYSIS_REQUEST to queue
  const jdAnalysisQueueUrl = config.codingQueue.jdAnalysisQueueUrl;
  if (!jdAnalysisQueueUrl) {
    throw AppError.internal('JD analysis queue not configured. Check SQS_JD_ANALYSIS_QUEUE_URL in environment.');
  }

  const message = createJDAnalysisRequest(generationId, jdText || '', jdRequirements);
  const queue = getQueueProvider();
  await queue.sendMessage(jdAnalysisQueueUrl, message as unknown as Record<string, unknown>);

  // Update generation status
  await Generation.findByIdAndUpdate(generationId, {
    status: 'researching',
    progress: 5,
    extractedTopics: jdRequirements.problemDomains,
  });

  logger.info(`V3 Coding generation created: ${generationId} for ${jdRequirements.targetRole}`);

  res.status(201).json({
    success: true,
    data: {
      generation: {
        id: generationId,
        status: 'researching',
        progress: 5,
        questionCategory: 'coding',
        jdRequirements,
      },
      requestId,
    },
    message: 'Coding question generation started. Monitor progress via GET /api/coding-questions/:generationId/status',
  });
});

/**
 * List all generations (educational + coding)
 * GET /api/generations (existing, but add questionCategory)
 */
export const listCodingGenerations = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, status } = req.query;

  const filter: Record<string, unknown> = {
    userId: req.userId,
    questionCategory: 'coding',
  };

  if (status) filter.status = status;

  const generations = await Generation.find(filter)
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit))
    .lean();

  const total = await Generation.countDocuments(filter);

  res.json({
    success: true,
    data: generations,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    },
  });
});
