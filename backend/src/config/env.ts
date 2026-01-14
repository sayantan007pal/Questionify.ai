/**
 * Environment configuration with validation
 */

import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  // Application
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('localhost'),
  API_PREFIX: z.string().default('/api/v1'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  // Database
  MONGODB_URI: z.string().url('Invalid MongoDB URI'),

  // Authentication
  JWT_SECRET: z.string().min(32, 'JWT secret must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT refresh secret must be at least 32 characters'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),

  // Cloud Provider
  CLOUD_PROVIDER: z.enum(['aws', 'gcp', 'azure']).default('aws'),

  // AWS Configuration
  AWS_REGION: z.string().default('us-east-1'),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  S3_BUCKET_NAME: z.string().default('questionify-uploads'),
  SQS_QUEUE_URL: z.string().optional(),

  // LocalStack
  LOCALSTACK_ENDPOINT: z.string().url().optional(),
  USE_LOCALSTACK: z.coerce.boolean().default(true),

  // AI Provider - Supports: openai, anthropic, gemini, ollama (for Llama/Qwen), custom
  AI_PROVIDER: z.enum(['openai', 'anthropic', 'gemini', 'azure-openai', 'ollama', 'custom']).default('openai'),
  
  // OpenAI / ChatGPT Configuration
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4-turbo-preview'),
  OPENAI_BASE_URL: z.string().optional(), // For custom OpenAI-compatible endpoints
  
  // Anthropic / Claude Configuration
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default('claude-3-5-sonnet-20241022'),
  
  // Google Gemini Configuration
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-1.5-pro'),
  
  // Azure OpenAI Configuration
  AZURE_OPENAI_API_KEY: z.string().optional(),
  AZURE_OPENAI_ENDPOINT: z.string().optional(),
  AZURE_OPENAI_DEPLOYMENT: z.string().optional(),
  AZURE_OPENAI_API_VERSION: z.string().default('2024-02-15-preview'),
  
  // Ollama Configuration (for local Llama, Qwen, etc.)
  OLLAMA_BASE_URL: z.string().default('http://localhost:11434'),
  OLLAMA_MODEL: z.string().default('llama3.2'), // llama3.2, qwen2.5, etc.
  
  // Custom LLM Endpoint (for self-hosted models)
  CUSTOM_LLM_BASE_URL: z.string().optional(),
  CUSTOM_LLM_API_KEY: z.string().optional(),
  CUSTOM_LLM_MODEL: z.string().optional(),

  // Evaluation - Can use any configured provider
  EVALUATION_PROVIDER: z.enum(['openai', 'anthropic', 'gemini', 'azure-openai', 'ollama', 'custom']).optional(),
  EVALUATION_MODEL: z.string().default('gpt-4-turbo-preview'),
  EVALUATION_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.3),
  EVALUATION_MAX_TOKENS: z.coerce.number().default(4096),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(100),

  // Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  LOG_FORMAT: z.enum(['dev', 'combined', 'json']).default('dev'),

  // Feature Flags
  ENABLE_AI_EVALUATION: z.coerce.boolean().default(true),
  ENABLE_REAL_TIME_FEEDBACK: z.coerce.boolean().default(true),
  ENABLE_WHITEBOARD: z.coerce.boolean().default(true),
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('❌ Invalid environment variables:');
    console.error(result.error.flatten().fieldErrors);
    throw new Error('Invalid environment configuration');
  }

  return result.data;
};

export const env = parseEnv();

export type Env = z.infer<typeof envSchema>;
