import { ISearchProvider } from './SearchProvider';
import { SerperProvider } from './SerperProvider';
import { BraveProvider } from './BraveProvider';
import config from '../../config';
import logger from '../../config/logger';

type SearchProviderType = 'serper' | 'brave';

/**
 * Factory for creating search providers
 */
class SearchProviderFactory {
  private static instance: SearchProviderFactory;
  private providers: Map<SearchProviderType, ISearchProvider> = new Map();
  private currentProvider: ISearchProvider | null = null;

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): SearchProviderFactory {
    if (!SearchProviderFactory.instance) {
      SearchProviderFactory.instance = new SearchProviderFactory();
    }
    return SearchProviderFactory.instance;
  }

  /**
   * Initialize all available providers
   */
  private initializeProviders(): void {
    // Initialize Serper
    const serper = new SerperProvider();
    if (serper.isAvailable()) {
      this.providers.set('serper', serper);
      logger.info('✅ Serper search provider initialized');
    }

    // Initialize Brave
    const brave = new BraveProvider();
    if (brave.isAvailable()) {
      this.providers.set('brave', brave);
      logger.info('✅ Brave search provider initialized');
    }

    // Set current provider from config
    this.setProvider(config.search.provider as SearchProviderType);
  }

  /**
   * Get the current active provider
   */
  public getProvider(): ISearchProvider {
    if (!this.currentProvider) {
      throw new Error('No search provider is configured or available');
    }
    return this.currentProvider;
  }

  /**
   * Set the active provider
   */
  public setProvider(providerType: SearchProviderType): void {
    const provider = this.providers.get(providerType);
    
    if (!provider) {
      const availableProviders = Array.from(this.providers.keys());
      
      if (availableProviders.length > 0) {
        // Fall back to first available provider
        const fallback = availableProviders[0];
        this.currentProvider = this.providers.get(fallback)!;
        logger.warn(
          `Search provider '${providerType}' not available. Falling back to '${fallback}'`
        );
      } else {
        throw new Error('No search providers are available. Check your API keys.');
      }
    } else {
      this.currentProvider = provider;
      logger.info(`Active search provider set to: ${providerType}`);
    }
  }

  /**
   * Get all available providers
   */
  public getAvailableProviders(): SearchProviderType[] {
    return Array.from(this.providers.keys());
  }
}

// Export singleton instance
export const searchProviderFactory = SearchProviderFactory.getInstance();

// Convenience function to get current provider
export function getSearchProvider(): ISearchProvider {
  return searchProviderFactory.getProvider();
}

export default searchProviderFactory;
