/**
 * Evaluation Module - Rubric-Based AI Evaluation
 * This module handles AI-powered interview evaluation using rubrics
 */

import { Router } from 'express';
import { EvaluationController } from './evaluation.controller';

const router = Router();
const evaluationController = new EvaluationController();

// POST /evaluations - Create new evaluation
router.post('/', evaluationController.createEvaluation);

// GET /evaluations/:id - Get evaluation by ID
router.get('/:id', evaluationController.getEvaluation);

// GET /evaluations/interview/:interviewId - Get evaluations for an interview
router.get('/interview/:interviewId', evaluationController.getEvaluationsByInterview);

// GET /evaluations/interview/:interviewId/summary - Get evaluation summary
router.get('/interview/:interviewId/summary', evaluationController.getEvaluationSummary);

export const evaluationRoutes = router;
