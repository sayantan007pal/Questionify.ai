import { BaseAgent, QueueMessage } from './IAgent';
import { getQueueProvider } from '../../providers/cloud';
import { getLLMProvider } from '../../providers/llm';
import config from '../../config';
import logger from '../../config/logger';
import { Generation } from '../../models';
import {
  JDAnalysisRequestMessageSchema,
  JDAnalysisRequestMessage,
  createJDAnalysisComplete,
  JDRequirements,
} from '../../types/messageTypes';
import {
  JDAnalysisResultSchema,
} from '../../types/codingQuestionTypes';
import {
  JD_ANALYSIS_PROMPT,
  fillCodingPromptTemplate,
  CODING_SYSTEM_PROMPT,
} from '../ai/codingPrompts';

/**
 * JD Analysis Agent (V3)
 *
 * Consumes JD_ANALYSIS_REQUEST messages.
 * Extracts structured coding interview requirements from raw JD text.
 * Publishes JD_ANALYSIS_COMPLETE to the coding research queue.
 */
export class JDAnalysisAgent extends BaseAgent {
  readonly name = 'JDAnalysisAgent';
  readonly version = '1.0.0';

  async processMessage(message: QueueMessage): Promise<void> {
    const startTime = Date.now();

    try {
      const validation = JDAnalysisRequestMessageSchema.safeParse(message.body);
      if (!validation.success) {
        logger.error(`${this.name}: Invalid message schema`, validation.error);
        this.recordProcessingFailure();
        return;
      }

      const request: JDAnalysisRequestMessage = validation.data;
      const { generationId, jdText, jdRequirements } = request.payload;

      logger.info(`${this.name}: Analyzing JD for generation ${generationId}`);
      logger.info(`[TRACE] JDAnalysis questionsCount: ${jdRequirements.questionsCount}`);

      // Update generation status
      await Generation.findByIdAndUpdate(generationId, {
        status: 'researching',
        progress: 5,
      });

      // Perform JD analysis using LLM
      const analysisResult = await this.analyzeJD(jdText, jdRequirements);

      // Merge LLM analysis with user-provided requirements
      const enrichedRequirements = this.mergeRequirements(jdRequirements, analysisResult);

      // Publish to coding research queue
      await this.publishAnalysisComplete(
        request.requestId,
        generationId,
        enrichedRequirements,
        analysisResult.dsaTopics,
        analysisResult.companyPatterns,
        analysisResult.recommendedDifficulty
      );

      const processingTime = Date.now() - startTime;
      this.recordProcessingSuccess(processingTime);
      logger.info(`${this.name}: JD analysis complete for ${generationId} in ${processingTime}ms`);

    } catch (error) {
      logger.error(`${this.name}: Failed to process message`, error);
      this.recordProcessingFailure();
      throw error;
    }
  }

  /**
   * Analyze JD text using LLM
   */
  private async analyzeJD(jdText: string, userReqs: JDRequirements) {
    const llm = getLLMProvider();

    const prompt = fillCodingPromptTemplate(JD_ANALYSIS_PROMPT, {
      jdText: jdText.substring(0, 8000),
    });

    const response = await llm.generateCompletion(prompt, CODING_SYSTEM_PROMPT, {
      maxTokens: 2000,
      temperature: 0.3,
    });

    try {
      let jsonStr = response.content.trim();
      const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (match) jsonStr = match[1];
      const start = jsonStr.indexOf('{');
      const end = jsonStr.lastIndexOf('}');
      if (start !== -1 && end !== -1) jsonStr = jsonStr.slice(start, end + 1);

      const parsed = JSON.parse(jsonStr);
      const result = JDAnalysisResultSchema.safeParse(parsed);

      if (result.success) {
        return result.data;
      }
    } catch (e) {
      logger.warn(`${this.name}: Failed to parse LLM response, using defaults`);
    }

    // Fallback: construct from user requirements
    return {
      extractedCompanies: userReqs.companies,
      extractedRole: userReqs.targetRole,
      experienceLevel: userReqs.experienceLevel,
      extractedSkills: userReqs.requiredSkills,
      dsaTopics: userReqs.problemDomains.length > 0
        ? userReqs.problemDomains
        : ['arrays', 'strings', 'dynamic programming'],
      problemDomains: userReqs.problemDomains,
      recommendedDifficulty: userReqs.difficultyLevel === 'auto' ? 'Medium' : userReqs.difficultyLevel,
      companyPatterns: [],
      reasoning: 'Fallback: using user-provided requirements',
    };
  }

  /**
   * Merge LLM analysis with user-provided requirements
   */
  private mergeRequirements(
    userReqs: JDRequirements,
    analysis: { dsaTopics: string[]; companyPatterns: string[]; extractedSkills: string[]; recommendedDifficulty: string }
  ): JDRequirements {
    return {
      ...userReqs,
      requiredSkills: [
        ...new Set([...userReqs.requiredSkills, ...analysis.extractedSkills]),
      ],
      problemDomains: userReqs.problemDomains.length > 0
        ? userReqs.problemDomains
        : analysis.dsaTopics,
      difficultyLevel: userReqs.difficultyLevel === 'auto'
        ? (analysis.recommendedDifficulty as JDRequirements['difficultyLevel'])
        : userReqs.difficultyLevel,
    };
  }

  /**
   * Publish JD_ANALYSIS_COMPLETE to coding research queue
   */
  private async publishAnalysisComplete(
    requestId: string,
    generationId: string,
    requirements: JDRequirements,
    extractedTopics: string[],
    companyPatterns: string[],
    recommendedDifficulty: string
  ): Promise<void> {
    const queueUrl = config.codingQueue.codingResearchQueueUrl;
    if (!queueUrl) {
      throw new Error('Coding research queue URL not configured');
    }

    const message = createJDAnalysisComplete(
      requestId,
      generationId,
      requirements,
      extractedTopics,
      companyPatterns,
      recommendedDifficulty
    );

    const queue = getQueueProvider();
    await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);

    await Generation.findByIdAndUpdate(generationId, {
      status: 'researching',
      progress: 15,
    });

    logger.info(`${this.name}: Published JD_ANALYSIS_COMPLETE for ${generationId}`);
  }
}

let jdAnalysisAgentInstance: JDAnalysisAgent | null = null;

export function getJDAnalysisAgent(): JDAnalysisAgent {
  if (!jdAnalysisAgentInstance) {
    jdAnalysisAgentInstance = new JDAnalysisAgent();
  }
  return jdAnalysisAgentInstance;
}

export default JDAnalysisAgent;
