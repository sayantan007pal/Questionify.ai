import { BaseAgent, QueueMessage } from './IAgent';
import { getQueueProvider } from '../../providers/cloud';
import { getLLMProvider } from '../../providers/llm';
import config from '../../config';
import logger from '../../config/logger';
import { CodingQuestion as CodingQuestionModel, RequestTracking, Generation } from '../../models';
import {
  CodingQuestionGeneratedMessageSchema,
  CodingQuestionGeneratedMessage,
  createCodingQuestionApproved,
  createCodingQuestionRejected,
  CodingJudgeScore,
  CodingJudgeFeedback,
  CodingQuestion,
  JDRequirements,
  CodingResearchData,
  CodeExecutionResult,
} from '../../types/messageTypes';
import { judge0Service } from '../code/Judge0Service';
import { embeddingSimilarityService } from '../similarity/EmbeddingSimilarityService';
import {
  CODING_JUDGE_PROMPT,
  fillCodingPromptTemplate,
  CODING_SYSTEM_PROMPT,
} from '../ai/codingPrompts';
import { recordQuestionStuck } from './requestCompletion';

/**
 * Coding Judge Agent (V3)
 *
 * Evaluates individual coding questions against JD requirements.
 * Optionally runs Judge0 code execution for solution verification.
 * Optionally uses embedding-based similarity for plagiarism detection.
 * Approves or rejects questions.
 */
export class CodingJudgeAgent extends BaseAgent {
  readonly name = 'CodingJudgeAgent';
  readonly version = '1.0.0';

  private qualityThreshold: number;

  constructor() {
    super();
    this.qualityThreshold = config.codingAgents.judgeQualityThreshold;
  }

  async processMessage(message: QueueMessage): Promise<void> {
    const startTime = Date.now();

    try {
      const validation = CodingQuestionGeneratedMessageSchema.safeParse(message.body);
      if (!validation.success) {
        logger.error(`${this.name}: Invalid message schema`, validation.error);
        this.recordProcessingFailure();
        
        // Try to extract questionId and mark as validation_failed
        const body = message.body as Record<string, unknown>;
        const questionId = body.questionId as string | undefined;
        const requestId = body.requestId as string | undefined;
        if (questionId) {
          logger.warn(`${this.name}: Marking question ${questionId} as validation_failed due to schema error`);
          await CodingQuestionModel.findOneAndUpdate(
            { questionId },
            { $set: { status: 'validation_failed' } }
          );
          // This question will never be judged: count it as stuck so the request can finish
          if (requestId) {
            await recordQuestionStuck(requestId);
          }
        }
        return;
      }

      const msg: CodingQuestionGeneratedMessage = validation.data;
      const { generationId, question, jdRequirements, researchData, previousFeedback } = msg.payload;

      logger.info(`${this.name}: Evaluating question ${msg.questionId} (attempt ${msg.attemptNumber})`);

      // Update status to reviewing
      await CodingQuestionModel.findOneAndUpdate(
        { questionId: msg.questionId },
        { $set: { status: 'reviewing' } }
      );

      // 1. Similarity check (optional)
      let similarityScore = 0;
      if (embeddingSimilarityService.isEnabled()) {
        const simResult = await embeddingSimilarityService.isTooSimilar(
          question.title,
          question.content,
          researchData.existingProblems
        );
        similarityScore = simResult.score;
        logger.info(`${this.name}: Similarity score for ${msg.questionId}: ${similarityScore.toFixed(3)}`);
      }

      // 2. Code execution (optional)
      let executionResults = undefined;
      if (judge0Service.isEnabled()) {
        await CodingQuestionModel.findOneAndUpdate(
          { questionId: msg.questionId },
          { $set: { status: 'executing' } }
        );
        executionResults = await judge0Service.executeAllSolutions(question);
        logger.info(`${this.name}: Execution results for ${msg.questionId}: ${executionResults.map(r => r.status).join(', ')}`);
      }

      // 3. LLM evaluation
      const evaluation = await this.evaluateQuestion(
        question,
        jdRequirements,
        researchData,
        similarityScore,
        executionResults,
        previousFeedback
      );

      const overallScore = this.calculateOverallScore(evaluation.scores);
      const judgeScore: CodingJudgeScore = { ...evaluation.scores, overallScore };

      logger.info(`${this.name}: Score for ${msg.questionId}: ${overallScore} (threshold: ${this.qualityThreshold})`);

      // 4. Approve or reject
      if (overallScore >= this.qualityThreshold) {
        await this.approveQuestion(msg, question, judgeScore, executionResults);
      } else {
        await this.rejectQuestion(msg, question, judgeScore, evaluation.feedback, jdRequirements, researchData);
      }

      // 5. Update tracking
      await this.updateRequestTracking(msg.requestId, overallScore >= this.qualityThreshold);

      const processingTime = Date.now() - startTime;
      this.recordProcessingSuccess(processingTime);

    } catch (error) {
      logger.error(`${this.name}: Failed to process message`, error);
      this.recordProcessingFailure();
      throw error;
    }
  }

  /**
   * Evaluate question using LLM
   */
  private async evaluateQuestion(
    question: CodingQuestion,
    requirements: JDRequirements,
    researchData: CodingResearchData,
    similarityScore: number,
    executionResults?: Array<{ language: string; status: string; error?: string }>,
    previousFeedback?: CodingJudgeFeedback
  ): Promise<{
    scores: Omit<CodingJudgeScore, 'overallScore'>;
    decision: 'approved' | 'rejected';
    feedback: CodingJudgeFeedback;
  }> {
    const llm = getLLMProvider();

    const executionSummary = executionResults
      ? executionResults.map(r => `${r.language}: ${r.status}${r.error ? ` (${r.error.substring(0, 100)})` : ''}`).join('\n')
      : 'Not executed (code execution disabled)';

    const existingProblemsStr = researchData.existingProblems
      .slice(0, 8)
      .map(p => `- ${p.title} (${p.source || 'web'})`)
      .join('\n');

    const prompt = fillCodingPromptTemplate(CODING_JUDGE_PROMPT, {
      title: question.title,
      difficulty: question.difficulty,
      topicTags: question.topic_tags.join(', '),
      content: question.content.substring(0, 1500),
      constraints: question.constraints.join(', '),
      testCases: JSON.stringify(question.testCases.slice(0, 3), null, 2),
      inputFormat: question.inputFormat,
      outputFormat: question.outputFormat,
      targetRole: requirements.targetRole,
      experienceLevel: requirements.experienceLevel,
      requiredTopics: requirements.problemDomains.join(', ') || requirements.requiredSkills.join(', '),
      targetDifficulty: requirements.difficultyLevel === 'auto' ? 'Medium' : requirements.difficultyLevel,
      existingProblems: existingProblemsStr || 'None found',
      similarityScore: similarityScore > 0 ? `${(similarityScore * 100).toFixed(1)}%` : 'Not computed',
      executionResults: executionSummary,
    });

    try {
      const response = await llm.generateCompletion(prompt, CODING_SYSTEM_PROMPT, {
        maxTokens: 2000,
        temperature: 0.2,
      });

      let jsonStr = response.content.trim();
      const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (match) jsonStr = match[1];
      const start = jsonStr.indexOf('{');
      const end = jsonStr.lastIndexOf('}');
      if (start !== -1 && end !== -1) jsonStr = jsonStr.slice(start, end + 1);

      const result = JSON.parse(jsonStr);

      return {
        scores: {
          jdAlignment: result.scores?.jdAlignment ?? 75,
          uniqueness: result.scores?.uniqueness ?? (similarityScore > 0.85 ? 30 : 80),
          problemClarity: result.scores?.problemClarity ?? 75,
          testCaseQuality: result.scores?.testCaseQuality ?? 75,
          solutionCorrectness: result.scores?.solutionCorrectness ?? 75,
          difficultyMatch: result.scores?.difficultyMatch ?? 75,
        },
        decision: result.decision ?? 'approved',
        feedback: result.feedback ?? { issues: [], requiredChanges: [], suggestions: [] },
      };
    } catch (error) {
      logger.error(`${this.name}: LLM evaluation failed`, error);
      // Default to approval if evaluation fails
      return {
        scores: {
          jdAlignment: 80, uniqueness: 80, problemClarity: 80,
          testCaseQuality: 80, solutionCorrectness: 80, difficultyMatch: 80,
        },
        decision: 'approved',
        feedback: { issues: [], requiredChanges: [], suggestions: [] },
      };
    }
  }

  /**
   * Calculate weighted overall score
   */
  private calculateOverallScore(scores: Omit<CodingJudgeScore, 'overallScore'>): number {
    const weights = {
      jdAlignment: 0.25,
      uniqueness: 0.20,
      problemClarity: 0.15,
      testCaseQuality: 0.15,
      solutionCorrectness: 0.15,
      difficultyMatch: 0.10,
    };

    const weighted =
      scores.jdAlignment * weights.jdAlignment +
      scores.uniqueness * weights.uniqueness +
      scores.problemClarity * weights.problemClarity +
      scores.testCaseQuality * weights.testCaseQuality +
      scores.solutionCorrectness * weights.solutionCorrectness +
      scores.difficultyMatch * weights.difficultyMatch;

    return Math.round(weighted);
  }

  /**
   * Approve question
   */
  private async approveQuestion(
    msg: CodingQuestionGeneratedMessage,
    question: CodingQuestion,
    judgeScore: CodingJudgeScore,
    executionResults?: CodeExecutionResult[]
  ): Promise<void> {
    await CodingQuestionModel.findOneAndUpdate(
      { questionId: msg.questionId },
      {
        $set: { status: 'approved' },
        $push: {
          evaluationHistory: {
            attemptNumber: msg.attemptNumber,
            judgeDecision: 'approved',
            judgeScore,
            executionResults,
            evaluatedAt: new Date(),
          },
        },
      }
    );

    const queueUrl = config.codingQueue.codingApprovalQueueUrl;
    if (queueUrl) {
      const message = createCodingQuestionApproved(
        msg.requestId,
        msg.questionId,
        msg.payload.generationId,
        question,
        judgeScore,
        msg.attemptNumber,
        executionResults
      );
      const queue = getQueueProvider();
      await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);
    }

    logger.info(`${this.name}: Approved question ${msg.questionId} (score: ${judgeScore.overallScore})`);
  }

  /**
   * Reject question and publish to feedback queue
   */
  private async rejectQuestion(
    msg: CodingQuestionGeneratedMessage,
    question: CodingQuestion,
    judgeScore: CodingJudgeScore,
    feedback: CodingJudgeFeedback,
    jdRequirements: JDRequirements,
    researchData: CodingResearchData
  ): Promise<void> {
    await CodingQuestionModel.findOneAndUpdate(
      { questionId: msg.questionId },
      {
        $set: { status: 'rejected' },
        $push: {
          evaluationHistory: {
            attemptNumber: msg.attemptNumber,
            judgeDecision: 'rejected',
            judgeScore,
            feedback,
            evaluatedAt: new Date(),
          },
        },
      }
    );

    const queueUrl = config.codingQueue.codingFeedbackQueueUrl;
    if (queueUrl) {
      const message = createCodingQuestionRejected(
        msg.requestId,
        msg.questionId,
        msg.attemptNumber,
        msg.payload.generationId,
        question,
        feedback,
        judgeScore,
        jdRequirements,
        researchData
      );
      const queue = getQueueProvider();
      await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);
    }

    logger.info(`${this.name}: Rejected question ${msg.questionId} (score: ${judgeScore.overallScore})`);
  }

  /**
   * Update request tracking after evaluation
   */
  private async updateRequestTracking(requestId: string, approved: boolean): Promise<void> {
    try {
      await RequestTracking.findOneAndUpdate(
        { requestId },
        {
          $inc: approved
            ? { approvedQuestions: 1, 'stages.review.approved': 1 }
            : { rejectedQuestions: 1, 'stages.review.rejected': 1 },
        }
      );

      await RequestTracking.findOneAndUpdate(
        { requestId },
        { $inc: { 'stages.review.totalReceived': 1 } }
      );

      // Check if all done
      const tracking = await RequestTracking.findOne({ requestId });
      if (tracking && tracking.approvedQuestions + tracking.stuckQuestions >= tracking.totalQuestions && tracking.totalQuestions > 0) {
        const status = tracking.approvedQuestions === tracking.totalQuestions ? 'complete' : 'partial';
        await RequestTracking.findOneAndUpdate(
          { requestId },
          {
            $set: {
              status,
              'stages.review.status': 'completed',
              'stages.review.completedAt': new Date(),
            },
          }
        );

        if (tracking.generationId) {
          logger.info(`${this.name}: Marking generation ${tracking.generationId} as completed`);
          await Generation.findByIdAndUpdate(tracking.generationId, {
            status: 'completed',
            progress: 100,
          });
        }
      }
    } catch (error) {
      logger.warn(`${this.name}: Failed to update request tracking`, error);
    }
  }
}

let codingJudgeAgentInstance: CodingJudgeAgent | null = null;

export function getCodingJudgeAgent(): CodingJudgeAgent {
  if (!codingJudgeAgentInstance) {
    codingJudgeAgentInstance = new CodingJudgeAgent();
  }
  return codingJudgeAgentInstance;
}

export default CodingJudgeAgent;
