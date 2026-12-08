import axios from 'axios';
import { judge0Service } from '../../src/services/code/Judge0Service';

jest.mock('axios');
const post = axios.post as jest.Mock;

const testCases = [
  { id: 1, input: '1 2', expectedOutput: '3' },
  { id: 2, input: '2 2', expectedOutput: '4' },
  { id: 3, input: '5 5', expectedOutput: '10' },
];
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

  it('stops at the first failing test case', async () => {
    post.mockResolvedValueOnce(judge0(6, ''));

    const result = await judge0Service.executeSolution('bad code', 'python', testCases);

    expect(post).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ status: 'compilation_error', testsRun: 1, testsPassed: 0 });
  });
});
