import { getSearchProvider } from '../../providers/search';
import { getLLMProvider } from '../../providers/llm';
import { ISearchResponse, ISearchResult } from '../../types';
import { RESEARCH_ANALYSIS_PROMPT, fillPromptTemplate, SYSTEM_PROMPT } from '../ai/prompts';
import logger from '../../config/logger';

/**
 * Research analysis result
 */
export interface ResearchAnalysis {
  commonPatterns: string[];
  existingQuestions: string[];
  coverageGaps: string[];
  uniqueAngles: string[];
  conceptsToAvoid: string[];
  recommendations: string[];
}

/**
 * Complete research result
 */
export interface ResearchResult {
  topic: string;
  searchResults: ISearchResult[];
  analysis: ResearchAnalysis;
  rawContent: string;
}

/**
 * Web Research Service
 * Handles searching for existing questions and analyzing results
 */
export class WebResearchService {
  private static instance: WebResearchService;

  private constructor() {}

  public static getInstance(): WebResearchService {
    if (!WebResearchService.instance) {
      WebResearchService.instance = new WebResearchService();
    }
    return WebResearchService.instance;
  }

  /**
   * Search for existing questions on a topic
   */
  async searchForQuestions(topic: string, limit: number = 10): Promise<ISearchResponse> {
    logger.info(`Searching for existing questions on: ${topic}`);
    
    const provider = getSearchProvider();
    const query = `${topic} quiz questions examples assessment`;
    
    return provider.search(query, limit);
  }

  /**
   * Search for educational content
   */
  async searchEducationalContent(topic: string, limit: number = 10): Promise<ISearchResponse> {
    logger.info(`Searching for educational content on: ${topic}`);
    
    const provider = getSearchProvider();
    const query = `${topic} test questions exam practice`;
    
    return provider.search(query, limit);
  }

  /**
   * Search for specific difficulty level questions
   */
  async searchByDifficulty(
    topic: string,
    difficulty: string,
    limit: number = 5
  ): Promise<ISearchResponse> {
    logger.info(`Searching for ${difficulty} questions on: ${topic}`);
    
    const provider = getSearchProvider();
    const query = `${topic} ${difficulty} level questions`;
    
    return provider.search(query, limit);
  }

  /**
   * Perform comprehensive research for a topic
   */
  async performComprehensiveResearch(
    topic: string,
    difficulty: string,
    _useCase: string
  ): Promise<ResearchResult> {
    logger.info(`Performing comprehensive research for: ${topic}`);

    // Run multiple searches in parallel
    const [questionsResult, educationalResult, difficultyResult] = await Promise.all([
      this.searchForQuestions(topic, 8),
      this.searchEducationalContent(topic, 8),
      this.searchByDifficulty(topic, difficulty, 5),
    ]);

    // Combine all search results
    const allResults = [
      ...questionsResult.results,
      ...educationalResult.results,
      ...difficultyResult.results,
    ];

    // Remove duplicates based on URL
    const uniqueResults = allResults.filter(
      (result, index, self) =>
        index === self.findIndex(r => r.link === result.link)
    );

    // Create raw content summary for AI analysis
    const rawContent = uniqueResults
      .map(r => `Title: ${r.title}\nSnippet: ${r.snippet}\nURL: ${r.link}`)
      .join('\n\n');

    // Analyze the research results with AI
    const analysis = await this.analyzeResearchResults(
      uniqueResults,
      topic,
      difficulty
    );

    return {
      topic,
      searchResults: uniqueResults,
      analysis,
      rawContent,
    };
  }

  /**
   * Analyze research results with AI
   */
  private async analyzeResearchResults(
    results: ISearchResult[],
    topic: string,
    difficulty: string
  ): Promise<ResearchAnalysis> {
    logger.info('Analyzing research results with AI');

    const searchResultsText = results
      .map((r, i) => `${i + 1}. ${r.title}\n   ${r.snippet}`)
      .join('\n\n');

    const prompt = fillPromptTemplate(RESEARCH_ANALYSIS_PROMPT, {
      searchResults: searchResultsText,
      topic,
      difficulty,
    });

    try {
      const provider = getLLMProvider();
      const response = await provider.generateCompletion(prompt, SYSTEM_PROMPT);

      // Parse JSON response
      let jsonStr = response.content;
      const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        jsonStr = jsonMatch[1];
      }

      return JSON.parse(jsonStr.trim()) as ResearchAnalysis;
    } catch (error) {
      logger.error('Failed to analyze research results:', error);
      
      // Return empty analysis on failure
      return {
        commonPatterns: [],
        existingQuestions: [],
        coverageGaps: [],
        uniqueAngles: [],
        conceptsToAvoid: [],
        recommendations: [],
      };
    }
  }

  /**
   * Get a summary of research for question synthesis
   */
  async getResearchSummary(research: ResearchResult): Promise<string> {
    const { analysis } = research;

    return `
Research Summary for: ${research.topic}

Common Question Patterns Found:
${analysis.commonPatterns.map(p => `- ${p}`).join('\n')}

Coverage Gaps (Opportunities for Unique Questions):
${analysis.coverageGaps.map(g => `- ${g}`).join('\n')}

Unique Angles to Consider:
${analysis.uniqueAngles.map(a => `- ${a}`).join('\n')}

Concepts to Avoid (Over-tested):
${analysis.conceptsToAvoid.map(c => `- ${c}`).join('\n')}

Recommendations:
${analysis.recommendations.map(r => `- ${r}`).join('\n')}
    `.trim();
  }
}

export const webResearchService = WebResearchService.getInstance();
export default webResearchService;
