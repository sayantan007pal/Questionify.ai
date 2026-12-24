import config from '../../src/config';
import { GeminiProvider } from '../../src/providers/llm/GeminiProvider';

const generateContent = jest.fn();
jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel = ({ model }: { model: string }) => ({ generateContent: () => generateContent(model) });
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

  it('stays on the main model when only the per-minute limit is hit', async () => {
    jest.spyOn(global, 'setTimeout').mockImplementation(((run: () => void) => run()) as never);
    generateContent.mockRejectedValueOnce(limit('20s'));

    expect(await new GeminiProvider().generateCompletion('hi')).toMatchObject({ model: 'best' });
    expect(models()).toEqual(['best', 'best']);
  });

  it('says when to come back once both daily limits are used up', async () => {
    limited = { best: limit('7325s'), light: limit('7325s') };

    await expect(new GeminiProvider().generateCompletion('hi')).rejects.toMatchObject({ statusCode: 429, message: expect.stringContaining('3 hours') });
    expect(models()).toEqual(['best', 'light']);
  });

  it('does not switch when no fallback is set', async () => {
    config.llm.gemini.fallbackModel = '';
    limited.best = limit('7325s');

    await expect(new GeminiProvider().generateCompletion('hi')).rejects.toMatchObject({ statusCode: 429 });
    expect(models()).toEqual(['best']);
  });
});
