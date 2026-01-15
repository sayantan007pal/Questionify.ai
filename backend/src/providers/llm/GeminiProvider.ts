import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { BaseLLMProvider } from './LLMProvider';
import { ILLMOptions, ILLMResponse } from '../../types';
import config from '../../config';
import logger from '../../config/logger';

/**
 * Google Gemini Provider
 */
export class GeminiProvider extends BaseLLMProvider {
  readonly name = 'gemini';
  protected model: string;
  private client: GoogleGenerativeAI | null = null;
  private generativeModel: GenerativeModel | null = null;

  constructor() {
    super();
    this.model = config.llm.gemini.model;
    
    if (config.llm.gemini.apiKey) {
      this.client = new GoogleGenerativeAI(config.llm.gemini.apiKey);
      this.generativeModel = this.client.getGenerativeModel({ model: this.model });
    }
  }

  isAvailable(): boolean {
    return !!this.client && !!this.generativeModel && !!config.llm.gemini.apiKey;
  }

  async generateCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): Promise<ILLMResponse> {
    if (!this.generativeModel) {
      throw new Error('Gemini provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      logger.debug(`Gemini: Generating completion with model ${this.model}`);

      // Combine system prompt and user prompt
      const fullPrompt = systemPrompt 
        ? `${systemPrompt}\n\n${prompt}` 
        : prompt;

      const result = await this.generativeModel.generateContent({
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: mergedOptions.temperature,
          maxOutputTokens: mergedOptions.maxTokens,
          topP: mergedOptions.topP,
          stopSequences: mergedOptions.stopSequences.length > 0 
            ? mergedOptions.stopSequences 
            : undefined,
        },
      });

      const response = result.response;
      const content = response.text();
      const usageMetadata = response.usageMetadata;

      return {
        content,
        usage: usageMetadata ? {
          promptTokens: usageMetadata.promptTokenCount || 0,
          completionTokens: usageMetadata.candidatesTokenCount || 0,
          totalTokens: usageMetadata.totalTokenCount || 0,
        } : undefined,
        model: this.model,
        finishReason: response.candidates?.[0]?.finishReason || undefined,
      };
    } catch (error) {
      logger.error('Gemini completion error:', error);
      throw error;
    }
  }

  async *streamCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): AsyncGenerator<string, void, unknown> {
    if (!this.generativeModel) {
      throw new Error('Gemini provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      logger.debug(`Gemini: Streaming completion with model ${this.model}`);

      // Combine system prompt and user prompt
      const fullPrompt = systemPrompt 
        ? `${systemPrompt}\n\n${prompt}` 
        : prompt;

      const result = await this.generativeModel.generateContentStream({
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: mergedOptions.temperature,
          maxOutputTokens: mergedOptions.maxTokens,
          topP: mergedOptions.topP,
          stopSequences: mergedOptions.stopSequences.length > 0 
            ? mergedOptions.stopSequences 
            : undefined,
        },
      });

      for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) {
          yield text;
        }
      }
    } catch (error) {
      logger.error('Gemini streaming error:', error);
      throw error;
    }
  }
}

export default GeminiProvider;
