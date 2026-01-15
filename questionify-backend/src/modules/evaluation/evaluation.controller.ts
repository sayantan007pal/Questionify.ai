/**
 * Evaluation Module - Controller
 * Handles HTTP request/response for evaluations
 */

import type { Request, Response } from 'express';
import { BaseController } from '../../core/base';
import { evaluationService } from './evaluation.service';
import { createEvaluationSchema, objectIdSchema } from '@shared';

export class EvaluationController extends BaseController {
  /**
   * Create new evaluation
   * POST /evaluations
   */
  createEvaluation = this.asyncHandler(async (req: Request, res: Response) => {
    const validation = createEvaluationSchema.safeParse(req.body);

    if (!validation.success) {
      return this.sendBadRequest(res, 'Validation failed', validation.error.flatten().fieldErrors);
    }

    const evaluation = await evaluationService.createEvaluation(validation.data as { interviewId: string; questionId: string; candidateAnswer: string; rubricId?: string });

    return this.sendCreated(res, evaluation, 'Evaluation created and processing started');
  });

  /**
   * Get evaluation by ID
   * GET /evaluations/:id
   */
  getEvaluation = this.asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const idValidation = objectIdSchema.safeParse(id);
    if (!idValidation.success) {
      return this.sendBadRequest(res, 'Invalid evaluation ID');
    }

    const evaluation = await evaluationService.getEvaluation(id);

    if (!evaluation) {
      return this.sendNotFound(res, 'Evaluation');
    }

    return this.sendSuccess(res, evaluation);
  });

  /**
   * Get evaluations for an interview
   * GET /evaluations/interview/:interviewId
   */
  getEvaluationsByInterview = this.asyncHandler(async (req: Request, res: Response) => {
    const { interviewId } = req.params;

    const idValidation = objectIdSchema.safeParse(interviewId);
    if (!idValidation.success) {
      return this.sendBadRequest(res, 'Invalid interview ID');
    }

    const evaluations = await evaluationService.getEvaluationsByInterview(interviewId);

    return this.sendSuccess(res, { items: evaluations });
  });

  /**
   * Get evaluation summary for an interview
   * GET /evaluations/interview/:interviewId/summary
   */
  getEvaluationSummary = this.asyncHandler(async (req: Request, res: Response) => {
    const { interviewId } = req.params;

    const idValidation = objectIdSchema.safeParse(interviewId);
    if (!idValidation.success) {
      return this.sendBadRequest(res, 'Invalid interview ID');
    }

    const summary = await evaluationService.getEvaluationSummary(interviewId);

    return this.sendSuccess(res, summary);
  });
}
