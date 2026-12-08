import axios, { AxiosInstance } from 'axios';
import { BaseLLMProvider } from './LLMProvider';
import { ILLMOptions, ILLMResponse } from '../../types';
import config from '../../config';
import logger from '../../config/logger';

/**
 * Ollama Provider for local LLMs (Llama, Qwen, etc.)
 */
export class OllamaProvider extends BaseLLMProvider {
  readonly name = 'ollama';
  protected model: string;
  private client: AxiosInstance | null = null;
  private baseUrl: string;

  constructor() {
    super();
    this.model = config.llm.ollama.model;
    this.baseUrl = config.llm.ollama.baseUrl || 'http://localhost:11434';
    
    if (this.baseUrl) {
      // Build headers - add Authorization for cloud-hosted models
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      
      if (config.llm.ollama.apiKey) {
        headers['Authorization'] = `Bearer ${config.llm.ollama.apiKey}`;
        logger.debug('Ollama: Using API key for cloud model authentication');
      }
      
      this.client = axios.create({
        baseURL: this.baseUrl,
        timeout: config.llm.ollama.timeoutMs || 300000, // Configurable timeout (default 5 min)
        headers,
      });
    }
  }

  isAvailable(): boolean {
    return !!this.client && !!this.baseUrl;
  }

  async generateCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): Promise<ILLMResponse> {
    if (!this.client) {
      throw new Error('Ollama provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      logger.debug(`Ollama: Generating completion with model ${this.model}`);

      const response = await this.client.post('/api/generate', {
        model: this.model,
        prompt: prompt,
        system: systemPrompt || 'You are a helpful AI assistant.',
        stream: false,
        think: false, // Disable reasoning mode for direct responses (prevents token exhaustion on chain-of-thought)
        options: {
          temperature: mergedOptions.temperature,
          num_predict: mergedOptions.maxTokens,
          top_p: mergedOptions.topP,
          stop: mergedOptions.stopSequences.length > 0 
            ? mergedOptions.stopSequences 
            : undefined,
        },
      });

      const data = response.data;
      
      // Handle reasoning models (like glm-4.7) that return content in 'thinking' field
      // instead of 'response' field
      let responseContent = data.response;
      
      if (!responseContent && data.thinking) {
        logger.info(`Ollama: Model ${this.model} returned content in 'thinking' field (reasoning model)`);    
        responseContent = data.thinking;
      }
      
      if (!responseContent) {
        logger.warn(`Ollama: Empty response from model ${this.model}`);
        logger.debug(`Ollama: Full API response: ${JSON.stringify(data).substring(0, 1000)}`);
        throw new Error(`Ollama returned empty response from model ${this.model}`);
      }

      logger.debug(`Ollama: Received ${responseContent.length} chars from ${this.model}`);

      return {
        content: responseContent,
        usage: {
          promptTokens: data.prompt_eval_count || 0,
          completionTokens: data.eval_count || 0,
          totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0),
        },
        model: data.model || this.model,
        finishReason: data.done ? 'stop' : undefined,
      };
    } catch (error) {
      logger.error('Ollama completion error:', error);
      throw error;
    }
  }

  async *streamCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): AsyncGenerator<string, void, unknown> {
    if (!this.client) {
      throw new Error('Ollama provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      logger.debug(`Ollama: Streaming completion with model ${this.model}`);

      const response = await this.client.post(
        '/api/generate',
        {
          model: this.model,
          prompt: prompt,
          system: systemPrompt || 'You are a helpful AI assistant.',
          stream: true,
          think: false, // Disable reasoning mode for direct responses
          options: {
            temperature: mergedOptions.temperature,
            num_predict: mergedOptions.maxTokens,
            top_p: mergedOptions.topP,
            stop: mergedOptions.stopSequences.length > 0 
              ? mergedOptions.stopSequences 
              : undefined,
          },
        },
        {
          responseType: 'stream',
        }
      );

      const stream = response.data;
      let buffer = '';

      for await (const chunk of stream) {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line);
              if (data.response) {
                yield data.response;
              }
            } catch (parseError) {
              // Skip malformed JSON lines
              logger.warn('Ollama: Failed to parse streaming response line');
            }
          }
        }
      }

      // Process remaining buffer
      if (buffer.trim()) {
        try {
          const data = JSON.parse(buffer);
          if (data.response) {
            yield data.response;
          }
        } catch (parseError) {
          // Skip malformed JSON
        }
      }
    } catch (error) {
      logger.error('Ollama streaming error:', error);
      throw error;
    }
  }

  /**
   * Check if Ollama server is running and model is available
   */
  async checkHealth(): Promise<boolean> {
    if (!this.client) {
      return false;
    }

    try {
      const response = await this.client.get('/api/tags');
      const models = response.data.models || [];
      return models.some((m: { name: string }) => m.name === this.model);
    } catch (error) {
      logger.warn('Ollama health check failed:', error);
      return false;
    }
  }
}

export default OllamaProvider;
