import { Router } from 'express';
import { authenticate } from '../middleware';
import {
  startMultiAgentGeneration,
  getRequestStatus,
  getApprovedQuestions,
  editQuestion,
  regenerateQuestionV2,
  bulkRegenerateQuestions,
  getAgentHealth,
} from '../controllers/requestController';

const router = Router();

// All routes require authentication (except agent health)
router.use(authenticate);

/**
 * @route   POST /api/requests/:generationId/start
 * @desc    Start a new multi-agent generation workflow
 * @access  Private
 */
router.post('/:generationId/start', startMultiAgentGeneration);

/**
 * @route   GET /api/requests/:requestId/status
 * @desc    Get the status of a multi-agent request (for polling)
 * @access  Private
 */
router.get('/:requestId/status', getRequestStatus);

/**
 * @route   GET /api/requests/:requestId/questions
 * @desc    Get questions for a request (approved by default)
 * @access  Private
 */
router.get('/:requestId/questions', getApprovedQuestions);

/**
 * @route   PUT /api/questions/:questionId/edit
 * @desc    Manually edit a question
 * @access  Private
 */
router.put('/questions/:questionId/edit', editQuestion);

/**
 * @route   POST /api/questions/:questionId/regenerate
 * @desc    Trigger regeneration for a specific question
 * @access  Private
 */
router.post('/questions/:questionId/regenerate', regenerateQuestionV2);

/**
 * @route   POST /api/questions/bulk-regenerate
 * @desc    Bulk regenerate multiple questions
 * @access  Private
 */
router.post('/questions/bulk-regenerate', bulkRegenerateQuestions);

/**
 * @route   GET /api/agents/health
 * @desc    Get agent health status
 * @access  Private
 */
router.get('/agents/health', getAgentHealth);

export default router;
