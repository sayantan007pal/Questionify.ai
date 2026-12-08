// Runs before every test file, before src/config loads backend/.env.
// dotenv never overrides variables that are already set, so tests can never touch the dev database.
process.env.NODE_ENV = 'test';
// One database per jest worker: test files run in parallel and each drops its database when done.
process.env.MONGODB_URI = `${process.env.TEST_MONGODB_URI || 'mongodb://localhost:27017/questionify-test'}-${process.env.JEST_WORKER_ID || '1'}`;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-jest-only-0123456789';
process.env.LOG_LEVEL = 'error';
// Fake queue URLs: tests mock the queue provider and must never reach a real queue.
process.env.SQS_JUDGE_QUEUE_URL = 'http://localhost/test-judge-queue';
process.env.SQS_FEEDBACK_QUEUE_URL = 'http://localhost/test-feedback-queue';
process.env.SQS_RESEARCH_QUEUE_URL = 'http://localhost/test-research-queue';
// Hermetic providers: identical in CI (no .env) and locally, and never reach a paid API.
process.env.LLM_PROVIDER = 'ollama';
process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:9';
process.env.SEARCH_PROVIDER = 'serper';
process.env.SERPER_API_KEY = 'test-serper-key';
process.env.ENABLE_CODE_EXECUTION = 'false';
