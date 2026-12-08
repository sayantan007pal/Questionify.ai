import { BaseAgent, QueueMessage } from '../../src/services/agents/IAgent';

// Mock implementation for testing
class TestAgent extends BaseAgent {
  readonly name = 'TestAgent';
  readonly version = '1.0.0';

  async processMessage(message: QueueMessage): Promise<void> {
    const startTime = Date.now();
    
    // Simulate processing
    if (message.body && (message.body as { shouldFail?: boolean }).shouldFail) {
      this.recordProcessingFailure();
      throw new Error('Simulated failure');
    }

    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 10));
    
    const processingTime = Date.now() - startTime;
    this.recordProcessingSuccess(processingTime);
  }
}

describe('BaseAgent', () => {
  let agent: TestAgent;

  beforeEach(() => {
    agent = new TestAgent();
  });

  describe('initialization', () => {
    it('should have correct name and version', () => {
      expect(agent.name).toBe('TestAgent');
      expect(agent.version).toBe('1.0.0');
    });

    it('should start with zero metrics', () => {
      const metrics = agent.getMetrics();
      expect(metrics.messagesProcessed).toBe(0);
      expect(metrics.messagesSucceeded).toBe(0);
      expect(metrics.messagesFailed).toBe(0);
    });

    it('should report as healthy initially', () => {
      const isHealthy = agent.isHealthy();
      expect(isHealthy).toBe(true);
    });
  });

  describe('processMessage', () => {
    it('should increment success count on success', async () => {
      const message: QueueMessage = {
        messageId: 'msg-1',
        body: { data: 'test' },
        receiptHandle: 'handle-1',
      };

      await agent.processMessage(message);

      const metrics = agent.getMetrics();
      expect(metrics.messagesProcessed).toBe(1);
      expect(metrics.messagesSucceeded).toBe(1);
      expect(metrics.messagesFailed).toBe(0);
    });

    it('should increment failure count on failure', async () => {
      const message: QueueMessage = {
        messageId: 'msg-2',
        body: { shouldFail: true },
        receiptHandle: 'handle-2',
      };

      await expect(agent.processMessage(message)).rejects.toThrow('Simulated failure');

      const metrics = agent.getMetrics();
      expect(metrics.messagesFailed).toBe(1);
    });

    it('should track average processing time', async () => {
      const message: QueueMessage = {
        messageId: 'msg-3',
        body: { data: 'test' },
        receiptHandle: 'handle-3',
      };

      await agent.processMessage(message);

      const metrics = agent.getMetrics();
      expect(metrics.averageProcessingTimeMs).toBeGreaterThanOrEqual(0);
    });
  });

  describe('isHealthy', () => {
    it('should report healthy when not shutting down', () => {
      expect(agent.isHealthy()).toBe(true);
    });
  });

  describe('shutdown', () => {
    it('should complete gracefully', async () => {
      await expect(agent.shutdown()).resolves.toBeUndefined();
    });

    it('should report unhealthy after shutdown', async () => {
      await agent.shutdown();
      expect(agent.isHealthy()).toBe(false);
    });
  });
});
