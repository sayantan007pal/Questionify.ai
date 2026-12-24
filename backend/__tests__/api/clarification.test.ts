import request from 'supertest';
import { createApp } from '../../src/app';
import { Generation, Conversation } from '../../src/models';
import { aiAgentService } from '../../src/services/ai';
import { connectTestDb, dropTestDb, createUser } from '../helpers/db';

describe('clarification chat', () => {
  const app = createApp();
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('asks the AI for a context check only while its answer can change anything', async () => {
    const { userId, token } = await createUser();
    const generation = await Generation.create({
      userId,
      sourceContent: 'Photosynthesis converts light energy into chemical energy in plants and algae.',
      requirements: { topic: 'Photosynthesis', useCase: 'Quiz', questionsPerFile: 2 },
    });
    await Conversation.create({ generationId: generation._id, messages: [] });
    jest.spyOn(aiAgentService, 'continueConversation').mockResolvedValue({ content: 'Thanks' });
    const check = jest.spyOn(aiAgentService, 'checkIfHasFullContext').mockResolvedValue({ hasFullContext: false } as never);
    const send = () =>
      request(app).post(`/api/conversations/${generation._id}/message`).set('Authorization', `Bearer ${token}`).send({ message: 'First year students' });

    const first = await send();
    expect(first.body.data.readyToGenerate).toBe(false);
    expect(check).toHaveBeenCalledTimes(1);

    const second = await send(); // two rounds are enough on their own
    expect(second.body.data.readyToGenerate).toBe(true);
    expect(check).toHaveBeenCalledTimes(1);
  });
});
