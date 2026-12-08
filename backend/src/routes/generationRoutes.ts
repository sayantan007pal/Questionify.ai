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
  createCodingGeneration,
  listCodingGenerations,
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

// V3 Coding Generation Validation
const codingGenerationValidation = [
  body('jdRequirements.targetRole')
    .isString()
    .notEmpty()
    .withMessage('targetRole is required'),
  body('jdRequirements.experienceLevel')
    .isIn(['junior', 'mid', 'senior', 'lead'])
    .withMessage('experienceLevel must be junior, mid, senior, or lead'),
  body('jdRequirements.questionsCount')
    .isInt({ min: 1, max: 15 })
    .withMessage('questionsCount must be between 1 and 15'),
  body('jdRequirements.requiredSkills')
    .optional()
    .isArray()
    .withMessage('requiredSkills must be an array'),
];

// Routes
router.post('/', validate(createValidation), createGeneration);
router.get('/', getGenerations);

// V3 Coding Generation Routes
router.post('/coding', validate(codingGenerationValidation), createCodingGeneration);
router.get('/coding/list', listCodingGenerations);

router.get('/:id', getGeneration);
router.get('/:id/progress', getProgress);
router.put('/:id/requirements', validate(updateValidation), updateRequirements);
router.post('/:id/start', startGeneration);
router.delete('/:id', deleteGeneration);

export default router;
