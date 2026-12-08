import { Request, Response } from 'express';
import { Question, Generation } from '../models';
import { generationOrchestrator, aiAgentService } from '../services';
import { asyncHandler } from '../middleware';
import { AppError } from '../utils';
import logger from '../config/logger';

/**
 * Get all questions for a generation
 * GET /api/questions/generation/:generationId
 */
export const getQuestionsByGeneration = asyncHandler(async (req: Request, res: Response) => {
  const { generationId } = req.params;

  // Verify generation belongs to user
  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    logger.warn(`Generation not found: ${generationId} for user: ${req.userId}`);
    throw AppError.notFound('Generation not found');
  }

  const questions = await Question.find({ generationId })
    .sort({ order: 1 });

  res.json({
    success: true,
    data: {
      questions,
      count: questions.length,
    },
  });
});

/**
 * Get a single question
 * GET /api/questions/:id
 */
export const getQuestion = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const question = await Question.findById(id).populate({
    path: 'generationId',
    select: 'userId',
  });

  if (!question) {
    logger.warn(`Question not found: ${id}`);
    throw AppError.notFound('Question not found');
  }

  // Verify ownership
  const generation = question.generationId as unknown as { userId: string };
  if (generation.userId.toString() !== req.userId) {
    logger.warn(`Access denied for question: ${id}, user: ${req.userId}`);
    throw AppError.forbidden('Access denied');
  }

  res.json({
    success: true,
    data: { question },
  });
});

/**
 * Update a question
 * PUT /api/questions/:id
 */
export const updateQuestion = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  const question = await Question.findById(id).populate({
    path: 'generationId',
    select: 'userId',
  });

  if (!question) {
    logger.warn(`Question not found for update: ${id}`);
    throw AppError.notFound('Question not found');
  }

  // Verify ownership
  const generation = question.generationId as unknown as { userId: string };
  if (generation.userId.toString() !== req.userId) {
    throw AppError.forbidden('Access denied');
  }

  // Update allowed fields
  if (updates.content !== undefined) question.content = updates.content;
  if (updates.type !== undefined) question.type = updates.type;
  if (updates.difficulty !== undefined) question.difficulty = updates.difficulty;
  if (updates.explanation !== undefined) question.explanation = updates.explanation;
  if (updates.options !== undefined) question.options = updates.options;
  if (updates.correctAnswer !== undefined) question.correctAnswer = updates.correctAnswer;
  
  question.isEdited = true;
  await question.save();

  logger.info(`Question updated: ${id}`);

  res.json({
    success: true,
    data: { question },
    message: 'Question updated successfully',
  });
});

/**
 * Regenerate a single question
 * POST /api/questions/:id/regenerate
 */
export const regenerateQuestion = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { feedback } = req.body;

  const question = await Question.findById(id);
  if (!question) {
    logger.warn(`Question not found for regeneration: ${id}`);
    throw AppError.notFound('Question not found');
  }

  const generation = await Generation.findOne({
    _id: question.generationId,
    userId: req.userId,
  });

  if (!generation) {
    logger.warn(`Access denied for question regeneration: ${id}, user: ${req.userId}`);
    throw AppError.forbidden('Access denied');
  }

  // Regenerate using AI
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
    feedback || 'Please regenerate this question with a different approach.',
    {
      topic: generation.requirements.topic,
      difficulty: generation.requirements.difficultyLevel,
      questionType: question.type,
    }
  );

  // Update question
  question.content = refined.content;
  question.explanation = refined.explanation;
  question.options = refined.options;
  question.correctAnswer = refined.correctAnswer;
  question.isEdited = true;
  await question.save();

  logger.info(`Question regenerated: ${id}`);

  res.json({
    success: true,
    data: { question },
    message: 'Question regenerated successfully',
  });
});

/**
 * Bulk regenerate questions for a generation
 * POST /api/questions/generation/:generationId/regenerate
 */
export const bulkRegenerate = asyncHandler(async (req: Request, res: Response) => {
  const generationId = req.params.generationId as string;
  const { questionIds } = req.body;

  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  if (!questionIds || !Array.isArray(questionIds) || questionIds.length === 0) {
    throw AppError.badRequest('Question IDs are required');
  }

  const regenerated = await generationOrchestrator.regenerateQuestions(
    generationId,
    questionIds
  );

  logger.info(`Bulk regeneration completed: ${regenerated.length} questions`);

  res.json({
    success: true,
    data: { questions: regenerated },
    message: `${regenerated.length} questions regenerated successfully`,
  });
});

/**
 * Delete a question
 * DELETE /api/questions/:id
 */
export const deleteQuestion = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const question = await Question.findById(id);
  if (!question) {
    throw AppError.notFound('Question not found');
  }

  const generation = await Generation.findOne({
    _id: question.generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.forbidden('Access denied');
  }

  await question.deleteOne();

  logger.info(`Question deleted: ${id}`);

  res.json({
    success: true,
    message: 'Question deleted successfully',
  });
});
