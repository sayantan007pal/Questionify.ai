import mongoose from 'mongoose';
import { randomUUID } from 'crypto';
import { Generation, RequestTracking } from '../../src/models';

/** Connects to the test database set in setupEnv.ts (never the dev database). */
export async function connectTestDb(): Promise<void> {
  const uri = process.env.MONGODB_URI as string;
  if (!/test/.test(uri)) throw new Error(`Refusing to run DB tests against non-test database: ${uri}`);
  await mongoose.connect(uri);
}

export async function dropTestDb(): Promise<void> {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

/** A generation plus its tracking record, as the orchestrator creates them. */
export async function createRequest(totalQuestions: number, extra: Record<string, unknown> = {}) {
  const userId = new mongoose.Types.ObjectId();
  const generation = await Generation.create({
    userId,
    sourceContent: 'Photosynthesis converts light energy into chemical energy in plants and algae.',
    requirements: { topic: 'Photosynthesis', useCase: 'Quiz', questionsPerFile: totalQuestions },
    status: 'generating',
  });
  const requestId = randomUUID();
  await RequestTracking.create({
    requestId,
    userId,
    generationId: generation._id,
    status: 'generating',
    totalQuestions,
    approvedQuestions: 0,
    rejectedQuestions: 0,
    stuckQuestions: 0,
    ...extra,
  });
  return { requestId, generationId: generation._id.toString(), userId };
}

export const tracking = (requestId: string) => RequestTracking.findOne({ requestId }).lean();
export const generation = (id: string) => Generation.findById(id).lean();

/** A real user and a valid JWT for API tests. */
export async function createUser(tag = 'user') {
  const { User } = await import('../../src/models');
  const { generateToken } = await import('../../src/middleware/auth');
  const user = await User.create({ email: `${tag}-${randomUUID().slice(0, 8)}@example.com`, name: `Test ${tag}`, passwordHash: 'password123!' });
  return { user, userId: user._id, token: generateToken(user) };
}
