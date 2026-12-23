import request from 'supertest';
import { createApp } from '../../src/app';
import { aiAgentService } from '../../src/services/ai';
import { connectTestDb, dropTestDb, createUser } from '../helpers/db';

describe('a new generation', () => {
  const app = createApp();
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('has no conversation yet, which is how the page knows to let the AI ask first', async () => {
    const { token } = await createUser();
    const auth = (r: request.Test) => r.set('Authorization', `Bearer ${token}`);
    jest.spyOn(aiAgentService, 'generateInitialClarifyingQuestions').mockResolvedValue({ questions: 'Who is this for?' } as never);

    const created = await auth(request(app).post('/api/generations')).send({
      sourceContent: 'Photosynthesis converts light energy into chemical energy in plants and algae.',
      requirements: { topic: 'Photosynthesis', questionsPerFile: 2 },
    });
    expect(created.status).toBe(201);
    const id = created.body.data.generation._id ?? created.body.data.generation.id;

    expect((await auth(request(app).get(`/api/conversations/${id}`))).status).toBe(404);

    const opened = await auth(request(app).post(`/api/conversations/${id}/start`));
    expect(opened.body.data.conversation.messages).toMatchObject([{ role: 'assistant', content: 'Who is this for?' }]);
  });
});
