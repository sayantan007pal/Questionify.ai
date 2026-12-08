import { BaseAgent, QueueMessage } from './IAgent';
import { getQueueProvider } from '../../providers/cloud';
import { getSearchProvider } from '../../providers/search';
import { getLLMProvider } from '../../providers/llm';
import config from '../../config';
import logger from '../../config/logger';
import { Generation } from '../../models';
import {
  JDAnalysisCompleteMessageSchema,
  JDAnalysisCompleteMessage,
  createCodingResearchComplete,
  JDRequirements,
} from '../../types/messageTypes';
import { CodingResearchData } from '../../types/codingQuestionTypes';
import {
  CODING_RESEARCH_ANALYSIS_PROMPT,
  fillCodingPromptTemplate,
  CODING_SYSTEM_PROMPT,
} from '../ai/codingPrompts';

/**
 * Coding Research Agent (V3)
 *
 * Consumes JD_ANALYSIS_COMPLETE messages.
 * Researches competitive programming patterns for the target JD.
 * Publishes CODING_RESEARCH_COMPLETE to the coding question gen queue.
 */
export class CodingResearchAgent extends BaseAgent {
  readonly name = 'CodingResearchAgent';
  readonly version = '1.0.0';

  async processMessage(message: QueueMessage): Promise<void> {
    const startTime = Date.now();

    try {
      const validation = JDAnalysisCompleteMessageSchema.safeParse(message.body);
      if (!validation.success) {
        logger.error(`${this.name}: Invalid message schema`, validation.error);
        this.recordProcessingFailure();
        return;
      }

      const msg: JDAnalysisCompleteMessage = validation.data;
      const { generationId, jdRequirements, extractedTopics, companyPatterns } = msg.payload;

      logger.info(`${this.name}: Researching coding patterns for ${generationId}`);
      logger.info(`[TRACE] CodingResearch questionsCount: ${jdRequirements.questionsCount}`);

      await Generation.findByIdAndUpdate(generationId, {
        status: 'researching',
        progress: 20,
      });

      // Perform research
      const researchData = await this.performCodingResearch(
        jdRequirements,
        extractedTopics,
        companyPatterns
      );

      // Publish research complete
      await this.publishResearchComplete(
        msg.requestId,
        generationId,
        jdRequirements,
        researchData
      );

      const processingTime = Date.now() - startTime;
      this.recordProcessingSuccess(processingTime);
      logger.info(`${this.name}: Research complete for ${generationId} in ${processingTime}ms`);

    } catch (error) {
      logger.error(`${this.name}: Failed to process message`, error);
      this.recordProcessingFailure();
      throw error;
    }
  }

  /**
   * Perform comprehensive coding research
   */
  private async performCodingResearch(
    requirements: JDRequirements,
    extractedTopics: string[],
    companyPatterns: string[]
  ): Promise<CodingResearchData> {
    const searchProvider = getSearchProvider();
    const allResults: Array<{ title: string; link: string; snippet: string }> = [];

    const topics = extractedTopics.length > 0 ? extractedTopics : requirements.problemDomains;
    const company = requirements.companies[0] || requirements.targetRole;
    const difficulty = requirements.difficultyLevel === 'auto' ? 'Medium' : requirements.difficultyLevel;

    // Build search queries
    const queries = [
      `${topics.slice(0, 2).join(' ')} coding interview questions ${company} 2024`,
      `${topics[0] || 'algorithm'} leetcode problems ${difficulty}`,
      `algorithmic patterns ${topics.slice(0, 2).join(' ')} competitive programming`,
    ];

    // Execute searches
    for (const query of queries) {
      try {
        const results = await searchProvider.search(query, 8);
        allResults.push(...results.results.map(r => ({
          title: r.title,
          link: r.link,
          snippet: r.snippet,
        })));
      } catch (error) {
        logger.warn(`${this.name}: Search query failed: ${query}`, error);
      }
    }

    // Deduplicate by URL
    const unique = allResults.filter(
      (r, i, self) => i === self.findIndex(x => x.link === r.link)
    );

    const rawContent = unique
      .map(r => `Title: ${r.title}\nSnippet: ${r.snippet}`)
      .join('\n\n');

    // Analyze with LLM
    const analysis = await this.analyzeResearchResults(unique, topics, requirements, difficulty);

    return {
      existingProblems: analysis.existingProblems || [],
      commonPatterns: analysis.commonPatterns || [],
      difficultyBenchmarks: analysis.difficultyBenchmarks || {
        Easy: 'O(n) solution, basic iteration',
        Medium: 'O(n log n), requires sorting/BFS/DP',
        Hard: 'Advanced DP/Graph algorithms, O(n²) or complex data structures',
      },
      coverageGaps: analysis.coverageGaps || [],
      testCaseFormats: analysis.testCaseFormats || [
        'Single integer on first line',
        'Space-separated integers',
        'Newline-separated values',
      ],
      sources: unique.map(r => ({
        title: r.title,
        url: r.link,
        snippet: r.snippet,
      })),
      rawContent: rawContent.substring(0, 10000),
    };
  }

  /**
   * Analyze research results with LLM
   */
  private async analyzeResearchResults(
    results: Array<{ title: string; link: string; snippet: string }>,
    topics: string[],
    requirements: JDRequirements,
    difficulty: string
  ): Promise<Partial<CodingResearchData>> {
    try {
      const llm = getLLMProvider();
      const searchResultsText = results
        .slice(0, 15)
        .map((r, i) => `${i + 1}. ${r.title}\n   ${r.snippet}`)
        .join('\n\n');

      const prompt = fillCodingPromptTemplate(CODING_RESEARCH_ANALYSIS_PROMPT, {
        searchResults: searchResultsText,
        targetTopics: topics.join(', '),
        companyRole: `${requirements.companies.join(', ')} - ${requirements.targetRole}`,
        difficulty,
      });

      const response = await llm.generateCompletion(prompt, CODING_SYSTEM_PROMPT, {
        maxTokens: 3000,
        temperature: 0.3,
      });

      let jsonStr = response.content.trim();
      const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (match) jsonStr = match[1];
      const start = jsonStr.indexOf('{');
      const end = jsonStr.lastIndexOf('}');
      if (start !== -1 && end !== -1) jsonStr = jsonStr.slice(start, end + 1);

      return JSON.parse(jsonStr);
    } catch (error) {
      logger.warn(`${this.name}: LLM analysis failed, using defaults`, error);
      return {};
    }
  }

  /**
   * Publish CODING_RESEARCH_COMPLETE
   */
  private async publishResearchComplete(
    requestId: string,
    generationId: string,
    jdRequirements: JDRequirements,
    researchData: CodingResearchData
  ): Promise<void> {
    const queueUrl = config.codingQueue.codingQuestionGenQueueUrl;
    if (!queueUrl) {
      throw new Error('Coding question generation queue URL not configured');
    }

    const message = createCodingResearchComplete(requestId, generationId, jdRequirements, researchData);
    const queue = getQueueProvider();
    await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);

    await Generation.findByIdAndUpdate(generationId, {
      status: 'generating',
      progress: 35,
    });

    logger.info(`${this.name}: Published CODING_RESEARCH_COMPLETE for ${generationId}`);
  }
}

let codingResearchAgentInstance: CodingResearchAgent | null = null;

export function getCodingResearchAgent(): CodingResearchAgent {
  if (!codingResearchAgentInstance) {
    codingResearchAgentInstance = new CodingResearchAgent();
  }
  return codingResearchAgentInstance;
}

export default CodingResearchAgent;
