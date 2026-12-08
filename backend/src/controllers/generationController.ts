import { Request, Response } from 'express';
import { Generation, Conversation, Question, RequestTracking, CodingQuestion, GeneratedFile } from '../models';
import { RequestStatus } from '../models/RequestTracking';
import { generationOrchestrator } from '../services';
import { asyncHandler } from '../middleware';
import { AppError } from '../utils';
import logger from '../config/logger';
import config from '../config';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { getQueueProvider, getStorageProvider } from '../providers/cloud';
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
    { status: 1, progress: 1, errorMessage: 1, questionCategory: 1 }
  );

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  // Look up RequestTracking for accurate status (source of truth for multi-agent pipeline)
  // Newest run: a retried generation also has the tracking records of its earlier, failed runs
  const tracking = await RequestTracking.findOne(
    { generationId: new mongoose.Types.ObjectId(id) },
    { status: 1, totalQuestions: 1, approvedQuestions: 1, stuckQuestions: 1, stages: 1 }
  ).sort({ createdAt: -1 });

  // Determine the correct question model based on questionCategory
  const isCodingGeneration = generation.questionCategory === 'coding';
  const QuestionModel = isCodingGeneration ? CodingQuestion : Question;

  // Aggregate question statistics by status from the correct model
  const questionStats = await QuestionModel.aggregate([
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

  // Use RequestTracking status/progress if available (more accurate during pipeline)
  let status: string = generation.status;
  let progress = generation.progress;

  if (tracking) {
    // Map RequestTracking status to Generation status
    const trackingStatusMap: Record<string, string> = {
      'pending': 'pending',
      'clarifying': 'clarifying',
      'researching': 'researching',
      'generating': 'generating',
      'reviewing': 'generating', // Map 'reviewing' to 'generating' for frontend compatibility
      'complete': 'completed',
      'partial': 'completed',
      'failed': 'failed',
    };
    status = trackingStatusMap[tracking.status] ?? generation.status;

    // Calculate progress from RequestTracking stages
    if (tracking.stages) {
      const { research, generation: gen, review } = tracking.stages;
      if (tracking.status === 'complete' || tracking.status === 'partial') {
        progress = 100;
      } else if (review?.status === 'in_progress' || review?.status === 'completed') {
        // Reviewing: 70-99%. Rejections are retried, so only finished questions count
        const reviewProgress = tracking.totalQuestions > 0
          ? Math.min(1, (tracking.approvedQuestions + tracking.stuckQuestions) / tracking.totalQuestions)
          : 0;
        progress = Math.round(70 + reviewProgress * 29);
      } else if (gen?.status === 'in_progress' || gen?.status === 'completed') {
        // Generating: 40-70%
        const genProgress = gen.totalExpected > 0 ? gen.generated / gen.totalExpected : 0;
        progress = Math.round(40 + genProgress * 30);
      } else if (research?.status === 'in_progress' || research?.status === 'completed') {
        // Researching: 10-40%
        progress = research.status === 'completed' ? 40 : 25;
      } else {
        progress = 5;
      }
    }
  }

  logger.debug(`Progress for generation ${id}: status=${status}, progress=${progress}, questionStats=${JSON.stringify(stats)}`);

  res.json({
    success: true,
    data: {
      status,
      progress,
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
  if (requirements.questionsPerFile !== undefined) {
    generation.requirements.questionsPerFile = requirements.questionsPerFile;
    logger.info(`Requirements updated questionsPerFile: ${requirements.questionsPerFile} for generation ${id}`);
  }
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

  // Remove everything that belongs to this generation, stored files included
  const files = await GeneratedFile.find({ generationId: id }, { s3Key: 1 }).lean();
  for (const file of files) {
    try {
      await getStorageProvider().delete(file.s3Key);
    } catch (error) {
      logger.warn(`Failed to delete file from storage: ${file.s3Key}`);
    }
  }
  await Promise.all([
    Conversation.deleteOne({ generationId: id }),
    Question.deleteMany({ generationId: id }),
    CodingQuestion.deleteMany({ generationId: id }),
    RequestTracking.deleteMany({ generationId: id }),
    GeneratedFile.deleteMany({ generationId: id }),
  ]);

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

  const message = createJDAnalysisRequest(requestId, generationId, jdText || '', jdRequirements);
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
