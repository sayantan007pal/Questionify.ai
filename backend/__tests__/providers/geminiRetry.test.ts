import { withRetry } from '../../src/providers/llm/GeminiProvider';
import { NonRetryableError } from '../../src/utils/AppError';

// Shapes taken from production errors
const httpError = (status: number, retryDelay?: string) =>
  Object.assign(new Error(`[GoogleGenerativeAI Error]: Error fetching from https://x: [${status}]`), {
    status,
    errorDetails: retryDelay ? [{ '@type': 'QuotaFailure' }, { '@type': 'RetryInfo', retryDelay }] : undefined,
  });
const networkError = new Error('[GoogleGenerativeAI Error]: Error fetching from https://x: fetch failed');

describe('Gemini retries', () => {
  const waits: number[] = [];
  beforeEach(() => {
    waits.length = 0;
    jest.spyOn(global, 'setTimeout').mockImplementation(((run: () => void, ms: number) => {
      waits.push(ms);
      run();
    }) as never);
  });
  afterEach(() => jest.restoreAllMocks());

  it('waits longer each time on overload and network errors, then succeeds', async () => {
    const call = jest.fn().mockRejectedValueOnce(httpError(503)).mockRejectedValueOnce(networkError).mockResolvedValue('ok');

    expect(await withRetry(call)).toBe('ok');
    expect(waits.map(ms => Math.floor(ms / 1000))).toEqual([2, 4].map(s => expect.closeTo(s, 0)));
  });

  it('waits as long as Google asks when the per-minute limit is hit', async () => {
    const call = jest.fn().mockRejectedValueOnce(httpError(429, '56s')).mockResolvedValue('ok');

    expect(await withRetry(call)).toBe('ok');
    expect(waits[0]).toBeGreaterThanOrEqual(56_000);
  });

  it('stops at once when the daily limit is used up, and says when to come back', async () => {
    const call = jest.fn().mockRejectedValue(httpError(429, '72846s'));

    const error = await withRetry(call).catch(e => e);
    expect(error).toBeInstanceOf(NonRetryableError);
    expect(error).toMatchObject({ statusCode: 429, message: expect.stringContaining('21 hours') });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('gives up after 4 tries with a message fit for the user', async () => {
    const call = jest.fn().mockRejectedValue(httpError(503));

    await expect(withRetry(call)).rejects.toMatchObject({ statusCode: 503, message: expect.stringContaining('busy') });
    expect(call).toHaveBeenCalledTimes(4);
  });

  it('does not repeat a request Google rejected as wrong', async () => {
    const call = jest.fn().mockRejectedValue(httpError(400));

    await expect(withRetry(call)).rejects.toMatchObject({ status: 400 });
    expect(call).toHaveBeenCalledTimes(1);
  });
});
