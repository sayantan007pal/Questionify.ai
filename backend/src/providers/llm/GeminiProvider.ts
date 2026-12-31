import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import OpenAI from 'openai';
import { BaseLLMProvider } from './LLMProvider';
import { ILLMOptions, ILLMResponse } from '../../types';
import config from '../../config';
import logger from '../../config/logger';
import { AppError, NonRetryableError } from '../../utils/AppError';

const MAX_TRIES = 4;
const TIMEOUT_MS = 120_000;
// A model that sends nothing for this long is overloaded; waiting longer rarely helps
const SILENCE_MS = 20_000;
// Gemini counts its thinking as part of the answer, so a smaller limit cuts the answer off. Google advises at least this.
const MIN_OUTPUT_TOKENS = 32_768;
// The per-minute limit asks for up to 60 s; the daily limit asks for hours
const LONGEST_WAIT_MS = 65_000;

/** A piece of an answer, as the model writes it. */
interface Part {
  text: string;
  finishReason?: string | null;
  usage?: ILLMResponse['usage'];
}

/** One model to ask. */
interface Step {
  model: string;
  ask(prompt: string, options: Required<ILLMOptions>, signal: AbortSignal): AsyncIterable<Part>;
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
 */
export async function withRetry<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      if (!isTemporary(error)) throw error;

      const asked = requestedWaitMs(error);
      if (asked !== undefined && asked > LONGEST_WAIT_MS) {
        logger.error('Gemini daily limit reached:', error);
        const hours = Math.ceil(asked / 3_600_000);
        throw new NonRetryableError(`The AI's free daily limit is used up. Please try again in about ${hours} hour${hours === 1 ? '' : 's'}.`, 429);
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

/** Passes on what `ask` sends; stops it when nothing comes for SILENCE_MS or the whole answer takes TIMEOUT_MS. */
async function* withDeadline<T>(ask: (signal: AbortSignal) => AsyncIterable<T>): AsyncGenerator<T> {
  const controller = new AbortController();
  const { signal } = controller;
  const stop = (why: string) => controller.abort(Object.assign(new Error(why), { status: 408 }));
  const total = setTimeout(stop, TIMEOUT_MS, `not finished after ${TIMEOUT_MS / 1000}s`);
  const silence = setTimeout(stop, SILENCE_MS, `sent nothing for ${SILENCE_MS / 1000}s`);
  try {
    for await (const part of ask(signal)) {
      silence.refresh();
      yield part;
    }
    signal.throwIfAborted(); // the OpenAI SDK ends a stopped stream without an error
  } catch (error) {
    throw signal.aborted ? signal.reason : error;
  } finally {
    clearTimeout(total);
    clearTimeout(silence);
  }
}

/**
 * Google Gemini Provider.
 * Asks GEMINI_MODEL once; if that fails, OpenRouter once; if that fails too, GEMINI_FALLBACK_MODEL.
 */
export class GeminiProvider extends BaseLLMProvider {
  readonly name = 'gemini';
  protected model: string;
  private client: GoogleGenerativeAI | null = null;
  private generativeModel: GenerativeModel | null = null;
  private steps: Step[] = [];
  /** Per model: until then its free limit is used up, so it is not asked. */
  private limitedUntil = new Map<string, number>();

  constructor() {
    super();
    const { apiKey, model, thinkingLevel, fallbackModel } = config.llm.gemini;
    const { openRouter } = config.llm;
    this.model = model;
    
    if (apiKey) {
      const client = new GoogleGenerativeAI(apiKey);
      this.client = client;
      this.generativeModel = client.getGenerativeModel({ model });
      this.steps.push(this.geminiStep(client, model, thinkingLevel));
      if (openRouter.apiKey) this.steps.push(this.openRouterStep(openRouter.apiKey, openRouter.model));
      if (fallbackModel && fallbackModel !== model) this.steps.push(this.geminiStep(client, fallbackModel));
    }
  }

  private geminiStep(client: GoogleGenerativeAI, model: string, thinkingLevel?: string): Step {
    return {
      model,
      async *ask(prompt, options, signal) {
        const { stream, response } = await client.getGenerativeModel({ model }).generateContentStream({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: options.temperature,
            maxOutputTokens: options.maxTokens,
            topP: options.topP,
            stopSequences: options.stopSequences.length > 0 ? options.stopSequences : undefined,
            ...(thinkingLevel && { thinkingConfig: { thinkingLevel } }), // newer than the SDK's types
          },
        }, { signal });
        response.catch(() => undefined); // fails together with `stream`; unhandled, it would stop the process

        for await (const chunk of stream) {
          const usage = chunk.usageMetadata;
          yield {
            text: chunk.text(),
            finishReason: chunk.candidates?.[0]?.finishReason,
            usage: usage && {
              promptTokens: usage.promptTokenCount || 0,
              completionTokens: usage.candidatesTokenCount || 0,
              totalTokens: usage.totalTokenCount || 0,
            },
          };
        }
      },
    };
  }

  private openRouterStep(apiKey: string, model: string): Step {
    // No retries: the next model answers sooner, and every try counts towards the free daily limit
    const client = new OpenAI({ apiKey, baseURL: 'https://openrouter.ai/api/v1', maxRetries: 0 });
    return {
      model,
      async *ask(prompt, options, signal) {
        const stream = await client.chat.completions.create({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: options.temperature,
          max_tokens: options.maxTokens,
          top_p: options.topP,
          stop: options.stopSequences.length > 0 ? options.stopSequences : undefined,
          reasoning_effort: 'low', // GLM's own default is its slowest level
          stream: true,
          stream_options: { include_usage: true },
        }, { signal });

        for await (const { choices, usage } of stream) {
          yield {
            text: choices[0]?.delta?.content ?? '',
            finishReason: choices[0]?.finish_reason,
            usage: usage ? {
              promptTokens: usage.prompt_tokens,
              completionTokens: usage.completion_tokens,
              totalTokens: usage.total_tokens,
            } : undefined,
          };
        }
      },
    };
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
    options?: ILLMOptions,
    onText?: (textSoFar: string) => void
  ): Promise<ILLMResponse> {
    if (!this.client) {
      throw new Error('Gemini provider is not configured');
    }

    const mergedOptions = this.mergeOptions(options);

    // Combine system prompt and user prompt
    const fullPrompt = systemPrompt 
      ? `${systemPrompt}\n\n${prompt}` 
      : prompt;

    const run = async ({ model, ask }: Step): Promise<ILLMResponse> => {
      logger.debug(`Gemini: Generating completion with model ${model}`);
      const answer: ILLMResponse = { content: '', model };
      for await (const part of withDeadline(signal => ask(fullPrompt, mergedOptions, signal))) {
        answer.finishReason = part.finishReason ?? answer.finishReason;
        answer.usage = part.usage ?? answer.usage;
        if (!part.text) continue;
        answer.content += part.text;
        onText?.(answer.content);
      }
      if (!answer.content.trim()) throw new Error(`${model} sent an empty answer (${answer.finishReason})`);
      if (['MAX_TOKENS', 'length'].includes(answer.finishReason ?? '')) {
        logger.warn(`Gemini: the answer of ${model} was cut off at ${mergedOptions.maxTokens} tokens`);
      }
      return answer;
    };

    const last = this.steps[this.steps.length - 1];
    for (const step of this.steps.slice(0, -1)) {
      if (Date.now() < (this.limitedUntil.get(step.model) ?? 0)) continue;
      try {
        return await run(step);
      } catch (error) {
        if ((error as { status?: number }).status === 429) {
          this.limitedUntil.set(step.model, Date.now() + (requestedWaitMs(error) ?? 60_000));
        }
        logger.warn(`Gemini: ${step.model} failed, asking the next model: ${(error as Error).message}`);
      }
    }

    try {
      // Nothing left to switch to, so this one may wait and try again
      return await withRetry(() => run(last));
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
