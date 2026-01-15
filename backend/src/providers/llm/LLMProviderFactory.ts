import { ILLMProvider } from './LLMProvider';
import { ClaudeProvider } from './ClaudeProvider';
import { OpenAIProvider } from './OpenAIProvider';
import { GeminiProvider } from './GeminiProvider';
import { OllamaProvider } from './OllamaProvider';
import config from '../../config';
import logger from '../../config/logger';

type LLMProviderType = 'claude' | 'openai' | 'gemini' | 'ollama';

/**
 * Factory for creating LLM providers
 * Implements Factory Pattern for provider instantiation
 */
class LLMProviderFactory {
  private static instance: LLMProviderFactory;
  private providers: Map<LLMProviderType, ILLMProvider> = new Map();
  private currentProvider: ILLMProvider | null = null;

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): LLMProviderFactory {
    if (!LLMProviderFactory.instance) {
      LLMProviderFactory.instance = new LLMProviderFactory();
    }
    return LLMProviderFactory.instance;
  }

  /**
   * Initialize all available providers
   */
  private initializeProviders(): void {
    // Initialize Claude
    const claude = new ClaudeProvider();
    if (claude.isAvailable()) {
      this.providers.set('claude', claude);
      logger.info('✅ Claude provider initialized');
    }

    // Initialize OpenAI
    const openai = new OpenAIProvider();
    if (openai.isAvailable()) {
      this.providers.set('openai', openai);
      logger.info('✅ OpenAI provider initialized');
    }

    // Initialize Gemini
    const gemini = new GeminiProvider();
    if (gemini.isAvailable()) {
      this.providers.set('gemini', gemini);
      logger.info('✅ Gemini provider initialized');
    }

    // Initialize Ollama
    const ollama = new OllamaProvider();
    if (ollama.isAvailable()) {
      this.providers.set('ollama', ollama);
      logger.info('✅ Ollama provider initialized');
    }

    // Set current provider from config
    this.setProvider(config.llm.provider as LLMProviderType);
  }

  /**
   * Get the current active provider
   */
  public getProvider(): ILLMProvider {
    if (!this.currentProvider) {
      throw new Error('No LLM provider is configured or available');
    }
    return this.currentProvider;
  }

  /**
   * Set the active provider
   */
  public setProvider(providerType: LLMProviderType): void {
    const provider = this.providers.get(providerType);
    
    if (!provider) {
      const availableProviders = Array.from(this.providers.keys());
      
      if (availableProviders.length > 0) {
        // Fall back to first available provider
        const fallback = availableProviders[0];
        this.currentProvider = this.providers.get(fallback)!;
        logger.warn(
          `Provider '${providerType}' not available. Falling back to '${fallback}'`
        );
      } else {
        throw new Error('No LLM providers are available. Check your API keys.');
      }
    } else {
      this.currentProvider = provider;
      logger.info(`Active LLM provider set to: ${providerType}`);
    }
  }

  /**
   * Get a specific provider by type
   */
  public getProviderByType(providerType: LLMProviderType): ILLMProvider | undefined {
    return this.providers.get(providerType);
  }

  /**
   * Get all available providers
   */
  public getAvailableProviders(): LLMProviderType[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Check if a specific provider is available
   */
  public isProviderAvailable(providerType: LLMProviderType): boolean {
    return this.providers.has(providerType);
  }
}

// Export singleton instance
export const llmProviderFactory = LLMProviderFactory.getInstance();

// Convenience function to get current provider
export function getLLMProvider(): ILLMProvider {
  return llmProviderFactory.getProvider();
}

export default llmProviderFactory;
