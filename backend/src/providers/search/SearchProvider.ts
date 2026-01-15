import { ISearchResponse } from '../../types';

/**
 * Abstract Search Provider Interface
 * Implements Strategy Pattern for easy provider switching
 */
export interface ISearchProvider {
  /**
   * Provider name identifier
   */
  readonly name: string;

  /**
   * Perform a web search
   * @param query - Search query string
   * @param limit - Maximum number of results
   */
  search(query: string, limit?: number): Promise<ISearchResponse>;

  /**
   * Check if the provider is available and configured
   */
  isAvailable(): boolean;
}

/**
 * Base abstract class with common functionality
 */
export abstract class BaseSearchProvider implements ISearchProvider {
  abstract readonly name: string;

  abstract search(query: string, limit?: number): Promise<ISearchResponse>;

  abstract isAvailable(): boolean;

  /**
   * Default search limit
   */
  protected getDefaultLimit(): number {
    return 10;
  }
}
