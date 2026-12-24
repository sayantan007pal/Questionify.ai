import { BaseAgent, QueueMessage } from './IAgent';
import { getQueueProvider } from '../../providers/cloud';
import { webResearchService } from '../research';
import { aiAgentService } from '../ai';
import config from '../../config';
import logger from '../../config/logger';
import { NonRetryableError } from '../../utils/AppError';
import { RequestTracking, Generation } from '../../models';
import {
  AUTO_TOPIC,
  ResearchRequestMessageSchema,
  ResearchRequestMessage,
  createResearchComplete,
  ResearchData,
  ClarificationData,
  UserRequirements,
} from '../../types/messageTypes';

/**
 * Research Agent
 * 
 * Consumes RESEARCH_REQUEST messages from the research queue,
 * performs comprehensive web research using Serper/Brave APIs,
 * and publishes RESEARCH_COMPLETE messages to the question generation queue.
 * 
 * Microservices-ready: Can be extracted to its own service by:
 * 1. Moving this file to a new repo
 * 2. Installing required dependencies
 * 3. Configuring queue URLs via environment variables
 */
export class ResearchAgent extends BaseAgent {
  readonly name = 'ResearchAgent';
  readonly version = '1.0.0';

  /**
   * Process a research request message
   */
  async processMessage(message: QueueMessage): Promise<void> {
    const startTime = Date.now();
    
    try {
      // Validate message schema
      const validation = ResearchRequestMessageSchema.safeParse(message.body);
      if (!validation.success) {
        logger.error(`${this.name}: Invalid message schema`, validation.error);
        throw new NonRetryableError('An internal error stopped this step. Please try again.');
      }

      const researchRequest: ResearchRequestMessage = validation.data;
      const { generationId, clarificationData, sourceContentPreview } = researchRequest.payload;

      logger.info(`${this.name}: Processing research request for generation ${generationId}`);

      // Update request tracking status
      await this.updateRequestStatus(researchRequest.requestId, generationId);

      const topics = await this.findTopics(generationId);
      // The user left the topic blank: use what their text is about, not the placeholder
      const asked = researchRequest.payload.userRequirements;
      const userRequirements = asked.topic === AUTO_TOPIC && topics.length
        ? { ...asked, topic: topics.slice(0, 3).join(', ') }
        : asked;

      // Perform comprehensive research
      const researchData = await this.performResearch(
        topics,
        userRequirements.topic,
        userRequirements.difficultyLevel,
        userRequirements.useCase,
        sourceContentPreview
      );

      // Publish research complete message
      await this.publishResearchComplete(
        researchRequest.requestId,
        generationId,
        clarificationData,
        userRequirements,
        researchData
      );

      // Update request tracking with research completion
      await this.markResearchComplete(researchRequest.requestId, researchData);

      const processingTime = Date.now() - startTime;
      this.recordProcessingSuccess(processingTime);
      logger.info(`${this.name}: Completed research for ${generationId} in ${processingTime}ms`);

    } catch (error) {
      logger.error(`${this.name}: Failed to process message`, error);
      this.recordProcessingFailure();
      throw error; // Rethrow to trigger retry/DLQ
    }
  }

  /**
   * Update request tracking to researching status
   */
  private async updateRequestStatus(requestId: string, generationId: string): Promise<void> {
    try {
      await RequestTracking.findOneAndUpdate(
        { requestId },
        { 
          $set: {
            status: 'researching',
            'stages.research.status': 'in_progress',
            'stages.research.startedAt': new Date(),
          }
        }
      );
    } catch (error) {
      logger.warn(`${this.name}: Failed to update request tracking`, error);
      // Non-critical, continue processing
    }
  }

  /**
   * Find the topics in the user's source text and save them on the generation
   */
  private async findTopics(generationId: string): Promise<string[]> {
    const generation = await Generation.findById(generationId).select('sourceContent extractedTopics').lean();
    if (!generation) throw new Error(`Generation ${generationId} no longer exists`);
    // Already found by an earlier delivery or run: the source text cannot change, so save the AI call
    if (generation.extractedTopics?.length) return generation.extractedTopics;

    const result = await aiAgentService.extractTopics(generation.sourceContent);
    const topics = Array.isArray(result?.topics) ? result.topics.map(t => t.name) : [];
    await Generation.updateOne({ _id: generationId }, { $set: { extractedTopics: topics } });
    return topics;
  }

  /**
   * Perform comprehensive web research
   */
  private async performResearch(
    topics: string[],
    mainTopic: string,
    difficulty: string,
    useCase: string,
    sourceContentPreview: string
  ): Promise<ResearchData> {
    logger.info(`${this.name}: Researching topics: ${topics.join(', ')}`);

    // Use existing WebResearchService for comprehensive research
    const researchResult = await webResearchService.performComprehensiveResearch(
      mainTopic,
      difficulty,
      useCase
    );

    // Search for industry standards
    const industryStandards = await this.searchIndustryStandards(mainTopic, difficulty);

    // Transform to ResearchData format
    const researchData: ResearchData = {
      existingQuestions: researchResult.analysis.existingQuestions.map(q => ({
        content: q,
        source: 'web_search',
        difficulty: difficulty,
      })),
      topicCoverage: this.buildTopicCoverage(topics, researchResult.analysis.commonPatterns),
      difficultyAnalysis: {
        recommendedDistribution: this.calculateDifficultyDistribution(difficulty),
        benchmarks: researchResult.analysis.recommendations,
      },
      industryStandards: industryStandards,
      sources: researchResult.searchResults.map(r => ({
        title: r.title,
        url: r.link,
        snippet: r.snippet,
      })),
      rawContent: researchResult.rawContent,
    };

    return researchData;
  }

  /**
   * Search for industry standards for question formatting
   */
  private async searchIndustryStandards(
    topic: string,
    difficulty: string
  ): Promise<ResearchData['industryStandards']> {
    try {
      const { getSearchProvider } = await import('../../providers/search');
      const searchProvider = getSearchProvider();
      
      const query = `best practices ${topic} ${difficulty} assessment questions standards`;
      const results = await searchProvider.search(query, 5);

      return results.results.map(r => ({
        pattern: r.title,
        description: r.snippet,
        examples: [], // Would need additional parsing
      }));
    } catch (error) {
      logger.warn(`${this.name}: Failed to search industry standards`, error);
      return [];
    }
  }

  /**
   * Build topic coverage map
   */
  private buildTopicCoverage(
    topics: string[],
    patterns: string[]
  ): Record<string, string[]> {
    const coverage: Record<string, string[]> = {};
    
    topics.forEach(topic => {
      // Find patterns related to this topic
      const relatedPatterns = patterns.filter(p => 
        p.toLowerCase().includes(topic.toLowerCase())
      );
      coverage[topic] = relatedPatterns.length > 0 ? relatedPatterns : ['General coverage'];
    });

    return coverage;
  }

  /**
   * Calculate recommended difficulty distribution
   */
  private calculateDifficultyDistribution(
    requestedDifficulty: string
  ): Record<string, number> {
    switch (requestedDifficulty) {
      case 'easy':
        return { easy: 70, medium: 25, hard: 5 };
      case 'medium':
        return { easy: 20, medium: 60, hard: 20 };
      case 'hard':
        return { easy: 5, medium: 25, hard: 70 };
      case 'auto':
      default:
        return { easy: 30, medium: 50, hard: 20 };
    }
  }

  /**
   * Publish research complete message to question generation queue
   */
  private async publishResearchComplete(
    requestId: string,
    generationId: string,
    clarificationData: ClarificationData,
    userRequirements: UserRequirements,
    researchData: ResearchData
  ): Promise<void> {
    const queueUrl = config.queue.questionGenQueueUrl;
    if (!queueUrl) {
      throw new Error('Question generation queue URL not configured');
    }

    const message = createResearchComplete(
      requestId,
      generationId,
      clarificationData,
      userRequirements,
      researchData
    );

    const queue = getQueueProvider();
    await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);
    
    // Update Generation status to 'generating'
    if (generationId) {
        await Generation.findByIdAndUpdate(generationId, {
          status: 'generating',
          progress: 30
        });
    }

    logger.info(`${this.name}: Published RESEARCH_COMPLETE to question generation queue`);
  }

  /**
   * Mark research stage as complete in request tracking
   */
  private async markResearchComplete(
    requestId: string,
    researchData: ResearchData
  ): Promise<void> {
    try {
      await RequestTracking.findOneAndUpdate(
        { requestId },
        {
          $set: {
            'stages.research.status': 'completed',
            'stages.research.completedAt': new Date(),
            'stages.research.sourcesFound': researchData.sources.length,
          }
        }
      );
    } catch (error) {
      logger.warn(`${this.name}: Failed to mark research complete`, error);
    }
  }
}

// Singleton instance
let researchAgentInstance: ResearchAgent | null = null;

export function getResearchAgent(): ResearchAgent {
  if (!researchAgentInstance) {
    researchAgentInstance = new ResearchAgent();
  }
  return researchAgentInstance;
}

export default ResearchAgent;
