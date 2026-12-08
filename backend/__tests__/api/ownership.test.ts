import request from 'supertest';
import { createApp } from '../../src/app';
import { Generation } from '../../src/models';
import { connectTestDb, dropTestDb, createRequest, createUser } from '../helpers/db';

jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({ sendMessage: jest.fn() }),
  getPubSubProvider: () => ({ publish: jest.fn() }),
  getStorageProvider: () => ({ delete: jest.fn() }),
}));

describe("one user cannot reach another user's generation", () => {
  const app = createApp();
  let generationId: string;
  let ownerToken: string;
  let strangerToken: string;

  beforeAll(async () => {
    await connectTestDb();
    const owner = await createUser('owner');
    const stranger = await createUser('stranger');
    ({ generationId } = await createRequest(2, { userId: owner.userId }));
    await Generation.updateOne({ _id: generationId }, { userId: owner.userId });
    ownerToken = owner.token;
    strangerToken = stranger.token;
  });
  afterAll(dropTestDb);

  it.each([
    ['get', '/api/generations/:id'],
    ['get', '/api/generations/:id/progress'],
    ['get', '/api/questions/generation/:id'],
    ['get', '/api/coding-questions/:id'],
    ['get', '/api/coding-questions/:id/status'],
    ['post', '/api/generations/:id/start'],
    ['delete', '/api/generations/:id'],
  ] as const)('%s %s returns 404', async (method, path) => {
    const res = await request(app)[method](path.replace(':id', generationId)).set('Authorization', `Bearer ${strangerToken}`);
    expect(res.status).toBe(404);
  });

  it('the owner can still read it', async () => {
    const res = await request(app).get(`/api/generations/${generationId}`).set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
  });
});
