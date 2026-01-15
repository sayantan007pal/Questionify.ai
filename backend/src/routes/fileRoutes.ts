import { Router } from 'express';
import { body } from 'express-validator';
import {
  generateFiles,
  getFiles,
  getDownloadUrl,
  streamFile,
  deleteFile,
} from '../controllers/fileController';
import { authenticate, validate } from '../middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation chains
const generateValidation = [
  body('generationId').isMongoId().withMessage('Valid generation ID is required'),
  body('formats')
    .optional()
    .isArray()
    .withMessage('Formats must be an array'),
  body('formats.*')
    .optional()
    .isIn(['pdf', 'docx', 'json', 'csv', 'txt'])
    .withMessage('Invalid format'),
  body('options').optional().isObject().withMessage('Options must be an object'),
  body('options.includeAnswers')
    .optional()
    .isBoolean()
    .withMessage('includeAnswers must be a boolean'),
  body('options.includeExplanations')
    .optional()
    .isBoolean()
    .withMessage('includeExplanations must be a boolean'),
];

// Routes
router.post('/generate', validate(generateValidation), generateFiles);
router.get('/generation/:generationId', getFiles);
router.get('/:id/download', getDownloadUrl);
router.get('/:id/stream', streamFile);
router.delete('/:id', deleteFile);

export default router;

