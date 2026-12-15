import { getQueueProvider } from '../providers/cloud';
import { MAX_RECEIVES } from '../providers/cloud/CloudProvider';
import { IAgent, QueueMessage } from '../services/agents/IAgent';
import config from '../config';
import logger, { logContext } from '../config/logger';
import { CodingQuestion, Question } from '../models';
import { markRequestFailed, recordQuestionStuck } from '../services/agents/requestCompletion';
import { getResearchAgent, getQuestionGenerationAgent, getJudgeAgent } from '../services/agents';

export { MAX_RECEIVES };

const PER_QUESTION_MESSAGES = new Set([
  'QUESTION_GENERATED',
  'QUESTION_REJECTED',
  'CODING_QUESTION_GENERATED',
  'CODING_QUESTION_REJECTED',
]);

/**
 * A message failed on its last delivery and goes to the dead-letter queue.
 * Close out its question or request so the user is not left waiting forever.
 */
export async function giveUp(message: QueueMessage, error: unknown): Promise<void> {
  const { requestId, questionId, messageType } = message.body as {
    requestId?: string;
    questionId?: string;
    messageType?: string;
  };
  if (!requestId) return;

  try {
    if (messageType && PER_QUESTION_MESSAGES.has(messageType)) {
      if (questionId && messageType.startsWith('CODING_')) {
        await CodingQuestion.updateOne({ questionId }, { $set: { status: 'rejected' } });
      } else if (questionId) {
        await Question.updateOne({ questionId }, { $set: { status: 'rejected' } });
      }
      await recordQuestionStuck(requestId, questionId);
    } else {
      const reason = error instanceof Error ? error.message : String(error);
      await markRequestFailed(requestId, `Generation failed: ${reason}`);
    }
  } catch (closeError) {
    logger.error(`Failed to close out request ${requestId} after final delivery`, closeError);
  }
}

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
  // One at a time: a held message is invisible to other workers until this one finishes it
  private maxMessagesPerPoll = 1;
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
      let handled = 0;
      try {
        handled = await this.pollAndProcess();
      } catch (error) {
        logger.error(`${this.agent.name} worker poll error:`, error);
      }

      // Pause only when there was nothing to do (or the poll failed)
      if (handled === 0) {
        await this.sleep(this.pollInterval);
      }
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
  private async pollAndProcess(): Promise<number> {
    const queue = getQueueProvider();

    try {
      const messages = await queue.receiveMessages(
        this.queueUrl,
        this.maxMessagesPerPoll,
        this.waitTimeSeconds
      );

      if (messages.length === 0) {
        return 0;
      }

      for (const message of messages) {
        const { requestId, questionId, messageType } = message.body as Record<string, string | undefined>;
        // Every log line written while this message is handled carries these fields
        await logContext.run({ agent: this.agent.name, requestId, questionId, messageType }, async () => {
          const started = Date.now();
          const delivery = message.receiveCount ?? 1;
          logger.info('Step started', { delivery });
          try {
            await this.agent.processMessage(message);

            // Delete message after successful processing
            if (message.receiptHandle) {
              await queue.deleteMessage(this.queueUrl, message.receiptHandle);
            }
            logger.info('Step finished', { durationMs: Date.now() - started });
          } catch (error) {
            const lastTry = delivery >= MAX_RECEIVES;
            const err = error instanceof Error ? error : new Error(String(error));
            logger.error(`Step failed${lastTry ? ', giving up' : ', will retry'}: ${err.message}`, {
              stack: err.stack, durationMs: Date.now() - started, delivery,
            });
            // Message will become visible again for retry, unless this was its last delivery
            if (lastTry) {
              await giveUp(message, error);
            }
          }
        });
      }
      return messages.length;
    } catch (error) {
      if ((error as Error).message?.includes('Queue not configured')) {
        logger.debug(`${this.agent.name}: Queue not configured, skipping poll`);
        return 0;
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
