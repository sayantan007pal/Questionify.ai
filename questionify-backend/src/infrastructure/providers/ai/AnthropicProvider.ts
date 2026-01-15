/**
 * Anthropic / Claude Provider
 * Implements IAIProvider for Anthropic's Claude models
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

export class AnthropicProvider implements IAIProvider {
  private apiKey: string;
  private defaultModel: string;
  private baseUrl = 'https://api.anthropic.com/v1';

  constructor() {
    this.apiKey = env.ANTHROPIC_API_KEY || '';
    this.defaultModel = env.ANTHROPIC_MODEL;
  }

  async complete(
    messages: IAIMessage[],
    options?: IAICompletionOptions
  ): Promise<IAICompletionResponse> {
    const model = options?.model || this.defaultModel;

    // Extract system message if present
    const systemMessage = messages.find((m) => m.role === 'system');
    const conversationMessages = messages.filter((m) => m.role !== 'system');

    const response = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: options?.maxTokens ?? 4096,
        temperature: options?.temperature ?? 0.7,
        top_p: options?.topP ?? 1,
        stop_sequences: options?.stopSequences,
        system: systemMessage?.content,
        messages: conversationMessages.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      logger.error('Anthropic API error', { status: response.status, error });
      throw new Error(`Anthropic API error: ${response.status} - ${error}`);
    }

    const data = await response.json();

    // Claude returns content as an array
    const content = data.content
      .filter((c: { type: string }) => c.type === 'text')
      .map((c: { text: string }) => c.text)
      .join('');

    return {
      content,
      model: data.model,
      usage: {
        promptTokens: data.usage?.input_tokens || 0,
        completionTokens: data.usage?.output_tokens || 0,
        totalTokens:
          (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      },
      finishReason: this.mapFinishReason(data.stop_reason),
    };
  }

  async completeJSON<T>(
    messages: IAIMessage[],
    schema: object,
    options?: IAICompletionOptions
  ): Promise<T> {
    const systemMessage: IAIMessage = {
      role: 'system',
      content: `You must respond with valid JSON that matches this schema: ${JSON.stringify(schema)}. Only output the JSON, no markdown code blocks or explanation.`,
    };

    const response = await this.complete([systemMessage, ...messages], {
      ...options,
      temperature: options?.temperature ?? 0.3,
    });

    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as T;
      }
      return JSON.parse(response.content) as T;
    } catch (error) {
      logger.error('Failed to parse JSON response', { content: response.content });
      throw new Error('Failed to parse JSON response from Anthropic');
    }
  }

  async embed(_text: string, _model?: string): Promise<IAIEmbeddingResponse> {
    // Anthropic doesn't have a native embedding API
    // You would typically use a separate embedding service
    throw new Error('Anthropic does not support embeddings. Use OpenAI or another provider for embeddings.');
  }

  async isAvailable(): Promise<boolean> {
    if (!this.apiKey) {
      return false;
    }

    try {
      // Simple validation - check if API key format looks valid
      return this.apiKey.startsWith('sk-ant-');
    } catch {
      return false;
    }
  }

  getProviderName(): string {
    return 'anthropic';
  }

  private mapFinishReason(
    reason: string
  ): 'stop' | 'length' | 'content_filter' | 'error' {
    switch (reason) {
      case 'end_turn':
      case 'stop_sequence':
        return 'stop';
      case 'max_tokens':
        return 'length';
      default:
        return 'stop';
    }
  }
}
