import request from 'supertest';
import { createApp } from '../../src/app';
import { Generation } from '../../src/models';
import { markRequestFailed } from '../../src/services/agents/requestCompletion';
import { connectTestDb, dropTestDb, createRequest, createUser } from '../helpers/db';

jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({ sendMessage: jest.fn() }),
  getPubSubProvider: () => ({ publish: jest.fn() }),
}));

describe('coding generation status', () => {
  const app = createApp();
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('tells the page why a run failed', async () => {
    const { userId, token } = await createUser();
    const { requestId, generationId } = await createRequest(1, { userId });
    await Generation.updateOne({ _id: generationId }, { userId, questionCategory: 'coding' });
    await markRequestFailed(requestId, 'Generation failed: no question could be generated');

    const res = await request(app).get(`/api/coding-questions/${generationId}/status`).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'failed', errorMessage: 'Generation failed: no question could be generated' });
  });
});
