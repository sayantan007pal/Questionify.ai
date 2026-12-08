const queue = {
  receiveMessages: jest.fn(),
  deleteMessage: jest.fn().mockResolvedValue(undefined),
};
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => queue }));

import { AgentWorker } from '../../src/workers/AgentWorker';

describe('AgentWorker polling', () => {
  it('takes one message at a time and only pauses when the queue is empty', async () => {
    const agent = { name: 'Test', processMessage: jest.fn().mockResolvedValue(undefined), shutdown: jest.fn() };
    const worker = new AgentWorker(agent as any, 'http://localhost/q');
    const sleep = jest.spyOn(worker as any, 'sleep').mockImplementation(async () => {
      await worker.stop(); // first pause ends the run
    });

    const msg = (id: string) => ({ messageId: id, receiptHandle: id, body: {} });
    queue.receiveMessages
      .mockResolvedValueOnce([msg('a')])
      .mockResolvedValueOnce([msg('b')])
      .mockResolvedValueOnce([]);

    await worker.start();

    expect(queue.receiveMessages).toHaveBeenCalledTimes(3);
    expect(queue.receiveMessages.mock.calls.every((c) => c[1] === 1)).toBe(true);
    expect(agent.processMessage).toHaveBeenCalledTimes(2);
    expect(queue.deleteMessage).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledTimes(1); // no pause between a and b
  });
});
