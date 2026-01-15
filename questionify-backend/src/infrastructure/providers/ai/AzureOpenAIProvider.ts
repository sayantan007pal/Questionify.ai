/**
 * Azure OpenAI Provider
 * Implements IAIProvider for Azure-hosted OpenAI models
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

export class AzureOpenAIProvider implements IAIProvider {
  private apiKey: string;
  private endpoint: string;
  private deployment: string;
  private apiVersion: string;

  constructor() {
    this.apiKey = env.AZURE_OPENAI_API_KEY || '';
    this.endpoint = env.AZURE_OPENAI_ENDPOINT || '';
    this.deployment = env.AZURE_OPENAI_DEPLOYMENT || '';
    this.apiVersion = env.AZURE_OPENAI_API_VERSION;
  }

  async complete(
    messages: IAIMessage[],
    options?: IAICompletionOptions
  ): Promise<IAICompletionResponse> {
    const deployment = options?.model || this.deployment;

    const url = `${this.endpoint}/openai/deployments/${deployment}/chat/completions?api-version=${this.apiVersion}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': this.apiKey,
      },
      body: JSON.stringify({
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 4096,
        top_p: options?.topP ?? 1,
        stop: options?.stopSequences,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      logger.error('Azure OpenAI API error', { status: response.status, error });
      throw new Error(`Azure OpenAI API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    const choice = data.choices[0];

    return {
      content: choice.message.content || '',
      model: data.model || deployment,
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
      throw new Error('Failed to parse JSON response from Azure OpenAI');
    }
  }

  async embed(text: string, model?: string): Promise<IAIEmbeddingResponse> {
    const deployment = model || 'text-embedding-ada-002';
    const url = `${this.endpoint}/openai/deployments/${deployment}/embeddings?api-version=${this.apiVersion}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': this.apiKey,
      },
      body: JSON.stringify({
        input: text,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Azure OpenAI Embedding API error: ${response.status} - ${error}`);
    }

    const data = await response.json();

    return {
      embedding: data.data[0].embedding,
      model: deployment,
      usage: {
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  async isAvailable(): Promise<boolean> {
    if (!this.apiKey || !this.endpoint || !this.deployment) {
      return false;
    }

    try {
      // Try a simple request to check availability
      const url = `${this.endpoint}/openai/deployments?api-version=${this.apiVersion}`;
      const response = await fetch(url, {
        headers: { 'api-key': this.apiKey },
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  getProviderName(): string {
    return 'azure-openai';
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
