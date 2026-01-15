import { Router } from 'express';
import authRoutes from './authRoutes';
import generationRoutes from './generationRoutes';
import questionRoutes from './questionRoutes';
import conversationRoutes from './conversationRoutes';
import fileRoutes from './fileRoutes';
import requestRoutes from './requestRoutes';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Questionify API is running',
    timestamp: new Date().toISOString(),
  });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/generations', generationRoutes);
router.use('/questions', questionRoutes);
router.use('/conversations', conversationRoutes);
router.use('/files', fileRoutes);
router.use('/requests', requestRoutes); // V2 multi-agent routes

export default router;

