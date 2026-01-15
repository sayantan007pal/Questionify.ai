/**
 * Evaluation Module - Service
 * Handles Rubric-Based AI Evaluation business logic
 */

import { BaseService } from '../../core/base';
import {
  EvaluationModel,
  RubricModel,
  QuestionModel,
} from '../../infrastructure/database';
import { EvaluationStatus, RECOMMENDATION_THRESHOLDS } from '@shared';
import type {
  IEvaluation,
  IEvaluationSummary,
  ICriteriaScore,
  IRubric,
} from '@shared';

export class EvaluationService extends BaseService {
  constructor() {
    super('EvaluationService');
  }

  /**
   * Create a new evaluation for a candidate's answer
   */
  async createEvaluation(data: {
    interviewId: string;
    questionId: string;
    candidateAnswer: string;
    rubricId?: string;
  }): Promise<IEvaluation> {
    // Get question to determine rubric
    const question = await QuestionModel.findById(data.questionId);
    if (!question) {
      throw new Error('Question not found');
    }

    // Get rubric (use provided or default for question type)
    let rubric: IRubric | null;
    if (data.rubricId) {
      rubric = await RubricModel.findById(data.rubricId);
    } else {
      // Use type assertion as the property name may vary in the model
      const questionType = (question as any).type || (question as any).questionType || 'technical';
      rubric = await RubricModel.findOne({
        questionType,
        isDefault: true,
      });
    }

    if (!rubric) {
      throw new Error('No rubric found for this question type');
    }

    // Create pending evaluation
    const evaluation = await EvaluationModel.create({
      interviewId: data.interviewId,
      questionId: data.questionId,
      rubricId: rubric.id,
      candidateAnswer: data.candidateAnswer,
      status: EvaluationStatus.PENDING,
    });

    // Trigger async AI evaluation
    this.processEvaluation(evaluation.id, data.candidateAnswer, question, rubric).catch(
      (error) => {
        this.logError('Failed to process evaluation', error as Error, {
          evaluationId: evaluation.id,
        });
      }
    );

    this.logInfo('Evaluation created', { evaluationId: evaluation.id });

    return evaluation.toJSON() as unknown as IEvaluation;
  }

  /**
   * Process evaluation with AI (async)
   */
  private async processEvaluation(
    evaluationId: string,
    _candidateAnswer: string,
    _question: InstanceType<typeof QuestionModel>,
    rubric: IRubric
  ): Promise<void> {
    const startTime = Date.now();

    try {
      await EvaluationModel.findByIdAndUpdate(evaluationId, {
        status: EvaluationStatus.IN_PROGRESS,
      });

      // TODO: Implement actual AI evaluation using IAIProvider
      // For now, create placeholder scores
      const criteriaScores: ICriteriaScore[] = rubric.criteria.map((criterion) => ({
        criteriaId: criterion.id,
        criteriaType: criterion.type,
        score: Math.floor(Math.random() * criterion.maxScore), // Placeholder
        maxScore: criterion.maxScore,
        weight: criterion.weight,
        weightedScore: 0, // Will be calculated
        feedback: 'AI evaluation pending implementation',
        strengths: [],
        improvements: [],
      }));

      // Calculate weighted scores
      criteriaScores.forEach((cs) => {
        cs.weightedScore = (cs.score / cs.maxScore) * cs.weight;
      });

      const overallScore = criteriaScores.reduce((sum, cs) => sum + cs.weightedScore, 0);

      await EvaluationModel.findByIdAndUpdate(evaluationId, {
        status: EvaluationStatus.COMPLETED,
        criteriaScores,
        overallScore,
        overallFeedback: 'Evaluation completed',
        strengths: ['Good attempt'],
        areasForImprovement: ['Continue practicing'],
        aiModelUsed: 'placeholder',
        aiConfidenceScore: 0.85,
        processingTimeMs: Date.now() - startTime,
      });

      this.logInfo('Evaluation processed successfully', {
        evaluationId,
        overallScore,
        processingTimeMs: Date.now() - startTime,
      });
    } catch (error) {
      await EvaluationModel.findByIdAndUpdate(evaluationId, {
        status: EvaluationStatus.FAILED,
      });
      throw error;
    }
  }

  /**
   * Get evaluation by ID
   */
  async getEvaluation(id: string): Promise<IEvaluation | null> {
    const evaluation = await EvaluationModel.findById(id);
    return evaluation?.toJSON() as unknown as IEvaluation | null;
  }

  /**
   * Get evaluations for an interview
   */
  async getEvaluationsByInterview(interviewId: string): Promise<IEvaluation[]> {
    const evaluations = await EvaluationModel.find({ interviewId });
    return evaluations.map((e) => e.toJSON() as unknown as IEvaluation);
  }

  /**
   * Get evaluation summary for an interview
   */
  async getEvaluationSummary(interviewId: string): Promise<IEvaluationSummary> {
    const evaluations = await EvaluationModel.find({
      interviewId,
      status: EvaluationStatus.COMPLETED,
    });

    const totalQuestions = await EvaluationModel.countDocuments({ interviewId });
    const evaluatedQuestions = evaluations.length;

    if (evaluatedQuestions === 0) {
      return {
        interviewId,
        totalQuestions,
        evaluatedQuestions: 0,
        overallScore: 0,
        scoresByCategory: {},
        topStrengths: [],
        keyImprovements: [],
        recommendation: 'no_hire',
        confidenceLevel: 'low',
      };
    }

    const overallScore =
      evaluations.reduce((sum, e) => sum + (e.overallScore || 0), 0) / evaluatedQuestions;

    // Aggregate strengths and improvements
    const allStrengths = evaluations.flatMap((e) => e.strengths || []);
    const allImprovements = evaluations.flatMap((e) => e.areasForImprovement || []);

    // Determine recommendation
    let recommendation: IEvaluationSummary['recommendation'];
    if (overallScore >= RECOMMENDATION_THRESHOLDS.STRONG_HIRE) {
      recommendation = 'strong_hire';
    } else if (overallScore >= RECOMMENDATION_THRESHOLDS.HIRE) {
      recommendation = 'hire';
    } else if (overallScore >= RECOMMENDATION_THRESHOLDS.NO_HIRE) {
      recommendation = 'no_hire';
    } else {
      recommendation = 'strong_no_hire';
    }

    // Determine confidence
    const avgConfidence =
      evaluations.reduce((sum, e) => sum + (e.aiConfidenceScore || 0), 0) / evaluatedQuestions;
    const confidenceLevel: IEvaluationSummary['confidenceLevel'] =
      avgConfidence >= 0.8 ? 'high' : avgConfidence >= 0.6 ? 'medium' : 'low';

    return {
      interviewId,
      totalQuestions,
      evaluatedQuestions,
      overallScore: Math.round(overallScore * 100) / 100,
      scoresByCategory: {},
      topStrengths: [...new Set(allStrengths)].slice(0, 5),
      keyImprovements: [...new Set(allImprovements)].slice(0, 5),
      recommendation,
      confidenceLevel,
    };
  }
}

export const evaluationService = new EvaluationService();
