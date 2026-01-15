/**
 * AI Provider Interface
 * Implements Interface Segregation Principle (ISP)
 * Abstracts AI/LLM operations for cloud-agnostic design
 */

export interface IAICompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  stopSequences?: string[];
}

export interface IAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface IAICompletionResponse {
  content: string;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason: 'stop' | 'length' | 'content_filter' | 'error';
}

export interface IAIEmbeddingResponse {
  embedding: number[];
  model: string;
  usage: {
    totalTokens: number;
  };
}

export interface IAIProvider {
  /**
   * Generate a completion from the AI model
   * @param messages - Array of conversation messages
   * @param options - Completion options
   * @returns The AI response
   */
  complete(
    messages: IAIMessage[],
    options?: IAICompletionOptions
  ): Promise<IAICompletionResponse>;

  /**
   * Generate a completion with JSON output
   * @param messages - Array of conversation messages
   * @param schema - JSON schema for the expected output
   * @param options - Completion options
   * @returns The parsed JSON response
   */
  completeJSON<T>(
    messages: IAIMessage[],
    schema: object,
    options?: IAICompletionOptions
  ): Promise<T>;

  /**
   * Generate embeddings for text
   * @param text - The text to embed
   * @param model - Optional embedding model
   * @returns The embedding response
   */
  embed(text: string, model?: string): Promise<IAIEmbeddingResponse>;

  /**
   * Check if the provider is available and configured
   * @returns True if the provider is ready
   */
  isAvailable(): Promise<boolean>;

  /**
   * Get the provider name
   * @returns The provider identifier
   */
  getProviderName(): string;
}
