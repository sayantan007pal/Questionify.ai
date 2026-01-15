/**
 * Google Gemini Provider
 * Implements IAIProvider for Google's Gemini models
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

export class GeminiProvider implements IAIProvider {
  private apiKey: string;
  private defaultModel: string;
  private baseUrl = 'https://generativelanguage.googleapis.com/v1beta';

  constructor() {
    this.apiKey = env.GEMINI_API_KEY || '';
    this.defaultModel = env.GEMINI_MODEL;
  }

  async complete(
    messages: IAIMessage[],
    options?: IAICompletionOptions
  ): Promise<IAICompletionResponse> {
    const model = options?.model || this.defaultModel;

    // Convert messages to Gemini format
    const systemInstruction = messages.find((m) => m.role === 'system')?.content;
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const response = await fetch(
      `${this.baseUrl}/models/${model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents,
          systemInstruction: systemInstruction
            ? { parts: [{ text: systemInstruction }] }
            : undefined,
          generationConfig: {
            temperature: options?.temperature ?? 0.7,
            maxOutputTokens: options?.maxTokens ?? 4096,
            topP: options?.topP ?? 1,
            stopSequences: options?.stopSequences,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      logger.error('Gemini API error', { status: response.status, error });
      throw new Error(`Gemini API error: ${response.status} - ${error}`);
    }

    const data = await response.json();

    if (!data.candidates || data.candidates.length === 0) {
      throw new Error('No response from Gemini');
    }

    const candidate = data.candidates[0];
    const content = candidate.content.parts
      .map((p: { text?: string }) => p.text || '')
      .join('');

    return {
      content,
      model,
      usage: {
        promptTokens: data.usageMetadata?.promptTokenCount || 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: data.usageMetadata?.totalTokenCount || 0,
      },
      finishReason: this.mapFinishReason(candidate.finishReason),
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
      throw new Error('Failed to parse JSON response from Gemini');
    }
  }

  async embed(text: string, model?: string): Promise<IAIEmbeddingResponse> {
    const embeddingModel = model || 'text-embedding-004';

    const response = await fetch(
      `${this.baseUrl}/models/${embeddingModel}:embedContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: `models/${embeddingModel}`,
          content: {
            parts: [{ text }],
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Gemini Embedding API error: ${response.status} - ${error}`);
    }

    const data = await response.json();

    return {
      embedding: data.embedding.values,
      model: embeddingModel,
      usage: {
        totalTokens: 0, // Gemini doesn't return token count for embeddings
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    if (!this.apiKey) {
      return false;
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/models?key=${this.apiKey}`
      );
      return response.ok;
    } catch {
      return false;
    }
  }

  getProviderName(): string {
    return 'gemini';
  }

  private mapFinishReason(
    reason: string
  ): 'stop' | 'length' | 'content_filter' | 'error' {
    switch (reason) {
      case 'STOP':
        return 'stop';
      case 'MAX_TOKENS':
        return 'length';
      case 'SAFETY':
      case 'RECITATION':
        return 'content_filter';
      default:
        return 'stop';
    }
  }
}
