import { Writable } from 'stream';
import winston from 'winston';
import { RequestTracking } from '../../src/models';
import { sweepStuckRequests, STUCK_AFTER_MS } from '../../src/workers/sweeper';
import { AgentWorker } from '../../src/workers/AgentWorker';
import logger from '../../src/config/logger';
import { connectTestDb, dropTestDb, createRequest, tracking, generation } from '../helpers/db';

const receiveMessages = jest.fn();
jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({ receiveMessages, deleteMessage: jest.fn() }),
}));

// Sets updatedAt directly: Mongoose would stamp the current time
const idleFor = (requestId: string, ms: number) =>
  RequestTracking.collection.updateOne({ requestId }, { $set: { updatedAt: new Date(Date.now() - ms) } });

describe('stuck request sweeper', () => {
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('fails only running requests that stopped changing', async () => {
    const stuck = await createRequest(2, { status: 'reviewing' });
    const busy = await createRequest(2, { status: 'generating' });
    const done = await createRequest(2, { status: 'complete' });
    const waitingForUser = await createRequest(2, { status: 'clarifying' });
    await idleFor(stuck.requestId, STUCK_AFTER_MS + 60000);
    await idleFor(busy.requestId, 5 * 60000);
    await idleFor(done.requestId, STUCK_AFTER_MS * 3);
    await idleFor(waitingForUser.requestId, STUCK_AFTER_MS * 3);

    expect(await sweepStuckRequests()).toBe(1);

    expect((await tracking(stuck.requestId))?.status).toBe('failed');
    expect(await generation(stuck.generationId)).toMatchObject({ status: 'failed', errorMessage: expect.stringContaining('stopped making progress') });
    expect((await tracking(busy.requestId))?.status).toBe('generating');
    expect((await tracking(done.requestId))?.status).toBe('complete');
    expect((await tracking(waitingForUser.requestId))?.status).toBe('clarifying');
  });
});

describe('worker log lines', () => {
  it('carry the agent and request of the message being handled', async () => {
    const lines: string[] = [];
    const capture = new winston.transports.Stream({
      stream: new Writable({ write: (chunk, _enc, done) => { lines.push(String(chunk)); done(); } }),
    });
    logger.add(capture);
    const agent = { name: 'JudgeAgent', processMessage: async () => { logger.error('scoring'); throw new Error('LLM down'); } };
    const worker = new AgentWorker(agent as never, 'judge');
    receiveMessages.mockResolvedValueOnce([
      { messageId: 'm', receiptHandle: 'r', receiveCount: 1, body: { messageType: 'QUESTION_GENERATED', requestId: 'req-42' } },
    ]);

    await (worker as unknown as { pollAndProcess(): Promise<number> }).pollAndProcess();
    logger.error('after the message');
    logger.remove(capture);

    expect(lines[0]).toContain('JudgeAgent req-42');
    expect(lines[1]).toMatch(/Step failed, will retry: LLM down/);
    expect(lines[2]).not.toContain('req-42');
  });
});
