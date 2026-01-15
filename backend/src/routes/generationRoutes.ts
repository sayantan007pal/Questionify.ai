import { Router } from 'express';
import { body } from 'express-validator';
import {
  createGeneration,
  getGeneration,
  getGenerations,
  getProgress,
  updateRequirements,
  startGeneration,
  deleteGeneration,
} from '../controllers/generationController';
import { authenticate, validate } from '../middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation chains
const createValidation = [
  body('sourceContent')
    .isString()
    .isLength({ min: 50, max: 100000 })
    .withMessage('Source content must be 50-100,000 characters'),
  body('requirements.topic')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Topic must be max 200 characters'),
  body('requirements.useCase')
    .optional()
    .isString()
    .trim()
    .withMessage('Use case must be a string'),
  body('requirements.difficultyLevel')
    .optional()
    .isIn(['easy', 'medium', 'hard', 'auto'])
    .withMessage('Invalid difficulty level'),
  body('requirements.outputFormats')
    .optional()
    .isArray()
    .withMessage('Output formats must be an array'),
  body('requirements.questionsPerFile')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Questions per file must be 1-100'),
  body('requirements.questionTypes')
    .optional()
    .isArray()
    .withMessage('Question types must be an array'),
];

const updateValidation = [
  body('requirements').isObject().withMessage('Requirements must be an object'),
];

// Routes
router.post('/', validate(createValidation), createGeneration);
router.get('/', getGenerations);
router.get('/:id', getGeneration);
router.get('/:id/progress', getProgress);
router.put('/:id/requirements', validate(updateValidation), updateRequirements);
router.post('/:id/start', startGeneration);
router.delete('/:id', deleteGeneration);

export default router;
