import { ILLMOptions, ILLMResponse } from '../../types';

/**
 * Abstract LLM Provider Interface
 * Implements Strategy Pattern for easy provider switching
 */
export interface ILLMProvider {
  /**
   * Provider name identifier
   */
  readonly name: string;

  /**
   * Generate a completion from the LLM
   * @param prompt - The input prompt
   * @param systemPrompt - Optional system prompt for context
   * @param options - Generation options
   * @param onText - Gets the whole text so far each time it grows. It can start over when another model takes over.
   *   Providers may ignore it (only Gemini calls it), so always use the returned answer as the final one.
   */
  generateCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions,
    onText?: (textSoFar: string) => void
  ): Promise<ILLMResponse>;

  /**
   * Generate a streaming completion from the LLM
   * @param prompt - The input prompt
   * @param systemPrompt - Optional system prompt for context
   * @param options - Generation options
   */
  streamCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): AsyncGenerator<string, void, unknown>;

  /**
   * Check if the provider is available and configured
   */
  isAvailable(): boolean;

  /**
   * Get the current model being used
   */
  getModel(): string;
}

/**
 * Base abstract class with common functionality
 */
export abstract class BaseLLMProvider implements ILLMProvider {
  abstract readonly name: string;
  protected abstract model: string;

  abstract generateCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions,
    onText?: (textSoFar: string) => void
  ): Promise<ILLMResponse>;

  abstract streamCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): AsyncGenerator<string, void, unknown>;

  abstract isAvailable(): boolean;

  getModel(): string {
    return this.model;
  }

  /**
   * Default options for generation
   */
  protected getDefaultOptions(): Required<ILLMOptions> {
    return {
      temperature: 0.7,
      maxTokens: 4096,
      topP: 1,
      stopSequences: [],
    };
  }

  /**
   * Merge provided options with defaults
   */
  protected mergeOptions(options?: ILLMOptions): Required<ILLMOptions> {
    const defaults = this.getDefaultOptions();
    return {
      temperature: options?.temperature ?? defaults.temperature,
      maxTokens: options?.maxTokens ?? defaults.maxTokens,
      topP: options?.topP ?? defaults.topP,
      stopSequences: options?.stopSequences ?? defaults.stopSequences,
    };
  }
}
