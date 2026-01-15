import axios, { AxiosInstance } from 'axios';
import { BaseSearchProvider } from './SearchProvider';
import { ISearchResponse, ISearchResult } from '../../types';
import config from '../../config';
import logger from '../../config/logger';

/**
 * Brave Search API Provider
 */
export class BraveProvider extends BaseSearchProvider {
  readonly name = 'brave';
  private client: AxiosInstance | null = null;

  constructor() {
    super();
    
    if (config.search.brave.apiKey) {
      this.client = axios.create({
        baseURL: config.search.brave.apiUrl,
        headers: {
          'X-Subscription-Token': config.search.brave.apiKey,
          'Accept': 'application/json',
        },
        timeout: 30000,
      });
    }
  }

  isAvailable(): boolean {
    return !!this.client && !!config.search.brave.apiKey;
  }

  async search(query: string, limit?: number): Promise<ISearchResponse> {
    if (!this.client) {
      throw new Error('Brave provider is not configured');
    }

    const numResults = limit || this.getDefaultLimit();

    try {
      logger.debug(`Brave: Searching for "${query}"`);

      const response = await this.client.get('', {
        params: {
          q: query,
          count: numResults,
          text_decorations: false,
        },
      });

      const data = response.data;
      const results: ISearchResult[] = [];

      // Process web results
      if (data.web?.results && Array.isArray(data.web.results)) {
        for (let i = 0; i < data.web.results.length && results.length < numResults; i++) {
          const item = data.web.results[i];
          results.push({
            title: item.title || '',
            link: item.url || '',
            snippet: item.description || '',
            position: i + 1,
          });
        }
      }

      return {
        query,
        results,
        totalResults: data.web?.total_count,
      };
    } catch (error) {
      logger.error('Brave search error:', error);
      throw error;
    }
  }

  /**
   * Search specifically for questions
   */
  async searchQuestions(topic: string, limit?: number): Promise<ISearchResponse> {
    const query = `${topic} questions examples`;
    return this.search(query, limit);
  }

  /**
   * Search for educational content
   */
  async searchEducational(topic: string, limit?: number): Promise<ISearchResponse> {
    const query = `${topic} test questions assessment`;
    return this.search(query, limit);
  }
}

export default BraveProvider;
