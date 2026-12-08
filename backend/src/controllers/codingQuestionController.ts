import { Request, Response } from 'express';
import { CodingQuestion, Generation, RequestTracking } from '../models';
import { asyncHandler } from '../middleware';
import { AppError } from '../utils';
import { judge0Service } from '../services/code/Judge0Service';
import logger from '../config/logger';
import mongoose from 'mongoose';

// Helper to cast param to string
function getParam(req: Request, name: string): string {
  return req.params[name] as string;
}

/**
 * Get all coding questions for a generation
 * GET /api/coding-questions/:generationId
 */
export const getCodingQuestions = asyncHandler(async (req: Request, res: Response) => {
  const generationId = getParam(req, 'generationId');

  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Generation not found');
  }

  const questions = await CodingQuestion.find({
    generationId: new mongoose.Types.ObjectId(generationId),
  }).sort({ order: 1 });

  res.json({
    success: true,
    data: {
      questions,
      total: questions.length,
      approved: questions.filter(q => q.status === 'approved').length,
      pending: questions.filter(q => ['generating', 'reviewing', 'executing', 'regenerating'].includes(q.status)).length,
    },
  });
});

/**
 * Get a single coding question by questionId (UUID)
 * GET /api/coding-questions/question/:questionId
 */
export const getCodingQuestion = asyncHandler(async (req: Request, res: Response) => {
  const questionId = getParam(req, 'questionId');

  const question = await CodingQuestion.findOne({ questionId });

  if (!question) {
    throw AppError.notFound('Coding question not found');
  }

  const generation = await Generation.findOne({
    _id: question.generationId,
    userId: req.userId,
  });

  if (!generation) {
    throw AppError.notFound('Coding question not found');
  }

  res.json({
    success: true,
    data: { question },
  });
});

/**
 * Execute solution for a specific language via Judge0
 * POST /api/coding-questions/question/:questionId/execute
 */
export const executeSolution = asyncHandler(async (req: Request, res: Response) => {
  const questionId = getParam(req, 'questionId');
  const { language, customCode } = req.body;

  if (!language) throw AppError.badRequest('Language is required');

  const validLanguages = ['c', 'cpp', 'java', 'javascript', 'python'];
  if (!validLanguages.includes(language)) {
    throw AppError.badRequest(`Invalid language. Valid options: ${validLanguages.join(', ')}`);
  }

  const question = await CodingQuestion.findOne({ questionId });
  if (!question) throw AppError.notFound('Coding question not found');

  const generation = await Generation.findOne({
    _id: question.generationId,
    userId: req.userId,
  });
  if (!generation) throw AppError.notFound('Coding question not found');

  if (!judge0Service.isEnabled()) {
    throw AppError.badRequest('Code execution is not enabled. Set ENABLE_CODE_EXECUTION=true');
  }

  const codeToRun = customCode || question.solutionCode[language as keyof typeof question.solutionCode];
  if (!codeToRun) throw AppError.badRequest(`No ${language} solution found`);

  const result = await judge0Service.executeSolution(
    codeToRun,
    language,
    question.testCases as Array<{ id: number; input: string; expectedOutput: string }>
  );

  res.json({ success: true, data: { result, language, questionId } });
});

/**
 * Execute all 5 language solutions via Judge0
 * POST /api/coding-questions/question/:questionId/execute-all
 */
export const executeAllSolutions = asyncHandler(async (req: Request, res: Response) => {
  const questionId = getParam(req, 'questionId');

  const question = await CodingQuestion.findOne({ questionId });
  if (!question) throw AppError.notFound('Coding question not found');

  const generation = await Generation.findOne({
    _id: question.generationId,
    userId: req.userId,
  });
  if (!generation) throw AppError.notFound('Coding question not found');

  if (!judge0Service.isEnabled()) {
    throw AppError.badRequest('Code execution is not enabled. Set ENABLE_CODE_EXECUTION=true');
  }

  const questionData = {
    question_id: question.question_id || questionId,
    title: question.title,
    difficulty: question.difficulty as 'Easy' | 'Medium' | 'Hard',
    slug: question.slug || '',
    topic_tags: question.topic_tags,
    content: question.content,
    constraints: question.constraints,
    testCases: question.testCases as Array<{ id: number; input: string; expectedOutput: string }>,
    starterCode: question.starterCode as { c: string; cpp: string; java: string; javascript: string; python: string },
    solutionCode: question.solutionCode as { c: string; cpp: string; java: string; javascript: string; python: string },
    inputFormat: question.inputFormat || '',
    outputFormat: question.outputFormat || '',
  };

  const results = await judge0Service.executeAllSolutions(questionData);

  res.json({
    success: true,
    data: {
      results,
      summary: {
        total: results.length,
        passed: results.filter(r => r.status === 'accepted').length,
        failed: results.filter(r => !['accepted', 'skipped'].includes(r.status)).length,
      },
    },
  });
});

/**
 * Export coding questions as JSON
 * GET /api/coding-questions/:generationId/export
 */
export const exportCodingQuestions = asyncHandler(async (req: Request, res: Response) => {
  const generationId = getParam(req, 'generationId');
  const status = (req.query.status as string) || 'approved';

  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });
  if (!generation) throw AppError.notFound('Generation not found');

  const filter: Record<string, unknown> = {
    generationId: new mongoose.Types.ObjectId(generationId),
  };
  if (status !== 'all') filter.status = status;

  const questions = await CodingQuestion.find(filter).sort({ order: 1 }).lean();

  const exportData = {
    exportedAt: new Date().toISOString(),
    generationId,
    totalQuestions: questions.length,
    jdRequirements: generation.jdRequirements,
    questions: questions.map(q => ({
      question_id: q.question_id,
      title: q.title,
      difficulty: q.difficulty,
      slug: q.slug,
      topic_tags: q.topic_tags,
      content: q.content,
      constraints: q.constraints,
      testCases: q.testCases,
      starterCode: q.starterCode,
      solutionCode: q.solutionCode,
      inputFormat: q.inputFormat,
      outputFormat: q.outputFormat,
    })),
  };

  res.setHeader('Content-Disposition', `attachment; filename="coding-questions-${generationId}.json"`);
  res.setHeader('Content-Type', 'application/json');
  res.json(exportData);
});

/**
 * Get generation status for V3 pipeline
 * GET /api/coding-questions/:generationId/status
 */
export const getCodingGenerationStatus = asyncHandler(async (req: Request, res: Response) => {
  const generationId = getParam(req, 'generationId');

  const generation = await Generation.findOne({
    _id: generationId,
    userId: req.userId,
  });
  if (!generation) throw AppError.notFound('Generation not found');

  const questionStats = await CodingQuestion.aggregate([
    { $match: { generationId: new mongoose.Types.ObjectId(generationId) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const stats: Record<string, number> = {
    total: 0, approved: 0, reviewing: 0,
    executing: 0, rejected: 0, regenerating: 0,
    generating: 0, pending: 0,
  };

  (questionStats as Array<{ _id: string; count: number }>).forEach(s => {
    const key = s._id || 'pending';
    if (key in stats) stats[key] = s.count;
    stats.total += s.count;
  });

  const tracking = await RequestTracking.findOne({
    generationId: new mongoose.Types.ObjectId(generationId),
  }).sort({ createdAt: -1 });

  // Check if any questions have been generated (past generating state)
  // Status progression: generating -> reviewing -> executing -> approved/rejected
  const hasGeneratedQuestions = stats.total > 0 && (
    stats.reviewing > 0 || 
    stats.executing > 0 || 
    stats.approved > 0 || 
    stats.regenerating > 0
  );

  res.json({
    success: true,
    data: {
      generationId,
      status: generation.status,
      progress: generation.progress,
      errorMessage: generation.errorMessage,
      questionCategory: generation.questionCategory,
      questionStats: stats,
      hasGeneratedQuestions,  // True when at least 1 question exists and is past generating state
      tracking: tracking ? {
        requestId: tracking.requestId,
        status: tracking.status,
        totalQuestions: tracking.totalQuestions,
        approvedQuestions: tracking.approvedQuestions,
        stages: tracking.stages,
      } : null,
    },
  });
});
