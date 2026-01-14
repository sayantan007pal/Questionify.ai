/**
 * Ollama Provider
 * Implements IAIProvider for locally/cloud-hosted models via Ollama
 * Supports: Llama 3.2, Qwen 2.5, Mistral, CodeLlama, and other models
 */

import type {
  IAIProvider,
  IAIMessage,
  IAICompletionOptions,
  IAICompletionResponse,
  IAIEmbeddingResponse,
} from '../../../core/interfaces';
import { env } from '../../../config';
import { logger } from '../../../shared/utils/logger';

export class OllamaProvider implements IAIProvider {
  private baseUrl: string;
  private defaultModel: string;

  constructor() {
    this.baseUrl = env.OLLAMA_BASE_URL;
    this.defaultModel = env.OLLAMA_MODEL;
  }

  async complete(
    messages: IAIMessage[],
    options?: IAICompletionOptions
  ): Promise<IAICompletionResponse> {
    const model = options?.model || this.defaultModel;

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        stream: false,
        options: {
          temperature: options?.temperature ?? 0.7,
          num_predict: options?.maxTokens ?? 4096,
          top_p: options?.topP ?? 1,
          stop: options?.stopSequences,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      logger.error('Ollama API error', { status: response.status, error });
      throw new Error(`Ollama API error: ${response.status} - ${error}`);
    }

    const data = await response.json();

    return {
      content: data.message?.content || '',
      model: data.model || model,
      usage: {
        promptTokens: data.prompt_eval_count || 0,
        completionTokens: data.eval_count || 0,
        totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
      },
      finishReason: data.done ? 'stop' : 'length',
    };
  }

  async completeJSON<T>(
    messages: IAIMessage[],
    schema: object,
    options?: IAICompletionOptions
  ): Promise<T> {
    const model = options?.model || this.defaultModel;

    // Use Ollama's native structured output with format parameter
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        stream: false,
        format: schema, // Ollama supports JSON schema in format parameter
        options: {
          temperature: options?.temperature ?? 0.1, // Very low for structured output
          num_predict: options?.maxTokens ?? 4096,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      logger.error('Ollama JSON API error', { status: response.status, error });
      throw new Error(`Ollama API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const content = data.message?.content || '';

    try {
      // Clean up common issues with local model JSON output
      let cleanContent = content.trim();
      
      // Remove markdown code blocks if present
      cleanContent = cleanContent.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '');
      
      const jsonMatch = cleanContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as T;
      }
      return JSON.parse(cleanContent) as T;
    } catch (error) {
      logger.error('Failed to parse JSON response from Ollama', {
        content,
        error: (error as Error).message,
      });
      throw new Error('Failed to parse JSON response from Ollama');
    }
  }

  async embed(text: string, model?: string): Promise<IAIEmbeddingResponse> {
    const embeddingModel = model || 'nomic-embed-text';

    // Use /api/embed endpoint (not /api/embeddings which is deprecated)
    const response = await fetch(`${this.baseUrl}/api/embed`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: embeddingModel,
        input: text,  // Use 'input' instead of 'prompt'
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Ollama Embedding API error: ${response.status} - ${error}`);
    }

    const data = await response.json();

    return {
      // Response contains 'embeddings' array, get first one
      embedding: data.embeddings?.[0] || [],
      model: data.model || embeddingModel,
      usage: {
        totalTokens: data.prompt_eval_count || 0,
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }

  getProviderName(): string {
    return 'ollama';
  }

  /**
   * List available models in Ollama
   */
  async listModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) {
        return [];
      }
      const data = await response.json();
      return data.models?.map((m: { name: string }) => m.name) || [];
    } catch {
      return [];
    }
  }

  /**
   * Pull a model if not available locally
   */
  async pullModel(modelName: string): Promise<void> {
    logger.info(`Pulling model: ${modelName}`);
    
    const response = await fetch(`${this.baseUrl}/api/pull`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: modelName }),
    });

    if (!response.ok) {
      throw new Error(`Failed to pull model: ${modelName}`);
    }

    // Stream the response to wait for completion
    const reader = response.body?.getReader();
    if (reader) {
      while (true) {
        const { done } = await reader.read();
        if (done) break;
      }
    }

    logger.info(`Model pulled successfully: ${modelName}`);
  }
}

/**
 * Common Ollama models for reference:
 * 
 * Chat Models:
 * - llama3.2 (Meta's Llama 3.2)
 * - llama3.2:1b (Lightweight 1B version)
 * - llama3.2:3b (3B version)
 * - qwen2.5 (Alibaba's Qwen 2.5)
 * - qwen2.5:7b
 * - qwen2.5:14b
 * - qwen2.5:32b
 * - qwen2.5-coder (Specialized for code)
 * - mistral (Mistral 7B)
 * - mixtral (Mixtral 8x7B)
 * - codellama (Meta's CodeLlama)
 * - deepseek-coder
 * - phi3 (Microsoft Phi-3)
 * 
 * Embedding Models:
 * - nomic-embed-text
 * - mxbai-embed-large
 * - all-minilm
 */
