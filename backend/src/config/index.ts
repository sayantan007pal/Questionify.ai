import dotenv from 'dotenv';
import { z } from 'zod';

// Load environment variables
dotenv.config();

// Environment validation schema
const envSchema = z.object({
  // Server
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('5000'),
  HOST: z.string().default('localhost'),

  // Database
  MONGODB_URI: z.string().url(),

  // Authentication
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('7d'),

  // Cloud Provider
  CLOUD_PROVIDER: z.enum(['aws', 'gcp', 'azure', 'localstack']).default('localstack'),
  AWS_REGION: z.string().default('us-east-1'),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  LOCALSTACK_ENDPOINT: z.string().url().optional(),

  // Object storage: any S3-compatible service. Leave S3_ENDPOINT unset for AWS (or LocalStack, which uses LOCALSTACK_ENDPOINT);
  // set it for others, e.g. Oracle: https://<namespace>.compat.objectstorage.<region>.oraclecloud.com
  S3_BUCKET_NAME: z.string().default('questionify-files'),
  S3_ENDPOINT: z.string().url().optional(),

  // Queue: 'sqs' (LocalStack, AWS) or 'mongo' (a collection in MONGODB_URI; the SQS_*_QUEUE_URL values are then plain queue names)
  QUEUE_PROVIDER: z.enum(['sqs', 'mongo']).default('sqs'),

  // SQS - V1 Queues
  SQS_FILE_QUEUE_URL: z.string().optional(),

  // SQS - V2 Multi-Agent Queues
  SQS_RESEARCH_QUEUE_URL: z.string().optional(),
  SQS_QUESTION_GEN_QUEUE_URL: z.string().optional(),
  SQS_JUDGE_QUEUE_URL: z.string().optional(),
  SQS_FEEDBACK_QUEUE_URL: z.string().optional(),
  SQS_USER_UPDATE_QUEUE_URL: z.string().optional(),

  // LLM Provider
  LLM_PROVIDER: z.enum(['claude', 'openai', 'gemini', 'ollama']).default('claude'),

  // Claude
  CLAUDE_API_KEY: z.string().optional(),
  CLAUDE_MODEL: z.string().default('claude-sonnet-4-5-20250929'),

  // OpenAI
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o'),

  // Gemini
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-4-helium'),
  GEMINI_THINKING_LEVEL: z.string().default('minimal'),
  GEMINI_FALLBACK_MODEL: z.string().default('gemini-3.5-flash-lite'),

  // OpenRouter (answers when GEMINI_MODEL fails)
  OPENROUTER_API_KEY: z.string().optional(),
  OPENROUTER_MODEL: z.string().default('z-ai/glm-5.3:free'),

  // Ollama
  OLLAMA_BASE_URL: z.string().url().optional(),
  OLLAMA_MODEL: z.string().default('llama3.2'),
  OLLAMA_API_KEY: z.string().optional(),
  OLLAMA_TIMEOUT_MS: z.string().transform(Number).default('300000'),

  // Search Provider
  SEARCH_PROVIDER: z.enum(['serper', 'brave']).default('serper'),
  SERPER_API_KEY: z.string().optional(),
  SERPER_API_URL: z.string().url().default('https://google.serper.dev/search'),
  BRAVE_API_KEY: z.string().optional(),
  BRAVE_API_URL: z.string().url().default('https://api.search.brave.com/res/v1/web/search'),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.string().transform(Number).default('900000'),
  RATE_LIMIT_MAX_REQUESTS: z.string().transform(Number).default('100'),

  // Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('debug'),
  LOG_FORMAT: z.enum(['dev', 'json']).default('dev'),

  // Healthchecks.io (or any URL that expects a GET every few minutes): the worker pings it after each successful sweep
  HEALTHCHECK_URL: z.union([z.string().url(), z.literal('')]).optional(), // '' = off, so docker-compose can pass an unset value

  // Agent Configuration
  JUDGE_QUALITY_THRESHOLD: z.string().transform(Number).default('85'),
  MAX_REGENERATION_ATTEMPTS: z.string().transform(Number).default('5'),
  FRONTEND_POLL_INTERVAL: z.string().transform(Number).default('3000'),

  // V3 SQS Queues - Coding Agent
  SQS_JD_ANALYSIS_QUEUE_URL: z.string().optional(),
  SQS_CODING_RESEARCH_QUEUE_URL: z.string().optional(),
  SQS_CODING_QUESTION_GEN_QUEUE_URL: z.string().optional(),
  SQS_CODING_JUDGE_QUEUE_URL: z.string().optional(),
  SQS_CODING_FEEDBACK_QUEUE_URL: z.string().optional(),

  // V3 Code Execution (OnlineCompiler.io, or any server that accepts Judge0 requests)
  ENABLE_CODE_EXECUTION: z.string().default('false').transform(v => v === 'true'),
  ONLINECOMPILER_API_URL: z.string().url().default('https://api.onlinecompiler.io/api/judge0'),
  ONLINECOMPILER_API_KEY: z.string().optional(),

  // V3 Similarity Check
  ENABLE_SIMILARITY_CHECK: z.string().default('false').transform(v => v === 'true'),
  SIMILARITY_THRESHOLD: z.string().transform(Number).default('0.85'),

  // V3 Coding Agent Configuration
  CODING_JUDGE_QUALITY_THRESHOLD: z.string().transform(Number).default('80'),
  MAX_CODING_REGENERATION_ATTEMPTS: z.string().transform(Number).default('3'),
  CODING_QUESTIONS_MAX_PER_REQUEST: z.string().transform(Number).default('15'),
});

// Parse and validate environment
const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsedEnv.error.format());
  process.exit(1);
}

const env = parsedEnv.data;

// Configuration object
export const config = {
  // Server
  nodeEnv: env.NODE_ENV,
  port: env.PORT,
  host: env.HOST,
  isDevelopment: env.NODE_ENV === 'development',
  isProduction: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',

  // Database
  database: {
    uri: env.MONGODB_URI,
  },

  // Authentication
  auth: {
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN,
  },

  // Cloud Provider
  cloud: {
    provider: env.CLOUD_PROVIDER,
    aws: {
      region: env.AWS_REGION,
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
    localstack: {
      endpoint: env.LOCALSTACK_ENDPOINT,
    },
  },

  // Storage (S3)
  storage: {
    bucketName: env.S3_BUCKET_NAME,
    endpoint: env.S3_ENDPOINT,
  },

  // Queue (SQS)
  queue: {
    provider: env.QUEUE_PROVIDER,
    // V1 Queues
    fileQueueUrl: env.SQS_FILE_QUEUE_URL,
    // V2 Multi-Agent Queues
    researchQueueUrl: env.SQS_RESEARCH_QUEUE_URL,
    questionGenQueueUrl: env.SQS_QUESTION_GEN_QUEUE_URL,
    judgeQueueUrl: env.SQS_JUDGE_QUEUE_URL,
    feedbackQueueUrl: env.SQS_FEEDBACK_QUEUE_URL,
    userUpdateQueueUrl: env.SQS_USER_UPDATE_QUEUE_URL,
  },

  // LLM Provider
  llm: {
    provider: env.LLM_PROVIDER,
    claude: {
      apiKey: env.CLAUDE_API_KEY,
      model: env.CLAUDE_MODEL,
    },
    openai: {
      apiKey: env.OPENAI_API_KEY,
      model: env.OPENAI_MODEL,
    },
    gemini: {
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL,
      thinkingLevel: env.GEMINI_THINKING_LEVEL,
      fallbackModel: env.GEMINI_FALLBACK_MODEL,
    },
    openRouter: {
      apiKey: env.OPENROUTER_API_KEY,
      model: env.OPENROUTER_MODEL,
    },
    ollama: {
      baseUrl: env.OLLAMA_BASE_URL,
      model: env.OLLAMA_MODEL,
      apiKey: env.OLLAMA_API_KEY,
      timeoutMs: env.OLLAMA_TIMEOUT_MS,
    },
  },

  // Search Provider
  search: {
    provider: env.SEARCH_PROVIDER,
    serper: {
      apiKey: env.SERPER_API_KEY,
      apiUrl: env.SERPER_API_URL,
    },
    brave: {
      apiKey: env.BRAVE_API_KEY,
      apiUrl: env.BRAVE_API_URL,
    },
  },

  // Rate Limiting
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
  },

  // Logging
  logging: {
    level: env.LOG_LEVEL,
    format: env.LOG_FORMAT,
  },

  monitoring: {
    healthcheckUrl: env.HEALTHCHECK_URL || undefined,
  },

  // Agent Configuration
  agents: {
    judgeQualityThreshold: env.JUDGE_QUALITY_THRESHOLD,
    maxRegenerationAttempts: env.MAX_REGENERATION_ATTEMPTS,
    frontendPollInterval: env.FRONTEND_POLL_INTERVAL,
  },

  // V3 Queue URLs - Coding Agent
  codingQueue: {
    jdAnalysisQueueUrl: env.SQS_JD_ANALYSIS_QUEUE_URL,
    codingResearchQueueUrl: env.SQS_CODING_RESEARCH_QUEUE_URL,
    codingQuestionGenQueueUrl: env.SQS_CODING_QUESTION_GEN_QUEUE_URL,
    codingJudgeQueueUrl: env.SQS_CODING_JUDGE_QUEUE_URL,
    codingFeedbackQueueUrl: env.SQS_CODING_FEEDBACK_QUEUE_URL,
  },

  // V3 Code Execution (OnlineCompiler.io, or any server that accepts Judge0 requests)
  codeExecution: {
    enabled: env.ENABLE_CODE_EXECUTION,
    apiUrl: env.ONLINECOMPILER_API_URL,
    apiKey: env.ONLINECOMPILER_API_KEY,
  },

  // V3 Similarity Check
  similarity: {
    enabled: env.ENABLE_SIMILARITY_CHECK,
    threshold: env.SIMILARITY_THRESHOLD,
  },

  // V3 Coding Agent Configuration
  codingAgents: {
    judgeQualityThreshold: env.CODING_JUDGE_QUALITY_THRESHOLD,
    maxRegenerationAttempts: env.MAX_CODING_REGENERATION_ATTEMPTS,
    maxQuestionsPerRequest: env.CODING_QUESTIONS_MAX_PER_REQUEST,
  },
} as const;

export type Config = typeof config;
export default config;
