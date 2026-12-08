import request from 'supertest';
import mongoose from 'mongoose';
import { randomUUID } from 'crypto';
import { createApp } from '../../src/app';
import { Generation, Conversation, RequestTracking } from '../../src/models';
import { aiAgentService } from '../../src/services/ai';
import { connectTestDb, dropTestDb, createUser } from '../helpers/db';

const sendMessage = jest.fn().mockResolvedValue('msg-id');
jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({ sendMessage }),
  getPubSubProvider: () => ({ publish: jest.fn() }),
}));

describe('retrying a failed generation', () => {
  const app = createApp();
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  async function failedGeneration(userId: mongoose.Types.ObjectId) {
    const generation = await Generation.create({
      userId,
      sourceContent: 'Photosynthesis converts light energy into chemical energy in plants and algae.',
      requirements: { topic: 'Photosynthesis', useCase: 'Quiz', questionsPerFile: 2 },
      status: 'failed',
      errorMessage: 'Generation failed: search down',
    });
    await Conversation.create({ generationId: generation._id, messages: [], clarificationStatus: { roundsCompleted: 2, aiHasFullContext: true } });
    return generation;
  }

  it('starts the pipeline again and clears the old error', async () => {
    const { userId, token } = await createUser();
    const generation = await failedGeneration(userId);
    jest.spyOn(aiAgentService, 'extractTopics').mockResolvedValue({ topics: [{ name: 'Calvin cycle' }], overallTheme: 'Photosynthesis', estimatedQuestionCount: 2 } as never);

    const res = await request(app).post(`/api/generations/${generation._id}/start`).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.mode).toBe('v2-multi-agent');
    const saved = await Generation.findById(generation._id).lean();
    expect(saved?.status).toBe('researching');
    expect(saved?.errorMessage).toBeUndefined();
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it('reports progress from the newest run, not an earlier failed one', async () => {
    const { userId, token } = await createUser();
    const generation = await failedGeneration(userId);
    const base = { userId, generationId: generation._id, totalQuestions: 2, approvedQuestions: 0, rejectedQuestions: 0, stuckQuestions: 0 };
    await RequestTracking.create({ ...base, requestId: randomUUID(), status: 'failed', createdAt: new Date(Date.now() - 3600e3) });
    await RequestTracking.create({ ...base, requestId: randomUUID(), status: 'researching' });

    const res = await request(app).get(`/api/generations/${generation._id}/progress`).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('researching');
  });
});
