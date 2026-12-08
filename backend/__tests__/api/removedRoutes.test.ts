import request from 'supertest';
import { createApp } from '../../src/app';

describe('removed /api/requests routes', () => {
  const app = createApp();

  it.each([
    ['post', '/api/requests/507f1f77bcf86cd799439011/start'],
    ['get', '/api/requests/some-request/status'],
    ['put', '/api/requests/questions/some-question/edit'],
    ['post', '/api/requests/questions/bulk-regenerate'],
  ])('%s %s no longer exists', async (method, path) => {
    const res = await (request(app) as unknown as Record<string, (p: string) => request.Test>)[method](path);
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/^Route .* not found$/);
  });
});
