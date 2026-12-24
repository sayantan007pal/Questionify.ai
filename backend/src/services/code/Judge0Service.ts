import axios from 'axios';
import config from '../../config';
import { AppError } from '../../utils/AppError';
import logger from '../../config/logger';
import { CodeExecutionResult, JUDGE0_LANGUAGE_IDS, LANGUAGE_NAMES } from '../../types/codingQuestionTypes';
import { CodingQuestion } from '../../types/codingQuestionTypes';

/**
 * Judge0 Code Execution Service
 *
 * Executes code solutions against test cases using Judge0 API.
 * Configurable via ENABLE_CODE_EXECUTION, JUDGE0_API_URL, JUDGE0_API_KEY.
 *
 * Supports:
 * - Public endpoint: https://ce.judge0.com (no key, free trial server that is often down)
 * - OnlineCompiler.io, which accepts Judge0 requests: https://api.onlinecompiler.io/api/judge0 (key required, free plan)
 * - RapidAPI hosted: https://judge0-ce.p.rapidapi.com (key required)
 * - Self-hosted: any custom URL
 */
export class Judge0Service {
  private static instance: Judge0Service;
  private apiUrl: string;
  private apiKey: string | undefined;
  private isRapidApi: boolean;

  private constructor() {
    this.apiUrl = config.codeExecution.judge0ApiUrl || 'https://ce.judge0.com';
    this.apiKey = config.codeExecution.judge0ApiKey;
    this.isRapidApi = this.apiUrl.includes('rapidapi.com');
  }

  public static getInstance(): Judge0Service {
    if (!Judge0Service.instance) {
      Judge0Service.instance = new Judge0Service();
    }
    return Judge0Service.instance;
  }

  /**
   * Check if code execution is enabled
   */
  isEnabled(): boolean {
    return config.codeExecution.enabled;
  }

  /**
   * Execute a solution for a single language against every test case, stopping at the first failure
   */
  async executeSolution(
    code: string,
    language: string,
    testCases: CodingQuestion['testCases']
  ): Promise<CodeExecutionResult> {
    if (!this.isEnabled()) {
      return { language, status: 'skipped' };
    }

    const languageId = JUDGE0_LANGUAGE_IDS[language];
    if (!languageId) {
      logger.warn(`Judge0: Unknown language ${language}`);
      return { language, status: 'skipped' };
    }

    if (testCases.length === 0) {
      return { language, status: 'skipped' };
    }

    let totalTimeMs = 0;
    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      try {
        const result = await this.submitAndWait(code, languageId, testCase.input, testCase.expectedOutput);
        totalTimeMs += result.executionTimeMs ?? 0;
        if (result.status !== 'accepted') {
          return { ...result, language, testsRun: i + 1, testsPassed: i };
        }
      } catch (error) {
        logger.error(`Judge0: Execution failed for ${language} on test ${testCase.id}:`, error);
        // Only a refused submission can be the code's fault. No answer, a server error, a rate limit or a wrong key
        // says nothing about the code: never report it as a failed solution
        const status = (error as { response?: { status?: number } }).response?.status;
        if (status !== 400 && status !== 422) {
          throw AppError.serviceUnavailable('The code runner is not available right now. Please try again in a few minutes.');
        }
        return {
          language,
          status: 'runtime_error',
          error: error instanceof Error ? error.message : 'Execution failed',
          testsRun: i + 1,
          testsPassed: i,
        };
      }
    }

    return {
      language,
      status: 'accepted',
      executionTimeMs: totalTimeMs,
      testsRun: testCases.length,
      testsPassed: testCases.length,
    };
  }

  /**
   * Execute solutions for all 5 languages
   */
  async executeAllSolutions(question: CodingQuestion): Promise<CodeExecutionResult[]> {
    if (!this.isEnabled()) {
      logger.info('Judge0: Code execution disabled, skipping');
      return Object.keys(JUDGE0_LANGUAGE_IDS).map(lang => ({
        language: lang,
        status: 'skipped' as const,
      }));
    }

    const languages = ['python', 'javascript', 'java', 'cpp', 'c'] as const;
    const results: CodeExecutionResult[] = [];

    // Execute in sequence to avoid rate limiting
    for (const lang of languages) {
      try {
        const code = question.solutionCode[lang];
        const result = await this.executeSolution(code, lang, question.testCases);
        results.push(result);
        logger.info(`Judge0: ${LANGUAGE_NAMES[lang]} execution: ${result.status}`);
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        if (error instanceof AppError) throw error;
        results.push({
          language: lang,
          status: 'runtime_error',
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  }

  /**
   * Submit code and wait for result
   */
  private async submitAndWait(
    sourceCode: string,
    languageId: number,
    stdin: string,
    expectedOutput: string
  ): Promise<Omit<CodeExecutionResult, 'language'>> {
    const submitUrl = `${this.apiUrl}/submissions?base64_encoded=false&wait=true`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.isRapidApi && this.apiKey) {
      headers['X-RapidAPI-Key'] = this.apiKey;
      headers['X-RapidAPI-Host'] = 'judge0-ce.p.rapidapi.com';
    } else if (this.apiKey) {
      headers['X-Auth-Token'] = this.apiKey;
    }

    const payload = {
      source_code: sourceCode,
      language_id: languageId,
      stdin: stdin,
      expected_output: expectedOutput,
      cpu_time_limit: 5,     // 5 seconds
      memory_limit: 256000,  // 256 MB
    };

    const response = await axios.post(submitUrl, payload, {
      headers,
      timeout: 30000,
    });

    const data = response.data;
    return this.parseJudge0Response(data, expectedOutput);
  }

  /**
   * Parse Judge0 API response into CodeExecutionResult
   */
  private parseJudge0Response(
    data: Record<string, unknown>,
    expectedOutput: string
  ): Omit<CodeExecutionResult, 'language'> {
    const statusId = (data.status as { id: number })?.id;
    const stdout = (data.stdout as string) || '';
    const stderr = (data.stderr as string) || '';
    const compileOutput = (data.compile_output as string) || '';
    const timeStr = data.time as string;
    const executionTimeMs = timeStr ? Math.round(parseFloat(timeStr) * 1000) : undefined;

    // Judge0 status IDs:
    // 1: In Queue, 2: Processing, 3: Accepted, 4: Wrong Answer
    // 5: TLE, 6: Compilation Error, 7-12: Runtime Errors, 13: Internal Error
    switch (statusId) {
      case 3: // Accepted
        return {
          status: 'accepted',
          actualOutput: stdout.trim(),
          expectedOutput: expectedOutput.trim(),
          executionTimeMs,
        };
      case 4: // Wrong Answer
        return {
          status: 'wrong_answer',
          actualOutput: stdout.trim(),
          expectedOutput: expectedOutput.trim(),
          executionTimeMs,
        };
      case 5: // TLE
        return {
          status: 'time_limit_exceeded',
          error: 'Time limit exceeded',
          executionTimeMs,
        };
      case 6: // Compilation Error
        return {
          status: 'compilation_error',
          error: compileOutput || 'Compilation error',
        };
      case 13: // The runner itself failed, not the code
        throw new Error(`Judge0 internal error: ${data.message || 'no details'}`);
      default:
        if (statusId && statusId >= 7) {
          return {
            status: 'runtime_error',
            error: stderr || compileOutput || 'Runtime error',
            executionTimeMs,
          };
        }
        return {
          status: 'pending',
          actualOutput: stdout.trim(),
        };
    }
  }

  /**
   * Check if Judge0 service is accessible
   */
  async healthCheck(): Promise<boolean> {
    if (!this.isEnabled()) return false;
    try {
      const response = await axios.get(`${this.apiUrl}/languages`, {
        timeout: 5000,
      });
      return response.status === 200;
    } catch {
      return false;
    }
  }
}

export const judge0Service = Judge0Service.getInstance();
export default judge0Service;
