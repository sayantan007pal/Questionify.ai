import { Router } from 'express';
import { body } from 'express-validator';
import {
  getQuestionsByGeneration,
  getQuestion,
  updateQuestion,
  regenerateQuestion,
  bulkRegenerate,
  deleteQuestion,
} from '../controllers/questionController';
import { authenticate, validate } from '../middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation chains
const updateValidation = [
  body('content').optional().isString().trim().withMessage('Content must be a string'),
  body('type')
    .optional()
    .isIn(['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'])
    .withMessage('Invalid question type'),
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Invalid difficulty level'),
  body('explanation')
    .optional()
    .isString()
    .trim()
    .withMessage('Explanation must be a string'),
  body('options').optional().isArray().withMessage('Options must be an array'),
  body('correctAnswer')
    .optional()
    .isString()
    .trim()
    .withMessage('Correct answer must be a string'),
];

const regenerateValidation = [
  body('feedback').optional().isString().withMessage('Feedback must be a string'),
];

const bulkRegenerateValidation = [
  body('questionIds').isArray({ min: 1 }).withMessage('Question IDs are required'),
];

// Routes
router.get('/generation/:generationId', getQuestionsByGeneration);
router.get('/:id', getQuestion);
router.put('/:id', validate(updateValidation), updateQuestion);
router.post('/:id/regenerate', validate(regenerateValidation), regenerateQuestion);
router.post('/generation/:generationId/regenerate', validate(bulkRegenerateValidation), bulkRegenerate);
router.delete('/:id', deleteQuestion);

export default router;
