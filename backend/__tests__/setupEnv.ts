// Runs before every test file, before src/config loads backend/.env.
// dotenv never overrides variables that are already set, so tests can never touch the dev database.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://localhost:27017/questionify-test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-jest-only-0123456789';
process.env.LOG_LEVEL = 'error';
// Fake queue URLs: tests mock the queue provider and must never reach a real queue.
process.env.SQS_JUDGE_QUEUE_URL = 'http://localhost/test-judge-queue';
process.env.SQS_FEEDBACK_QUEUE_URL = 'http://localhost/test-feedback-queue';
