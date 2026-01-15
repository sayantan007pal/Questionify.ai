import OpenAI from 'openai';
import { BaseLLMProvider } from './LLMProvider';
import { ILLMOptions, ILLMResponse } from '../../types';
import config from '../../config';
import logger from '../../config/logger';

/**
 * OpenAI GPT Provider
 */
export class OpenAIProvider extends BaseLLMProvider {
  readonly name = 'openai';
  protected model: string;
  private client: OpenAI | null = null;

  constructor() {
    super();
    this.model = config.llm.openai.model;
    
    if (config.llm.openai.apiKey) {
      this.client = new OpenAI({
        apiKey: config.llm.openai.apiKey,
      });
    }
  }

  isAvailable(): boolean {
    return !!this.client && !!config.llm.openai.apiKey;
  }

  async generateCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): Promise<ILLMResponse> {
    if (!this.client) {
      throw new Error('OpenAI provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      logger.debug(`OpenAI: Generating completion with model ${this.model}`);

      const response = await this.client.chat.completions.create({
        model: this.model,
        max_tokens: mergedOptions.maxTokens,
        temperature: mergedOptions.temperature,
        top_p: mergedOptions.topP,
        messages: [
          {
            role: 'system',
            content: systemPrompt || 'You are a helpful AI assistant.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        stop: mergedOptions.stopSequences.length > 0 
          ? mergedOptions.stopSequences 
          : undefined,
      });

      const choice = response.choices[0];
      const content = choice.message.content || '';

      return {
        content,
        usage: response.usage ? {
          promptTokens: response.usage.prompt_tokens,
          completionTokens: response.usage.completion_tokens,
          totalTokens: response.usage.total_tokens,
        } : undefined,
        model: response.model,
        finishReason: choice.finish_reason || undefined,
      };
    } catch (error) {
      logger.error('OpenAI completion error:', error);
      throw error;
    }
  }

  async *streamCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): AsyncGenerator<string, void, unknown> {
    if (!this.client) {
      throw new Error('OpenAI provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      logger.debug(`OpenAI: Streaming completion with model ${this.model}`);

      const stream = await this.client.chat.completions.create({
        model: this.model,
        max_tokens: mergedOptions.maxTokens,
        temperature: mergedOptions.temperature,
        top_p: mergedOptions.topP,
        messages: [
          {
            role: 'system',
            content: systemPrompt || 'You are a helpful AI assistant.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        stop: mergedOptions.stopSequences.length > 0 
          ? mergedOptions.stopSequences 
          : undefined,
        stream: true,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield content;
        }
      }
    } catch (error) {
      logger.error('OpenAI streaming error:', error);
      throw error;
    }
  }
}

export default OpenAIProvider;
