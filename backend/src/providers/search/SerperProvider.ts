import axios, { AxiosInstance } from 'axios';
import { BaseSearchProvider } from './SearchProvider';
import { ISearchResponse, ISearchResult } from '../../types';
import config from '../../config';
import logger from '../../config/logger';

/**
 * Serper API Provider (Google Search)
 */
export class SerperProvider extends BaseSearchProvider {
  readonly name = 'serper';
  private client: AxiosInstance | null = null;

  constructor() {
    super();
    
    if (config.search.serper.apiKey) {
      this.client = axios.create({
        baseURL: config.search.serper.apiUrl,
        headers: {
          'X-API-KEY': config.search.serper.apiKey,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      });
    }
  }

  isAvailable(): boolean {
    return !!this.client && !!config.search.serper.apiKey;
  }

  async search(query: string, limit?: number): Promise<ISearchResponse> {
    if (!this.client) {
      throw new Error('Serper provider is not configured');
    }

    const numResults = limit || this.getDefaultLimit();

    try {
      logger.debug(`Serper: Searching for "${query}"`);

      const response = await this.client.post('', {
        q: query,
        num: numResults,
      });

      const data = response.data;
      const results: ISearchResult[] = [];

      // Process organic results
      if (data.organic && Array.isArray(data.organic)) {
        for (let i = 0; i < data.organic.length && results.length < numResults; i++) {
          const item = data.organic[i];
          results.push({
            title: item.title || '',
            link: item.link || '',
            snippet: item.snippet || '',
            position: i + 1,
          });
        }
      }

      return {
        query,
        results,
        totalResults: data.searchInformation?.totalResults,
      };
    } catch (error) {
      logger.error('Serper search error:', error);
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

export default SerperProvider;
