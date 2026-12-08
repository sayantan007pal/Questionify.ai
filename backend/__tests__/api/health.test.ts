import request from 'supertest';
import { createApp } from '../../src/app';
import { connectTestDb, dropTestDb } from '../helpers/db';

jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({}),
  getPubSubProvider: () => ({}),
}));

describe('health endpoints', () => {
  const app = createApp();
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  // The API process runs no agent workers, so it must not report them as down
  it('/health/full is healthy when the database is up', async () => {
    const res = await request(app).get('/api/health/full');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.components.agents).toBeUndefined();
  });

  it('/health/metrics reports the API process only', async () => {
    const res = await request(app).get('/api/health/metrics');
    expect(res.status).toBe(200);
    expect(res.body.data.memory).toBeDefined();
    expect(res.body.data.agents).toBeUndefined();
  });
});
