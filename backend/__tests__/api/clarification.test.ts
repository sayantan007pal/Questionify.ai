import request from 'supertest';
import { createApp } from '../../src/app';
import { Generation, Conversation } from '../../src/models';
import { aiAgentService } from '../../src/services/ai';
import { AppError } from '../../src/utils';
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

  it('streams the reply when asked to, then sends the saved chat', async () => {
    const { userId, token } = await createUser();
    const generation = await Generation.create({
      userId,
      sourceContent: 'Photosynthesis converts light energy into chemical energy in plants and algae.',
      requirements: { topic: 'Photosynthesis', useCase: 'Quiz', questionsPerFile: 2 },
    });
    jest.spyOn(aiAgentService, 'checkIfHasFullContext').mockResolvedValue({ hasFullContext: false } as never);
    const reply = jest.spyOn(aiAgentService, 'continueConversation');
    const send = async () => {
      const response = await request(app)
        .post(`/api/conversations/${generation._id}/message`)
        .set({ Authorization: `Bearer ${token}`, Accept: 'text/event-stream' })
        .send({ message: 'First year students' });
      return { status: response.status, body: response.body, events: response.text.split('\n\n').slice(0, -1).map(e => JSON.parse(e.slice('data: '.length))) };
    };

    reply.mockImplementationOnce(async (_context, _message, onText) => {
      onText?.('Than');
      onText?.('Thanks');
      return { content: 'Thanks' };
    });
    const { events } = await send();
    expect(events).toMatchObject([{ text: 'Than' }, { text: 'Thanks' }, { success: true, data: { assistantMessage: 'Thanks' } }]);
    expect(events[2].data.conversation.messages).toHaveLength(2);

    // Broken off half-way: the status is already sent, so the error is the last event, and nothing is saved
    reply.mockImplementationOnce(async (_context, _message, onText) => {
      onText?.('Tha');
      throw AppError.serviceUnavailable('Busy');
    });
    expect((await send()).events).toMatchObject([{ text: 'Tha' }, { success: false, message: 'Busy' }]);
    expect((await Conversation.findOne({ generationId: generation._id }))?.messages).toHaveLength(2);

    // Failed before the first word: a normal error response
    reply.mockRejectedValueOnce(AppError.serviceUnavailable('Busy'));
    expect(await send()).toMatchObject({ status: 503, body: { success: false, message: 'Busy' } });
  });
});
