import Anthropic from '@anthropic-ai/sdk';
import { BaseLLMProvider } from './LLMProvider';
import { ILLMOptions, ILLMResponse } from '../../types';
import config from '../../config';
import logger from '../../config/logger';

/**
 * Claude/Anthropic LLM Provider
 */
export class ClaudeProvider extends BaseLLMProvider {
  readonly name = 'claude';
  protected model: string;
  private client: Anthropic | null = null;

  constructor() {
    super();
    this.model = config.llm.claude.model;
    
    if (config.llm.claude.apiKey) {
      this.client = new Anthropic({
        apiKey: config.llm.claude.apiKey,
      });
    }
  }

  isAvailable(): boolean {
    return !!this.client && !!config.llm.claude.apiKey;
  }

  async generateCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): Promise<ILLMResponse> {
    if (!this.client) {
      throw new Error('Claude provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      logger.debug(`Claude: Generating completion with model ${this.model}`);

      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: mergedOptions.maxTokens,
        temperature: mergedOptions.temperature,
        // Note: Claude doesn't allow both temperature and top_p
        system: systemPrompt || 'You are a helpful AI assistant.',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        stop_sequences: mergedOptions.stopSequences.length > 0 
          ? mergedOptions.stopSequences 
          : undefined,
      });

      const textContent = response.content.find(block => block.type === 'text');
      const content = textContent && 'text' in textContent ? textContent.text : '';

      return {
        content,
        usage: {
          promptTokens: response.usage.input_tokens,
          completionTokens: response.usage.output_tokens,
          totalTokens: response.usage.input_tokens + response.usage.output_tokens,
        },
        model: response.model,
        finishReason: response.stop_reason || undefined,
      };
    } catch (error) {
      logger.error('Claude completion error:', error);
      throw error;
    }
  }

  async *streamCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): AsyncGenerator<string, void, unknown> {
    if (!this.client) {
      throw new Error('Claude provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      logger.debug(`Claude: Streaming completion with model ${this.model}`);

      const stream = this.client.messages.stream({
        model: this.model,
        max_tokens: mergedOptions.maxTokens,
        temperature: mergedOptions.temperature,
        // Note: Claude doesn't allow both temperature and top_p
        system: systemPrompt || 'You are a helpful AI assistant.',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        stop_sequences: mergedOptions.stopSequences.length > 0 
          ? mergedOptions.stopSequences 
          : undefined,
      });

      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          yield event.delta.text;
        }
      }
    } catch (error) {
      logger.error('Claude streaming error:', error);
      throw error;
    }
  }
}

export default ClaudeProvider;
