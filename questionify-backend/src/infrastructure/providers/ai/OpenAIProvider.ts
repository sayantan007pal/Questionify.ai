/**
 * OpenAI / ChatGPT Provider
 * Implements IAIProvider for OpenAI's GPT models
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

export class OpenAIProvider implements IAIProvider {
  private apiKey: string;
  private baseUrl: string;
  private defaultModel: string;

  constructor() {
    this.apiKey = env.OPENAI_API_KEY || '';
    this.baseUrl = env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
    this.defaultModel = env.OPENAI_MODEL;
  }

  async complete(
    messages: IAIMessage[],
    options?: IAICompletionOptions
  ): Promise<IAICompletionResponse> {
    const model = options?.model || this.defaultModel;

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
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
      logger.error('OpenAI API error', { status: response.status, error });
      throw new Error(`OpenAI API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const choice = data.choices[0];

    return {
      content: choice.message.content || '',
      model: data.model,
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
      temperature: options?.temperature ?? 0.3, // Lower temperature for JSON
    });

    try {
      // Try to extract JSON from the response
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as T;
      }
      return JSON.parse(response.content) as T;
    } catch (error) {
      logger.error('Failed to parse JSON response', { content: response.content });
      throw new Error('Failed to parse JSON response from OpenAI');
    }
  }

  async embed(text: string, model?: string): Promise<IAIEmbeddingResponse> {
    const embeddingModel = model || 'text-embedding-3-small';

    const response = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: embeddingModel,
        input: text,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`OpenAI Embedding API error: ${response.status} - ${error}`);
    }

    const data = await response.json();

    return {
      embedding: data.data[0].embedding,
      model: data.model,
      usage: {
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    if (!this.apiKey) {
      return false;
    }

    try {
      const response = await fetch(`${this.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  getProviderName(): string {
    return 'openai';
  }

  private mapFinishReason(
    reason: string
  ): 'stop' | 'length' | 'content_filter' | 'error' {
    switch (reason) {
      case 'stop':
        return 'stop';
      case 'length':
        return 'length';
      case 'content_filter':
        return 'content_filter';
      default:
        return 'stop';
    }
  }
}
