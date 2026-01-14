/**
 * AI Provider Factory
 * Implements Factory Pattern for multi-LLM provider support
 * Follows Dependency Inversion Principle (DIP)
 * 
 * Supported Providers:
 * - OpenAI (GPT-4, GPT-3.5)
 * - Anthropic (Claude 3.5, Claude 3)
 * - Google Gemini (Gemini 1.5 Pro, Flash)
 * - Azure OpenAI (Enterprise deployments)
 * - Ollama (Local: Llama 3.2, Qwen 2.5, Mistral, etc.)
 * - Custom (Self-hosted OpenAI-compatible endpoints)
 */

import type { IAIProvider } from '../../../core/interfaces';
import { env } from '../../../config';
import { logger } from '../../../shared/utils/logger';
import { OpenAIProvider } from '../ai/OpenAIProvider';
import { AnthropicProvider } from '../ai/AnthropicProvider';
import { GeminiProvider } from '../ai/GeminiProvider';
import { OllamaProvider } from '../ai/OllamaProvider';
import { AzureOpenAIProvider } from '../ai/AzureOpenAIProvider';
import { CustomLLMProvider } from '../ai/CustomLLMProvider';

export type AIProviderType = 'openai' | 'anthropic' | 'gemini' | 'azure-openai' | 'ollama' | 'custom';

/**
 * Factory for creating AI providers
 * Switch providers by changing AI_PROVIDER environment variable
 */
export class AIProviderFactory {
  private static instances: Map<AIProviderType, IAIProvider> = new Map();

  /**
   * Get the default AI provider instance (singleton per type)
   */
  static getProvider(providerType?: AIProviderType): IAIProvider {
    const type = providerType || (env.AI_PROVIDER as AIProviderType);
    
    if (!this.instances.has(type)) {
      this.instances.set(type, this.createProvider(type));
    }
    
    return this.instances.get(type)!;
  }

  /**
   * Get the evaluation-specific provider
   * Allows using a different model for evaluation vs chat
   */
  static getEvaluationProvider(): IAIProvider {
    const evaluationProviderType = env.EVALUATION_PROVIDER as AIProviderType | undefined;
    return this.getProvider(evaluationProviderType || (env.AI_PROVIDER as AIProviderType));
  }

  /**
   * Create a new AI provider based on the provider type
   */
  static createProvider(providerType: AIProviderType): IAIProvider {
    logger.info(`Initializing AI provider: ${providerType}`);

    switch (providerType) {
      case 'openai':
        return new OpenAIProvider();
      
      case 'anthropic':
        return new AnthropicProvider();
      
      case 'gemini':
        return new GeminiProvider();
      
      case 'azure-openai':
        return new AzureOpenAIProvider();
      
      case 'ollama':
        return new OllamaProvider();
      
      case 'custom':
        return new CustomLLMProvider();
      
      default:
        throw new Error(`Unsupported AI provider: ${providerType}`);
    }
  }

  /**
   * Check availability of all configured providers
   */
  static async checkAvailability(): Promise<Record<AIProviderType, boolean>> {
    const providers: AIProviderType[] = ['openai', 'anthropic', 'gemini', 'azure-openai', 'ollama', 'custom'];
    const results: Record<string, boolean> = {};

    for (const providerType of providers) {
      try {
        const provider = this.createProvider(providerType);
        results[providerType] = await provider.isAvailable();
      } catch {
        results[providerType] = false;
      }
    }

    return results as Record<AIProviderType, boolean>;
  }

  /**
   * Get the first available provider from a list of preferences
   */
  static async getFirstAvailable(preferences: AIProviderType[]): Promise<IAIProvider | null> {
    for (const providerType of preferences) {
      try {
        const provider = this.getProvider(providerType);
        if (await provider.isAvailable()) {
          return provider;
        }
      } catch {
        continue;
      }
    }
    return null;
  }

  /**
   * Reset all cached instances (useful for testing)
   */
  static resetInstances(): void {
    this.instances.clear();
  }

  /**
   * Get a map of provider names to their recommended models
   */
  static getRecommendedModels(): Record<AIProviderType, string[]> {
    return {
      openai: [
        'gpt-4-turbo-preview',
        'gpt-4o',
        'gpt-4o-mini',
        'gpt-4',
        'gpt-3.5-turbo',
      ],
      anthropic: [
        'claude-3-5-sonnet-20241022',
        'claude-3-opus-20240229',
        'claude-3-sonnet-20240229',
        'claude-3-haiku-20240307',
      ],
      gemini: [
        'gemini-1.5-pro',
        'gemini-1.5-flash',
        'gemini-1.0-pro',
      ],
      'azure-openai': [
        // Azure uses deployment names, not model names
        'gpt-4-deployment',
        'gpt-35-turbo-deployment',
      ],
      ollama: [
        'llama3.2',
        'llama3.2:1b',
        'llama3.2:3b',
        'qwen2.5',
        'qwen2.5:7b',
        'qwen2.5:14b',
        'qwen2.5-coder',
        'mistral',
        'mixtral',
        'codellama',
        'deepseek-coder',
        'phi3',
      ],
      custom: [
        // Custom models depend on the endpoint
      ],
    };
  }
}
