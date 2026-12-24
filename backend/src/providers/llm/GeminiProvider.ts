import { FinishReason, GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { BaseLLMProvider } from './LLMProvider';
import { ILLMOptions, ILLMResponse } from '../../types';
import config from '../../config';
import logger from '../../config/logger';
import { AppError, NonRetryableError } from '../../utils/AppError';

const MAX_TRIES = 4;
const TIMEOUT_MS = 120_000;
// Gemini counts its thinking as part of the answer, so a smaller limit cuts the answer off. Google advises at least this.
const MIN_OUTPUT_TOKENS = 32_768;
// The per-minute limit asks for up to 60 s; the daily limit asks for hours
const LONGEST_WAIT_MS = 65_000;

/** The free limit of one model is used up until `until` (milliseconds since 1970). */
class LimitError extends NonRetryableError {
  constructor(message: string, readonly until: number) {
    super(message, 429);
    Object.setPrototypeOf(this, LimitError.prototype); // NonRetryableError's constructor sets its own
  }
}

/** What Google asked us to wait after a 429, e.g. "56s"; undefined if it did not say. */
function requestedWaitMs(error: unknown): number | undefined {
  const details = (error as { errorDetails?: Array<{ retryDelay?: string }> }).errorDetails;
  const seconds = parseFloat(details?.find(d => d.retryDelay)?.retryDelay ?? '');
  return Number.isNaN(seconds) ? undefined : seconds * 1000;
}

/** Rate limits, overload, timeouts and network failures pass with time; anything else will fail again. */
function isTemporary(error: unknown): boolean {
  const { status, name, message } = error as { status?: number; name?: string; message?: string };
  if (status) return status === 429 || status === 408 || status >= 500;
  // The SDK gives network errors and timeouts no status, only this text
  return name === 'AbortError' || !!message?.includes('Error fetching from');
}

/**
 * Run a Gemini call, waiting and trying again on temporary errors.
 * What it finally throws is safe to show to the user when the cause is a limit or an overload.
 * With `waitOutLimits` off, any limit stops it at once, because another model can take over.
 */
export async function withRetry<T>(call: () => Promise<T>, waitOutLimits = true): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!isTemporary(error)) throw error;

      const asked = requestedWaitMs(error);
      if (!waitOutLimits && (error as { status?: number }).status === 429) {
        throw new LimitError('The AI has reached its free limit. Please try again in a few minutes.', Date.now() + (asked ?? 60_000));
      }
      if (asked !== undefined && asked > LONGEST_WAIT_MS) {
        logger.error('Gemini daily limit reached:', error);
        const hours = Math.ceil(asked / 3_600_000);
        throw new LimitError(`The AI's free daily limit is used up. Please try again in about ${hours} hour${hours === 1 ? '' : 's'}.`, Date.now() + asked);
      }
      if (attempt >= MAX_TRIES) {
        logger.error(`Gemini failed ${attempt} times, giving up:`, error);
        throw AppError.serviceUnavailable('The AI service is busy right now. Please try again in a few minutes.');
      }

      // Random extra time, so calls that failed together do not all come back together
      const waitMs = (asked ?? 2 ** attempt * 1000) + Math.random() * 1000;
      logger.warn(`Gemini call failed, trying again in ${Math.round(waitMs / 1000)}s (${attempt}/${MAX_TRIES}): ${(error as Error).message}`);
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
  }
}

/**
 * Google Gemini Provider
 */
export class GeminiProvider extends BaseLLMProvider {
  readonly name = 'gemini';
  protected model: string;
  private client: GoogleGenerativeAI | null = null;
  private generativeModel: GenerativeModel | null = null;
  /** Until then the main model's free limit is used up and the fallback model answers. */
  private mainLimitedUntil = 0;

  constructor() {
    super();
    this.model = config.llm.gemini.model;
    
    if (config.llm.gemini.apiKey) {
      this.client = new GoogleGenerativeAI(config.llm.gemini.apiKey);
      this.generativeModel = this.client.getGenerativeModel({ model: this.model });
    }
  }

  protected mergeOptions(options?: ILLMOptions): Required<ILLMOptions> {
    const merged = super.mergeOptions(options);
    return { ...merged, maxTokens: Math.max(merged.maxTokens, MIN_OUTPUT_TOKENS) };
  }

  isAvailable(): boolean {
    return !!this.client && !!this.generativeModel && !!config.llm.gemini.apiKey;
  }

  async generateCompletion(
    prompt: string,
    systemPrompt?: string,
    options?: ILLMOptions
  ): Promise<ILLMResponse> {
    const client = this.client;
    if (!client) {
      throw new Error('Gemini provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    try {
      const { fallbackModel } = config.llm.gemini;
      let modelName = fallbackModel && Date.now() < this.mainLimitedUntil ? fallbackModel : this.model;
      logger.debug(`Gemini: Generating completion with model ${modelName}`);

      // Combine system prompt and user prompt
      const fullPrompt = systemPrompt 
        ? `${systemPrompt}\n\n${prompt}` 
        : prompt;

      const canSwitch = (name: string) => !!fallbackModel && name !== fallbackModel;
      const generate = (name: string) => withRetry(() => client.getGenerativeModel({ model: name }).generateContent({
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: mergedOptions.temperature,
          maxOutputTokens: mergedOptions.maxTokens,
          topP: mergedOptions.topP,
          stopSequences: mergedOptions.stopSequences.length > 0 
            ? mergedOptions.stopSequences 
            : undefined,
        },
      }, { signal: AbortSignal.timeout(TIMEOUT_MS) }), !canSwitch(name));

      const result = await generate(modelName).catch(error => {
        if (!(error instanceof LimitError) || !canSwitch(modelName)) throw error;
        this.mainLimitedUntil = error.until;
        logger.warn(`Gemini: using ${fallbackModel} until ${new Date(error.until).toISOString()}, the free limit of ${modelName} is used up`);
        modelName = fallbackModel;
        return generate(modelName);
      });

      const response = result.response;
      const content = response.text();
      const usageMetadata = response.usageMetadata;
      const finishReason = response.candidates?.[0]?.finishReason;
      if (finishReason === FinishReason.MAX_TOKENS) logger.warn(`Gemini: the answer of ${modelName} was cut off at ${mergedOptions.maxTokens} tokens`);

      return {
        content,
        usage: usageMetadata ? {
          promptTokens: usageMetadata.promptTokenCount || 0,
          completionTokens: usageMetadata.candidatesTokenCount || 0,
          totalTokens: usageMetadata.totalTokenCount || 0,
        } : undefined,
        model: modelName,
        finishReason,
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
