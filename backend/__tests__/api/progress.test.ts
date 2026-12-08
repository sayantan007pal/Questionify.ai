import request from 'supertest';
import { createApp } from '../../src/app';
import { Generation } from '../../src/models';
import { connectTestDb, dropTestDb, createRequest, createUser } from '../helpers/db';

jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({ sendMessage: jest.fn() }),
  getPubSubProvider: () => ({ publish: jest.fn() }),
}));

describe('generation progress while reviewing', () => {
  const app = createApp();
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  async function progressFor(counts: { approvedQuestions: number; rejectedQuestions: number; stuckQuestions: number }) {
    const { userId, token } = await createUser();
    const { generationId } = await createRequest(5, {
      userId,
      status: 'reviewing',
      stages: { review: { status: 'in_progress' } },
      ...counts,
    });
    await Generation.updateOne({ _id: generationId }, { userId });
    const res = await request(app).get(`/api/generations/${generationId}/progress`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    return res.body.data.progress as number;
  }

  it('stays below 100 when rejections pile up', async () => {
    expect(await progressFor({ approvedQuestions: 3, rejectedQuestions: 4, stuckQuestions: 0 })).toBe(87); // 70 + 3/5 * 29
  });

  it('counts stuck questions as finished, and never goes past 99', async () => {
    expect(await progressFor({ approvedQuestions: 4, rejectedQuestions: 9, stuckQuestions: 3 })).toBe(99);
  });
});
