import axios from 'axios';
import config from '../../src/config';
import { Judge0Service, judge0Service } from '../../src/services/code/Judge0Service';

jest.mock('axios');
const post = axios.post as jest.Mock;

const testCases = [
  { id: 1, input: '1 2', expectedOutput: '3' },
  { id: 2, input: '2 2', expectedOutput: '4' },
  { id: 3, input: '5 5', expectedOutput: '10' },
];
const question = { testCases, solutionCode: { python: 'x', javascript: 'x', java: 'x', cpp: 'x', c: 'x' } };
const judge0 = (statusId: number, stdout: string) => ({ data: { status: { id: statusId }, stdout, time: '0.01' } });

describe('Judge0Service.executeSolution', () => {
  beforeEach(() => {
    post.mockReset();
    jest.spyOn(judge0Service, 'isEnabled').mockReturnValue(true);
  });

  it('runs every test case and reports the first failure', async () => {
    post
      .mockResolvedValueOnce(judge0(3, '3'))
      .mockResolvedValueOnce(judge0(3, '4'))
      .mockResolvedValueOnce(judge0(4, '11')); // wrong answer on the last test

    const result = await judge0Service.executeSolution('print(sum)', 'python', testCases);

    expect(post).toHaveBeenCalledTimes(3);
    expect(result).toMatchObject({ status: 'wrong_answer', testsRun: 3, testsPassed: 2, actualOutput: '11', expectedOutput: '10' });
  });

  it('is accepted only when all test cases pass', async () => {
    post.mockResolvedValue(judge0(3, 'ok'));

    const result = await judge0Service.executeSolution('print(sum)', 'python', testCases);

    expect(post).toHaveBeenCalledTimes(3);
    expect(result).toMatchObject({ status: 'accepted', testsRun: 3, testsPassed: 3 });
  });

  it.each([
    ['is down', { status: 502 }],
    ['is rate limiting us', { status: 429 }],
    ['does not answer', undefined],
    ['needs a key', { status: 403 }],
    ['does not know our key', { status: 404 }],
  ])(
    'does not blame the solution when the code runner %s',
    async (_why, response) => {
      post.mockRejectedValue(Object.assign(new Error('request failed'), { response }));
      await expect(judge0Service.executeAllSolutions(question as never)).rejects.toMatchObject({ statusCode: 503 });
      expect(post).toHaveBeenCalledTimes(1);
    }
  );

  it('does not blame the solution when the code runner reports its own internal error', async () => {
    post.mockResolvedValue({ data: { status: { id: 13 }, message: 'sandbox failed' } });

    await expect(judge0Service.executeAllSolutions(question as never)).rejects.toMatchObject({ statusCode: 503 });
  });

  it.each([
    ['https://api.onlinecompiler.io/api/judge0', 'X-Auth-Token'],
    ['https://judge0-ce.p.rapidapi.com', 'X-RapidAPI-Key'],
  ])('sends the key to %s in %s', async (url, header) => {
    const before = { ...config.codeExecution };
    Object.assign(config.codeExecution, { judge0ApiUrl: url, judge0ApiKey: 'test-key' });
    try {
      const service = new (Judge0Service as unknown as new () => Judge0Service)();
      jest.spyOn(service, 'isEnabled').mockReturnValue(true);
      post.mockResolvedValue(judge0(3, 'ok'));

      await service.executeSolution('print(sum)', 'python', testCases.slice(0, 1));

      expect(post).toHaveBeenCalledWith(
        `${url}/submissions?base64_encoded=false&wait=true`,
        expect.anything(),
        expect.objectContaining({ headers: expect.objectContaining({ [header]: 'test-key' }) })
      );
    } finally {
      Object.assign(config.codeExecution, before);
    }
  });

  it('stops at the first failing test case', async () => {
    post.mockResolvedValueOnce(judge0(6, ''));

    const result = await judge0Service.executeSolution('bad code', 'python', testCases);

    expect(post).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ status: 'compilation_error', testsRun: 1, testsPassed: 0 });
  });
});
