import { Request, Response, NextFunction } from 'express';
import { generationOrchestrator } from '../services/generation';
import { Question, RequestTracking } from '../models';
import { AppError } from '../utils';
import logger from '../config/logger';

/**
 * Request Controller
 * Handles V2 multi-agent request tracking and management
 */

/**
 * Start a new multi-agent generation request
 * POST /api/requests/:generationId/start
 */
export const startMultiAgentGeneration = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { generationId } = req.params;

    if (!generationId || typeof generationId !== 'string') {
      throw AppError.badRequest('Generation ID is required');
    }

    const result = await generationOrchestrator.startMultiAgentGeneration(generationId as string);

    logger.info(`Multi-agent generation started: ${generationId}, requestId: ${result.requestId}`);

    res.status(202).json({
      success: true,
      message: 'Multi-agent generation started',
      data: {
        requestId: result.requestId,
        generationId,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get the status of a multi-agent request
 * GET /api/requests/:requestId/status
 */
export const getRequestStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { requestId } = req.params;

    if (!requestId || typeof requestId !== 'string') {
      throw AppError.badRequest('Request ID is required');
    }

    const status = await generationOrchestrator.getMultiAgentRequestStatus(requestId as string);

    if (!status) {
      logger.warn(`Request not found: ${requestId}`);
      throw AppError.notFound('Request not found');
    }

    logger.debug(`Request status fetched: ${requestId}, status: ${status.status}`);

    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get approved questions for a request
 * GET /api/requests/:requestId/questions
 */
export const getApprovedQuestions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { requestId } = req.params;
    const { status: statusFilter } = req.query;

    if (!requestId) {
      throw AppError.badRequest('Request ID is required');
    }

    // Build query based on status filter
    const query: Record<string, unknown> = { requestId };
    if (statusFilter === 'approved') {
      query.status = 'approved';
    } else if (statusFilter === 'all') {
      // Return all questions
    } else {
      // Default to approved only
      query.status = 'approved';
    }

    const questions = await Question.find(query).sort({ order: 1 });

    res.json({
      success: true,
      data: {
        questions,
        total: questions.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Edit a question manually
 * PUT /api/questions/:questionId/edit
 */
export const editQuestion = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { questionId } = req.params;
    const { content, explanation, options, correctAnswer } = req.body;
    const userId = req.user?.id;

    if (!questionId) {
      throw AppError.badRequest('Question ID is required');
    }

    const question = await Question.findOne({ questionId });
    if (!question) {
      logger.warn(`Question not found for edit: ${questionId}`);
      throw AppError.notFound('Question not found');
    }

    // Store previous version in userEdits
    const previousContent = question.content;
    
    // Update question
    if (content) question.content = content;
    if (explanation) question.explanation = explanation;
    if (options) question.options = options;
    if (correctAnswer) question.correctAnswer = correctAnswer;
    
    question.isEdited = true;
    question.status = 'approved'; // User edits are auto-approved
    
    // Add to edit history
    question.userEdits.push({
      editedBy: userId,
      previousContent,
      newContent: content || question.content,
      editReason: req.body.editReason,
      editedAt: new Date(),
    });

    await question.save();

    logger.info(`Question edited: ${questionId} by user: ${userId}`);

    res.json({
      success: true,
      message: 'Question updated successfully',
      data: question,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Trigger regeneration for a specific question (V2 multi-agent)
 * POST /api/questions/:questionId/regenerate
 */
export const regenerateQuestionV2 = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { questionId } = req.params;
    const { feedback: _feedback } = req.body;

    if (!questionId) {
      throw AppError.badRequest('Question ID is required');
    }

    const question = await Question.findOne({ questionId });
    if (!question) {
      logger.warn(`Question not found for regeneration: ${questionId}`);
      throw AppError.notFound('Question not found');
    }

    // Get request tracking for context
    const tracking = await RequestTracking.findOne({ requestId: question.requestId });
    if (!tracking) {
      logger.warn(`Request tracking not found for question: ${questionId}`);
      throw AppError.notFound('Request tracking not found');
    }

    // Update question status to regenerating
    question.status = 'regenerating';
    question.currentVersion += 1;
    await question.save();

    logger.info(`Question regeneration initiated: ${questionId}, version: ${question.currentVersion}`);

    // In a full implementation, this would publish to the feedback queue
    // For now, we'll use the V1 orchestrator's regeneration
    const regenerated = await generationOrchestrator.regenerateQuestions(
      question.generationId.toString(),
      [question._id.toString()]
    );

    res.json({
      success: true,
      message: 'Question regeneration initiated',
      data: regenerated[0] || question,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Bulk regenerate multiple questions
 * POST /api/questions/bulk-regenerate
 */
export const bulkRegenerateQuestions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { questionIds, feedback: _feedback } = req.body;

    if (!questionIds || !Array.isArray(questionIds) || questionIds.length === 0) {
      throw AppError.badRequest('Question IDs array is required');
    }

    // Find all questions
    const questions = await Question.find({ questionId: { $in: questionIds } });
    
    if (questions.length === 0) {
      logger.warn(`No questions found for bulk regeneration: ${questionIds.join(', ')}`);
      throw AppError.notFound('No questions found');
    }

    logger.info(`Bulk regeneration started for ${questions.length} questions`);

    // Update status for all questions
    await Question.updateMany(
      { questionId: { $in: questionIds } },
      { $set: { status: 'regenerating' }, $inc: { currentVersion: 1 } }
    );

    // Get unique generation IDs
    const generationIds = [...new Set(questions.map(q => q.generationId.toString()))];

    // Regenerate questions by generation
    const regeneratedQuestions = [];
    for (const genId of generationIds) {
      const genQuestionIds = questions
        .filter(q => q.generationId.toString() === genId)
        .map(q => q._id.toString());
      
      const regenerated = await generationOrchestrator.regenerateQuestions(
        genId,
        genQuestionIds
      );
      regeneratedQuestions.push(...regenerated);
    }

    res.json({
      success: true,
      message: `${regeneratedQuestions.length} questions regenerated`,
      data: {
        regenerated: regeneratedQuestions.length,
        questions: regeneratedQuestions,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get agent health status
 * GET /api/agents/health
 */
export const getAgentHealth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Import workers dynamically to avoid circular deps
    const { createAgentWorkers } = await import('../workers');
    const workers = createAgentWorkers();

    const health = {
      researchAgent: {
        status: workers.researchWorker.isActive() ? 'active' : 'inactive',
        metrics: workers.researchWorker.getMetrics(),
      },
      questionGenerationAgent: {
        status: workers.questionGenWorker.isActive() ? 'active' : 'inactive',
        metrics: workers.questionGenWorker.getMetrics(),
      },
      judgeAgent: {
        status: workers.judgeWorker.isActive() ? 'active' : 'inactive',
        metrics: workers.judgeWorker.getMetrics(),
      },
      feedbackWorker: {
        status: workers.feedbackWorker.isActive() ? 'active' : 'inactive',
        metrics: workers.feedbackWorker.getMetrics(),
      },
    };

    res.json({
      success: true,
      data: health,
    });
  } catch (error) {
    next(error);
  }
};

export default {
  startMultiAgentGeneration,
  getRequestStatus,
  getApprovedQuestions,
  editQuestion,
  regenerateQuestionV2,
  bulkRegenerateQuestions,
  getAgentHealth,
};
