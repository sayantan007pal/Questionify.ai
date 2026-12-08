import request from 'supertest';

// Must be set before the app (and its config) is loaded
process.env.RATE_LIMIT_MAX_REQUESTS = '3';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createApp } = require('../../src/app');

describe('rate limiter', () => {
  const app = createApp();

  it('never limits GET polling', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
    }
  });

  it('never limits CORS preflights', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await request(app).options('/api/generations').set('Origin', 'http://localhost:3000');
      expect(res.status).not.toBe(429);
    }
  });

  it('still limits POST requests', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 4; i++) {
      statuses.push((await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: '' })).status);
    }
    expect(statuses.slice(0, 3)).not.toContain(429);
    expect(statuses[3]).toBe(429);
  });
});
