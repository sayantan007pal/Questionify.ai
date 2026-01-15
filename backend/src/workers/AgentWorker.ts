import { getQueueProvider } from '../providers/cloud';
import { IAgent } from '../services/agents/IAgent';
import config from '../config';
import logger from '../config/logger';

/**
 * AgentWorker - Generic worker that polls a queue and processes messages with an agent
 * 
 * Microservices-ready: Can be used in any service that implements IAgent
 */
export class AgentWorker {
  private agent: IAgent;
  private queueUrl: string;
  private isRunning = false;
  private pollInterval = 5000; // 5 seconds between polls
  private maxMessagesPerPoll = 10;
  private waitTimeSeconds = 20; // Long polling

  constructor(agent: IAgent, queueUrl: string) {
    this.agent = agent;
    this.queueUrl = queueUrl;
  }

  /**
   * Start the worker
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn(`Worker for ${this.agent.name} is already running`);
      return;
    }

    if (!this.queueUrl) {
      logger.warn(`Queue URL not configured for ${this.agent.name}, skipping`);
      return;
    }

    this.isRunning = true;
    logger.info(`${this.agent.name} worker started, polling ${this.queueUrl}`);

    while (this.isRunning) {
      try {
        await this.pollAndProcess();
      } catch (error) {
        logger.error(`${this.agent.name} worker poll error:`, error);
      }

      // Wait before next poll
      await this.sleep(this.pollInterval);
    }
  }

  /**
   * Stop the worker
   */
  async stop(): Promise<void> {
    this.isRunning = false;
    logger.info(`${this.agent.name} worker stopping...`);
    await this.agent.shutdown();
  }

  /**
   * Poll queue and process messages
   */
  private async pollAndProcess(): Promise<void> {
    const queue = getQueueProvider();

    try {
      const messages = await queue.receiveMessages(
        this.queueUrl,
        this.maxMessagesPerPoll,
        this.waitTimeSeconds
      );

      if (messages.length === 0) {
        return;
      }

      logger.info(`${this.agent.name} received ${messages.length} messages`);

      for (const message of messages) {
        try {
          await this.agent.processMessage(message);

          // Delete message after successful processing
          if (message.receiptHandle) {
            await queue.deleteMessage(this.queueUrl, message.receiptHandle);
          }
        } catch (error) {
          logger.error(`${this.agent.name} failed to process message ${message.messageId}:`, error);
          // Message will become visible again for retry
        }
      }
    } catch (error) {
      if ((error as Error).message?.includes('Queue not configured')) {
        logger.debug(`${this.agent.name}: Queue not configured, skipping poll`);
      } else {
        throw error;
      }
    }
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if worker is running
   */
  isActive(): boolean {
    return this.isRunning;
  }

  /**
   * Get agent metrics
   */
  getMetrics() {
    return this.agent.getMetrics();
  }
}

/**
 * Create all agent workers
 */
export function createAgentWorkers(): {
  researchWorker: AgentWorker;
  questionGenWorker: AgentWorker;
  judgeWorker: AgentWorker;
  feedbackWorker: AgentWorker;
} {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getResearchAgent, getQuestionGenerationAgent, getJudgeAgent } = require('../services/agents');

  return {
    researchWorker: new AgentWorker(
      getResearchAgent(),
      config.queue.researchQueueUrl || ''
    ),
    questionGenWorker: new AgentWorker(
      getQuestionGenerationAgent(),
      config.queue.questionGenQueueUrl || ''
    ),
    judgeWorker: new AgentWorker(
      getJudgeAgent(),
      config.queue.judgeQueueUrl || ''
    ),
    // Question generation agent also listens to feedback queue
    feedbackWorker: new AgentWorker(
      getQuestionGenerationAgent(),
      config.queue.feedbackQueueUrl || ''
    ),
  };
}

export default AgentWorker;
