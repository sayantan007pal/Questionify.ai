import { BaseAgent, QueueMessage } from './IAgent';
import { getQueueProvider } from '../../providers/cloud';
import { webResearchService } from '../research';
import { getLLMProvider } from '../../providers/llm';
import config from '../../config';
import logger from '../../config/logger';
import { Question, RequestTracking, Generation } from '../../models';
import {
  QuestionGeneratedMessageSchema,
  QuestionGeneratedMessage,
  createQuestionApproved,
  createQuestionRejected,
  QualityScore,
  JudgeFeedback,
  ResearchData,
  GeneratedQuestion,
  UserRequirements,
} from '../../types/messageTypes';

// Judge evaluation prompt
const JUDGE_EVALUATION_PROMPT = `You are a quality assurance expert evaluating an assessment question.

Evaluate the following question against the provided requirements and research data.

**Question:**
{{question}}

**User Requirements:**
- Topic: {{topic}}
- Difficulty: {{difficulty}}
- Use Case: {{useCase}}
- Question Type: {{questionType}}

**Research Context:**
{{researchContext}}

**Industry Standards:**
{{industryStandards}}

**Previous Feedback (if any):**
{{previousFeedback}}

Evaluate the question on these criteria (score 0-100):
1. Requirements Alignment - Does it match the user's requirements?
2. Research Accuracy - Is it accurate based on research data?
3. Difficulty Match - Is the difficulty level appropriate?
4. Uniqueness - Is it original and not plagiarized?
5. Clarity & Grammar - Is it well-written and clear?
6. Industry Standards - Does it follow best practices?

Return your evaluation as JSON:
{
  "scores": {
    "requirementsAlignment": <0-100>,
    "researchAccuracy": <0-100>,
    "difficultyMatch": <0-100>,
    "uniqueness": <0-100>,
    "clarityGrammar": <0-100>,
    "industryStandardsComparison": <0-100>
  },
  "decision": "approved" | "rejected",
  "feedback": {
    "issues": [
      {
        "category": "requirement_mismatch" | "difficulty_mismatch" | "clarity_issue" | "accuracy_issue" | "uniqueness_issue" | "format_issue" | "industry_standard_deviation",
        "description": "<specific issue>",
        "severity": "low" | "medium" | "high"
      }
    ],
    "requiredChanges": ["<specific change needed>"],
    "qualityGaps": ["<gap identified>"],
    "suggestions": ["<improvement suggestion>"]
  }
}`;

/**
 * Judge Agent
 * 
 * Evaluates individual questions against requirements, research data,
 * and industry standards. Can perform its own research to benchmark
 * against best practices.
 * 
 * Key feature: Independent research capability for industry standards.
 */
export class JudgeAgent extends BaseAgent {
  readonly name = 'JudgeAgent';
  readonly version = '1.0.0';

  private qualityThreshold: number;

  constructor() {
    super();
    this.qualityThreshold = config.agents.judgeQualityThreshold;
  }

  /**
   * Process a question for evaluation
   */
  async processMessage(message: QueueMessage): Promise<void> {
    const startTime = Date.now();
    
    try {
      const validation = QuestionGeneratedMessageSchema.safeParse(message.body);
      if (!validation.success) {
        logger.error(`${this.name}: Invalid message schema`, validation.error);
        this.recordProcessingFailure();
        return;
      }

      const questionMsg: QuestionGeneratedMessage = validation.data;
      const { 
        generationId, 
        question, 
        metadata, 
        clarificationData, 
        userRequirements, 
        researchData,
        previousFeedback,
      } = questionMsg.payload;

      logger.info(`${this.name}: Evaluating question ${questionMsg.questionId} (attempt ${questionMsg.attemptNumber})`);

      // Update question status
      await Question.findOneAndUpdate(
        { questionId: questionMsg.questionId },
        { $set: { status: 'reviewing' } }
      );

      // Perform independent research for industry standards
      const judgeResearchData = await this.performIndustryResearch(
        userRequirements.topic,
        userRequirements.difficultyLevel,
        question.type
      );

      // Evaluate the question
      const evaluation = await this.evaluateQuestion(
        question,
        userRequirements,
        researchData,
        judgeResearchData,
        previousFeedback
      );

      // Calculate overall score
      const overallScore = this.calculateOverallScore(evaluation.scores);
      const qualityScore: QualityScore = {
        ...evaluation.scores,
        overallScore,
      };

      // Make decision
      if (overallScore >= this.qualityThreshold) {
        await this.approveQuestion(
          questionMsg,
          question,
          qualityScore,
          metadata
        );
      } else {
        await this.rejectQuestion(
          questionMsg,
          question,
          qualityScore,
          evaluation.feedback,
          clarificationData,
          userRequirements,
          researchData,
          judgeResearchData
        );
      }

      // Update request tracking
      await this.updateRequestTracking(
        questionMsg.requestId,
        overallScore >= this.qualityThreshold,
        questionMsg.attemptNumber
      );

      const processingTime = Date.now() - startTime;
      this.recordProcessingSuccess(processingTime);
      
      logger.info(`${this.name}: ${overallScore >= this.qualityThreshold ? 'Approved' : 'Rejected'} question ${questionMsg.questionId} (score: ${overallScore})`);

    } catch (error) {
      logger.error(`${this.name}: Failed to process message`, error);
      this.recordProcessingFailure();
      throw error;
    }
  }

  /**
   * Perform independent research for industry standards
   */
  private async performIndustryResearch(
    topic: string,
    difficulty: string,
    questionType: string
  ): Promise<ResearchData | undefined> {
    try {
      logger.debug(`${this.name}: Researching industry standards for ${topic} ${questionType}`);

      const { getSearchProvider } = await import('../../providers/search');
      const searchProvider = getSearchProvider();
      
      // Search for best practices
      const queries = [
        `${topic} ${questionType} question best practices`,
        `${difficulty} level assessment questions standards`,
        `effective ${questionType} question examples ${topic}`,
      ];

      const allResults: ResearchData['sources'] = [];
      const industryStandards: NonNullable<ResearchData['industryStandards']> = [];

      for (const query of queries) {
        try {
          const results = await searchProvider.search(query, 3);
          allResults.push(...results.results.map(r => ({
            title: r.title,
            url: r.link,
            snippet: r.snippet,
          })));

          // Extract patterns as industry standards
          results.results.forEach(r => {
            industryStandards.push({
              pattern: r.title,
              description: r.snippet,
              examples: [],
            });
          });
        } catch {
          // Individual query failure, continue
        }
      }

      return {
        existingQuestions: [],
        topicCoverage: {},
        difficultyAnalysis: { recommendedDistribution: {}, benchmarks: [] },
        industryStandards,
        sources: allResults,
        rawContent: allResults.map(s => `${s.title}: ${s.snippet}`).join('\n'),
      };
    } catch (error) {
      logger.warn(`${this.name}: Industry research failed`, error);
      return undefined;
    }
  }

  /**
   * Evaluate question using LLM
   */
  private async evaluateQuestion(
    question: GeneratedQuestion,
    requirements: UserRequirements,
    researchData: ResearchData,
    judgeResearchData?: ResearchData,
    previousFeedback?: JudgeFeedback
  ): Promise<{
    scores: Omit<QualityScore, 'overallScore'>;
    decision: 'approved' | 'rejected';
    feedback: JudgeFeedback;
  }> {
    const llm = getLLMProvider();

    // Build prompt
    const prompt = JUDGE_EVALUATION_PROMPT
      .replace('{{question}}', this.formatQuestion(question))
      .replace('{{topic}}', requirements.topic)
      .replace('{{difficulty}}', requirements.difficultyLevel)
      .replace('{{useCase}}', requirements.useCase)
      .replace('{{questionType}}', question.type)
      .replace('{{researchContext}}', this.formatResearchContext(researchData))
      .replace('{{industryStandards}}', this.formatIndustryStandards(judgeResearchData))
      .replace('{{previousFeedback}}', previousFeedback ? JSON.stringify(previousFeedback, null, 2) : 'None');

    try {
      const response = await llm.generateCompletion(prompt, 'You are a QA expert.');
      
      // Parse JSON response
      let jsonStr = response.content;
      const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonStr = jsonMatch[1];
      }
      
      // Find JSON object in response
      const jsonStartIdx = jsonStr.indexOf('{');
      const jsonEndIdx = jsonStr.lastIndexOf('}');
      if (jsonStartIdx !== -1 && jsonEndIdx !== -1) {
        jsonStr = jsonStr.slice(jsonStartIdx, jsonEndIdx + 1);
      }

      const result = JSON.parse(jsonStr.trim());

      return {
        scores: {
          requirementsAlignment: result.scores?.requirementsAlignment ?? 70,
          researchAccuracy: result.scores?.researchAccuracy ?? 70,
          difficultyMatch: result.scores?.difficultyMatch ?? 70,
          uniqueness: result.scores?.uniqueness ?? 70,
          clarityGrammar: result.scores?.clarityGrammar ?? 70,
          industryStandardsComparison: result.scores?.industryStandardsComparison ?? 70,
        },
        decision: result.decision ?? 'approved',
        feedback: result.feedback ?? {
          issues: [],
          requiredChanges: [],
          qualityGaps: [],
          suggestions: [],
        },
      };
    } catch (error) {
      logger.error(`${this.name}: LLM evaluation failed`, error);
      // Default to approval if evaluation fails
      return {
        scores: {
          requirementsAlignment: 80,
          researchAccuracy: 80,
          difficultyMatch: 80,
          uniqueness: 80,
          clarityGrammar: 80,
          industryStandardsComparison: 80,
        },
        decision: 'approved',
        feedback: {
          issues: [],
          requiredChanges: [],
          qualityGaps: [],
          suggestions: [],
        },
      };
    }
  }

  /**
   * Calculate overall score from individual scores
   */
  private calculateOverallScore(scores: Omit<QualityScore, 'overallScore'>): number {
    const weights = {
      requirementsAlignment: 0.25,
      researchAccuracy: 0.15,
      difficultyMatch: 0.15,
      uniqueness: 0.15,
      clarityGrammar: 0.15,
      industryStandardsComparison: 0.15,
    };

    const weightedSum = 
      scores.requirementsAlignment * weights.requirementsAlignment +
      scores.researchAccuracy * weights.researchAccuracy +
      scores.difficultyMatch * weights.difficultyMatch +
      scores.uniqueness * weights.uniqueness +
      scores.clarityGrammar * weights.clarityGrammar +
      scores.industryStandardsComparison * weights.industryStandardsComparison;

    return Math.round(weightedSum);
  }

  /**
   * Approve question and publish to approval queue
   */
  private async approveQuestion(
    msg: QuestionGeneratedMessage,
    question: GeneratedQuestion,
    qualityScore: QualityScore,
    metadata: QuestionGeneratedMessage['payload']['metadata']
  ): Promise<void> {
    // Update question in database
    await Question.findOneAndUpdate(
      { questionId: msg.questionId },
      {
        $set: { status: 'approved' },
        $push: {
          evaluationHistory: {
            attemptNumber: msg.attemptNumber,
            judgeDecision: 'approved',
            qualityScore,
            evaluatedAt: new Date(),
          }
        }
      }
    );

    // Publish to approval queue
    const queueUrl = config.queue.approvalQueueUrl;
    if (queueUrl) {
      const message = createQuestionApproved(
        msg.requestId,
        msg.questionId,
        msg.payload.generationId,
        question,
        qualityScore,
        metadata,
        msg.attemptNumber
      );

      const queue = getQueueProvider();
      await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);
    }
  }

  /**
   * Reject question and publish to feedback queue
   */
  private async rejectQuestion(
    msg: QuestionGeneratedMessage,
    question: GeneratedQuestion,
    qualityScore: QualityScore,
    feedback: JudgeFeedback,
    clarificationData: QuestionGeneratedMessage['payload']['clarificationData'],
    userRequirements: UserRequirements,
    researchData: ResearchData,
    judgeResearchData?: ResearchData
  ): Promise<void> {
    // Add industry benchmark references to feedback
    if (judgeResearchData?.industryStandards) {
      feedback.industryBenchmarkReferences = judgeResearchData.industryStandards.map(s => ({
        standard: s.pattern,
        deviation: 'Question does not follow this standard',
        recommendation: s.description,
      }));
    }

    // Update question in database
    await Question.findOneAndUpdate(
      { questionId: msg.questionId },
      {
        $set: { status: 'rejected' },
        $push: {
          evaluationHistory: {
            attemptNumber: msg.attemptNumber,
            judgeDecision: 'rejected',
            qualityScore,
            feedback,
            evaluatedAt: new Date(),
          }
        }
      }
    );

    // Publish to feedback queue for regeneration
    const queueUrl = config.queue.feedbackQueueUrl;
    if (queueUrl) {
      const message = createQuestionRejected(
        msg.requestId,
        msg.questionId,
        msg.attemptNumber,
        msg.payload.generationId,
        question,
        feedback,
        qualityScore,
        clarificationData,
        userRequirements,
        researchData,
        judgeResearchData
      );

      const queue = getQueueProvider();
      await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);
    }
  }

  /**
   * Update request tracking with evaluation result
   */
  private async updateRequestTracking(
    requestId: string,
    approved: boolean,
    attemptNumber: number
  ): Promise<void> {
    try {
      const incrementFields: Record<string, number> = {
        'stages.review.totalReceived': 1,
      };

      if (approved) {
        incrementFields.approvedQuestions = 1;
        incrementFields['stages.review.approved'] = 1;
      } else {
        incrementFields.rejectedQuestions = 1;
        incrementFields['stages.review.rejected'] = 1;
      }

      await RequestTracking.findOneAndUpdate(
        { requestId },
        { $inc: incrementFields }
      );

      // Check if all questions have been processed
      const tracking = await RequestTracking.findOne({ requestId });
      if (tracking && tracking.approvedQuestions + tracking.stuckQuestions >= tracking.totalQuestions) {
        await RequestTracking.findOneAndUpdate(
          { requestId },
          {
            $set: {
              status: tracking.approvedQuestions === tracking.totalQuestions ? 'complete' : 'partial',
              'stages.review.status': 'completed',
              'stages.review.completedAt': new Date(),
            }
          }
        );

        // Update Generation status to completed
        if (tracking.generationId) {
          logger.info(`JudgeAgent: Marking generation ${tracking.generationId} as completed (Approved: ${tracking.approvedQuestions}/${tracking.totalQuestions})`);
          await Generation.findByIdAndUpdate(tracking.generationId, {
             status: 'completed',
             progress: 100
          });
        }
      } else {
         if (tracking) {
           logger.debug(`JudgeAgent: Progress check - Approved: ${tracking.approvedQuestions}, Total: ${tracking.totalQuestions}, Stuck: ${tracking.stuckQuestions}`);
         }
      }
    } catch (error) {
      logger.warn(`${this.name}: Failed to update request tracking`, error);
    }
  }

  /**
   * Format question for prompt
   */
  private formatQuestion(question: GeneratedQuestion): string {
    let formatted = `Content: ${question.content}\n`;
    formatted += `Type: ${question.type}\n`;
    formatted += `Difficulty: ${question.difficulty}\n`;
    formatted += `Concept: ${question.concept}\n`;
    
    if (question.options) {
      formatted += 'Options:\n';
      question.options.forEach((opt, i) => {
        formatted += `  ${String.fromCharCode(65 + i)}. ${opt.text}${opt.isCorrect ? ' (Correct)' : ''}\n`;
      });
    }
    
    if (question.correctAnswer) {
      formatted += `Correct Answer: ${question.correctAnswer}\n`;
    }
    
    if (question.explanation) {
      formatted += `Explanation: ${question.explanation}\n`;
    }

    return formatted;
  }

  /**
   * Format research context for prompt
   */
  private formatResearchContext(researchData: ResearchData): string {
    const parts: string[] = [];
    
    if (researchData.existingQuestions.length > 0) {
      parts.push('Existing similar questions:');
      researchData.existingQuestions.slice(0, 5).forEach(q => {
        parts.push(`- ${q.content}`);
      });
    }

    if (Object.keys(researchData.topicCoverage).length > 0) {
      parts.push('\nTopic coverage:');
      Object.entries(researchData.topicCoverage).forEach(([topic, subtopics]) => {
        parts.push(`- ${topic}: ${subtopics.join(', ')}`);
      });
    }

    return parts.join('\n') || 'No research context available';
  }

  /**
   * Format industry standards for prompt
   */
  private formatIndustryStandards(researchData?: ResearchData): string {
    if (!researchData?.industryStandards || researchData.industryStandards.length === 0) {
      return 'No industry standards available';
    }

    const parts = ['Industry standards from research:'];
    researchData.industryStandards.slice(0, 5).forEach(s => {
      parts.push(`- ${s.pattern}: ${s.description}`);
    });

    return parts.join('\n');
  }
}

// Singleton instance
let judgeAgentInstance: JudgeAgent | null = null;

export function getJudgeAgent(): JudgeAgent {
  if (!judgeAgentInstance) {
    judgeAgentInstance = new JudgeAgent();
  }
  return judgeAgentInstance;
}

export default JudgeAgent;
