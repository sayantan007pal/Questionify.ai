import config from '../../src/config';
import { GeminiProvider } from '../../src/providers/llm/GeminiProvider';

type Signal = { signal: AbortSignal };
const askGemini = jest.fn();
const askOpenRouter = jest.fn();
const openRouterClient = jest.fn();

jest.mock('@google/generative-ai', () => ({
  ...jest.requireActual('@google/generative-ai'),
  GoogleGenerativeAI: class {
    getGenerativeModel = ({ model }: { model: string }) => ({
      generateContentStream: async (request: unknown, options: Signal) => {
        const stream = await askGemini(model, request, options);
        return { stream, response: Promise.reject(new Error('the SDK repeats stream errors here')) };
      },
    });
  },
}));
jest.mock('openai', () => ({
  __esModule: true,
  default: class {
    constructor(options: unknown) {
      openRouterClient(options);
    }
    chat = { completions: { create: async (request: { model: string }, options: Signal) => askOpenRouter(request.model, request, options) } };
  },
}));

const httpError = (status: number, retryDelay?: string) =>
  Object.assign(new Error(`Error fetching from https://x: [${status}]`), { status, errorDetails: retryDelay ? [{ retryDelay }] : undefined });
const limit = (retryDelay: string) => httpError(429, retryDelay);
const HOUR = 3_600_000;

/** Streams the texts, then fails if there is an error. */
async function* gemini(texts: string[], error?: Error) {
  for (const text of texts) yield { text: () => text, candidates: [{ finishReason: 'STOP' }] };
  if (error) throw error;
}
async function* openRouter(texts: string[]) {
  yield { choices: [{ delta: { reasoning: 'thinking' } }] };
  for (const content of texts) yield { choices: [{ delta: { content }, finish_reason: 'stop' }] };
  yield { choices: [], usage: { prompt_tokens: 1, completion_tokens: 2, total_tokens: 3 } };
}
/** A model that never sends anything, until it is stopped. */
const silent = (signal: AbortSignal) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));

describe('Gemini and the models that take over', () => {
  const before = { gemini: { ...config.llm.gemini }, openRouter: { ...config.llm.openRouter } };
  let failing: Record<string, Error>;
  let asked: string[];

  beforeEach(() => {
    Object.assign(config.llm.gemini, { apiKey: 'test', model: 'best', thinkingLevel: 'minimal', fallbackModel: 'light' });
    Object.assign(config.llm.openRouter, { apiKey: 'test', model: 'backup' });
    failing = {};
    asked = [];
    const answer = (stream: (texts: string[]) => unknown) => async (model: string) => {
      asked.push(model);
      if (failing[model]) throw failing[model];
      return stream(['o', 'k']);
    };
    askGemini.mockReset().mockImplementation(answer(gemini));
    askOpenRouter.mockReset().mockImplementation(answer(openRouter));
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    Object.assign(config.llm.gemini, before.gemini);
    Object.assign(config.llm.openRouter, before.openRouter);
  });

  it('asks only the main model while it works, with its thinking level and room for thinking', async () => {
    expect(await new GeminiProvider().generateCompletion('hi', undefined, { maxTokens: 6000 })).toMatchObject({ content: 'ok', model: 'best' });

    expect(asked).toEqual(['best']);
    expect(askGemini.mock.calls[0][1].generationConfig).toMatchObject({ thinkingConfig: { thinkingLevel: 'minimal' }, maxOutputTokens: 32_768 });
  });

  it.each([['overload', 503], ['a wrong request', 400]])('moves on after one try on %s: OpenRouter, then the light model', async (_name, status) => {
    failing.best = httpError(status);
    expect(await new GeminiProvider().generateCompletion('hi')).toMatchObject({ content: 'ok', model: 'backup', usage: { totalTokens: 3 } });
    expect(asked).toEqual(['best', 'backup']);
    expect(openRouterClient).toHaveBeenLastCalledWith(expect.objectContaining({ maxRetries: 0 }));

    asked = [];
    failing.backup = httpError(status);
    expect(await new GeminiProvider().generateCompletion('hi')).toMatchObject({ content: 'ok', model: 'light' });
    expect(asked).toEqual(['best', 'backup', 'light']);
    expect(askGemini.mock.lastCall[1].generationConfig).not.toHaveProperty('thinkingConfig');
  });

  it('moves on when a model sends nothing for 20 seconds', async () => {
    jest.useFakeTimers();
    askGemini.mockImplementationOnce((_model, _request, { signal }: Signal) => silent(signal));
    const answer = new GeminiProvider().generateCompletion('hi');

    await jest.advanceTimersByTimeAsync(19_000);
    expect(asked).toEqual([]);
    await jest.advanceTimersByTimeAsync(1_000);
    expect(await answer).toMatchObject({ model: 'backup' });
  });

  it('moves on from an empty answer', async () => {
    askGemini.mockImplementationOnce(async () => gemini(['']));
    expect(await new GeminiProvider().generateCompletion('hi')).toMatchObject({ model: 'backup' });
  });

  it('passes on the text as it grows, and starts over when the model breaks off', async () => {
    askGemini.mockImplementationOnce(async () => gemini(['half an ans'], httpError(500)));
    const seen: string[] = [];

    const answer = await new GeminiProvider().generateCompletion('hi', undefined, undefined, text => seen.push(text));
    expect(answer.content).toBe('ok');
    expect(seen).toEqual(['half an ans', 'o', 'ok']);
  });

  it('skips a model while its limit is used up, then returns to it', async () => {
    const provider = new GeminiProvider();
    failing.best = limit('7325s');
    await provider.generateCompletion('hi');
    await provider.generateCompletion('hi');
    expect(asked).toEqual(['best', 'backup', 'backup']);

    delete failing.best;
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 3 * HOUR);
    expect(await provider.generateCompletion('hi')).toMatchObject({ model: 'best' });
  });

  it('asks a model again after a minute when its limit has no reset time', async () => {
    const provider = new GeminiProvider();
    failing.best = httpError(429);
    await provider.generateCompletion('hi');

    delete failing.best;
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 61_000);
    expect(await provider.generateCompletion('hi')).toMatchObject({ model: 'best' });
  });

  it('says when to come back once every limit is used up', async () => {
    failing = { best: limit('7325s'), backup: httpError(429), light: limit('7325s') };

    await expect(new GeminiProvider().generateCompletion('hi')).rejects.toMatchObject({ statusCode: 429, message: expect.stringContaining('3 hours') });
    expect(asked).toEqual(['best', 'backup', 'light']);
  });

  it('asks only the main model when nothing else is set', async () => {
    config.llm.openRouter.apiKey = '';
    config.llm.gemini.fallbackModel = '';
    failing.best = limit('7325s');

    await expect(new GeminiProvider().generateCompletion('hi')).rejects.toMatchObject({ statusCode: 429 });
    expect(asked).toEqual(['best']);
  });
});
