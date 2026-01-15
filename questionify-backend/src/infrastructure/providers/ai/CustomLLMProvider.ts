/**
 * Custom LLM Provider
 * Implements IAIProvider for custom/self-hosted OpenAI-compatible endpoints
 * Works with: vLLM, Text Generation Inference, LocalAI, LM Studio, etc.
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

export class CustomLLMProvider implements IAIProvider {
  private baseUrl: string;
  private apiKey: string;
  private defaultModel: string;

  constructor() {
    this.baseUrl = env.CUSTOM_LLM_BASE_URL || '';
    this.apiKey = env.CUSTOM_LLM_API_KEY || '';
    this.defaultModel = env.CUSTOM_LLM_MODEL || 'default';
  }

  async complete(
    messages: IAIMessage[],
    options?: IAICompletionOptions
  ): Promise<IAICompletionResponse> {
    const model = options?.model || this.defaultModel;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    // Use OpenAI-compatible endpoint format
    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 4096,
        top_p: options?.topP ?? 1,
        stop: options?.stopSequences,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      logger.error('Custom LLM API error', { status: response.status, error });
      throw new Error(`Custom LLM API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const choice = data.choices?.[0];

    if (!choice) {
      throw new Error('No response from Custom LLM');
    }

    return {
      content: choice.message?.content || choice.text || '',
      model: data.model || model,
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
      finishReason: this.mapFinishReason(choice.finish_reason),
    };
  }

  async completeJSON<T>(
    messages: IAIMessage[],
    schema: object,
    options?: IAICompletionOptions
  ): Promise<T> {
    const systemMessage: IAIMessage = {
      role: 'system',
      content: `You must respond with valid JSON that matches this schema: ${JSON.stringify(schema)}. Only output the JSON, no markdown or explanation.`,
    };

    const response = await this.complete([systemMessage, ...messages], {
      ...options,
      temperature: options?.temperature ?? 0.2,
    });

    try {
      let content = response.content.trim();
      content = content.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '');
      
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as T;
      }
      return JSON.parse(content) as T;
    } catch (error) {
      logger.error('Failed to parse JSON response', { content: response.content });
      throw new Error('Failed to parse JSON response from Custom LLM');
    }
  }

  async embed(text: string, model?: string): Promise<IAIEmbeddingResponse> {
    const embeddingModel = model || this.defaultModel;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    const response = await fetch(`${this.baseUrl}/v1/embeddings`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: embeddingModel,
        input: text,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Custom LLM Embedding API error: ${response.status} - ${error}`);
    }

    const data = await response.json();

    return {
      embedding: data.data?.[0]?.embedding || [],
      model: data.model || embeddingModel,
      usage: {
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    if (!this.baseUrl) {
      return false;
    }

    try {
      const response = await fetch(`${this.baseUrl}/v1/models`, {
        headers: this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {},
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  getProviderName(): string {
    return 'custom';
  }

  private mapFinishReason(
    reason: string
  ): 'stop' | 'length' | 'content_filter' | 'error' {
    switch (reason) {
      case 'stop':
      case 'eos':
      case 'end':
        return 'stop';
      case 'length':
      case 'max_tokens':
        return 'length';
      default:
        return 'stop';
    }
  }
}
