import config from '../../src/config';
import { GeminiProvider } from '../../src/providers/llm/GeminiProvider';

const generateContent = jest.fn();
jest.mock('@google/generative-ai', () => ({
  ...jest.requireActual('@google/generative-ai'),
  GoogleGenerativeAI: class {
    getGenerativeModel = ({ model }: { model: string }) => ({ generateContent: (request: unknown) => generateContent(model, request) });
  },
}));

const limit = (retryDelay: string) =>
  Object.assign(new Error('Error fetching from https://x: [429]'), { status: 429, errorDetails: [{ retryDelay }] });
const answer = { response: { text: () => 'ok', candidates: [{ finishReason: 'STOP' }] } };
const HOUR = 3_600_000;

describe('Gemini fallback model', () => {
  const before = { ...config.llm.gemini };
  let limited: Record<string, Error>;
  const models = () => generateContent.mock.calls.map(([model]) => model);

  beforeEach(() => {
    Object.assign(config.llm.gemini, { apiKey: 'test', model: 'best', fallbackModel: 'light' });
    limited = {};
    generateContent.mockReset().mockImplementation(async (model: string) => {
      if (limited[model]) throw limited[model];
      return answer;
    });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    Object.assign(config.llm.gemini, before);
  });

  it('answers with the fallback while the daily limit is used up, then returns to the main model', async () => {
    const provider = new GeminiProvider();
    limited.best = limit('7325s');

    expect(await provider.generateCompletion('hi')).toMatchObject({ content: 'ok', model: 'light' });
    await provider.generateCompletion('hi');
    expect(models()).toEqual(['best', 'light', 'light']); // the second question does not ask the main model again

    delete limited.best;
    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 3 * HOUR);
    expect(await provider.generateCompletion('hi')).toMatchObject({ model: 'best' });
  });

  it.each([
    ['the per-minute limit', limit('20s')],
    ['a limit without a reset time', Object.assign(new Error('Error fetching from https://x: [429]'), { status: 429 })],
  ])('switches without waiting on %s, and returns within a minute', async (_name, error) => {
    const wait = jest.spyOn(global, 'setTimeout');
    const provider = new GeminiProvider();
    generateContent.mockRejectedValueOnce(error);

    expect(await provider.generateCompletion('hi')).toMatchObject({ model: 'light' });
    expect(models()).toEqual(['best', 'light']);
    expect(wait).not.toHaveBeenCalled();

    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 61_000);
    expect(await provider.generateCompletion('hi')).toMatchObject({ model: 'best' });
  });

  it('says when to come back once both daily limits are used up', async () => {
    limited = { best: limit('7325s'), light: limit('7325s') };

    await expect(new GeminiProvider().generateCompletion('hi')).rejects.toMatchObject({ statusCode: 429, message: expect.stringContaining('3 hours') });
    expect(models()).toEqual(['best', 'light']);
  });

  it('leaves room for thinking, which Gemini counts as part of the answer', async () => {
    await new GeminiProvider().generateCompletion('hi', undefined, { maxTokens: 6000 });

    expect(generateContent.mock.calls[0][1].generationConfig.maxOutputTokens).toBe(32_768);
  });

  it('does not switch when no fallback is set', async () => {
    config.llm.gemini.fallbackModel = '';
    limited.best = limit('7325s');

    await expect(new GeminiProvider().generateCompletion('hi')).rejects.toMatchObject({ statusCode: 429 });
    expect(models()).toEqual(['best']);
  });
});
