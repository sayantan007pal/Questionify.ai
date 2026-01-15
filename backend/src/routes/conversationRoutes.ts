import { Router } from 'express';
import { body } from 'express-validator';
import {
  getConversation,
  getClarificationStatus,
  sendMessage,
  startClarification,
  clearConversation,
} from '../controllers/conversationController';
import { authenticate, validate } from '../middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Validation chains
const messageValidation = [
  body('message')
    .isString()
    .trim()
    .isLength({ min: 1, max: 10000 })
    .withMessage('Message must be 1-10,000 characters'),
];

// Routes
router.get('/:generationId', getConversation);
router.get('/:generationId/status', getClarificationStatus);
router.post('/:generationId/start', startClarification);
router.post('/:generationId/message', validate(messageValidation), sendMessage);
router.delete('/:generationId', clearConversation);

export default router;

