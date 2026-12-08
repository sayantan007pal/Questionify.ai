import { Router } from 'express';
import authenticate from '../middleware/auth';
import {
  getCodingQuestions,
  getCodingQuestion,
  executeSolution,
  executeAllSolutions,
  exportCodingQuestions,
  getCodingGenerationStatus,
} from '../controllers/codingQuestionController';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/coding-questions/:generationId
 * List all coding questions for a generation
 */
router.get('/:generationId', getCodingQuestions);

/**
 * GET /api/coding-questions/:generationId/status
 * Get generation pipeline status
 */
router.get('/:generationId/status', getCodingGenerationStatus);

/**
 * GET /api/coding-questions/:generationId/export
 * Export approved questions as JSON
 */
router.get('/:generationId/export', exportCodingQuestions);

/**
 * GET /api/coding-questions/question/:questionId
 * Get a single coding question with full details
 */
router.get('/question/:questionId', getCodingQuestion);

/**
 * POST /api/coding-questions/question/:questionId/execute
 * Execute solution for a specific language via Judge0
 */
router.post('/question/:questionId/execute', executeSolution);

/**
 * POST /api/coding-questions/question/:questionId/execute-all
 * Execute all 5 language solutions via Judge0
 */
router.post('/question/:questionId/execute-all', executeAllSolutions);

export default router;
