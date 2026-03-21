import { getQueueProvider } from '../providers/cloud';
import { generationOrchestrator } from '../services';
import config from '../config';
import logger from '../config/logger';

/**
 * Generation Worker
 * Polls SQS queue for generation jobs and processes them
 */
export class GenerationWorker {
  private isRunning = false;
  private pollInterval = 5000; // 5 seconds
  private maxMessagesPerPoll = 10;

  /**
   * Start the worker
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Worker is already running');
      return;
    }

    this.isRunning = true;
    logger.info('Generation worker started');

    while (this.isRunning) {
      try {
        await this.pollAndProcess();
      } catch (error) {
        logger.error('Worker poll error:', error);
      }

      // Wait before next poll
      await this.sleep(this.pollInterval);
    }
  }

  /**
   * Stop the worker
   */
  stop(): void {
    this.isRunning = false;
    logger.info('Generation worker stopping...');
  }

  /**
   * Poll queue and process messages
   */
  private async pollAndProcess(): Promise<void> {
    const queue = getQueueProvider();
    
    try {
      const messages = await queue.receiveMessages(
        config.queue.generationQueueUrl!,
        this.maxMessagesPerPoll,
        20 // waitTimeSeconds (max 20 for long polling)
      );

      if (messages.length === 0) {
        return;
      }

      logger.info(`Received ${messages.length} messages from queue`);

      for (const message of messages) {
        await this.processMessage(message);
      }
    } catch (error) {
      // Queue might not be configured in development
      if ((error as Error).message?.includes('Queue not configured')) {
        logger.debug('Queue not configured, skipping poll');
      } else {
        throw error;
      }
    }
  }

  /**
   * Process a single queue message
   */
  private async processMessage(message: {
    messageId: string;
    body: unknown;
    receiptHandle?: string;
  }): Promise<void> {
    const { messageId, body, receiptHandle } = message;
    
    try {
      logger.info(`Processing message: ${messageId}`);
      
      // Handle SNS-wrapped messages (when SQS is subscribed to SNS topic)
      let payload: { type: string; generationId: string };
      const rawBody = body as Record<string, unknown>;
      
      if (rawBody.Type === 'Notification' && typeof rawBody.Message === 'string') {
        // SNS envelope - unwrap the actual message
        try {
          payload = JSON.parse(rawBody.Message as string);
          logger.debug('Unwrapped SNS notification envelope');
        } catch {
          logger.warn('Failed to parse SNS Message payload');
          return;
        }
      } else {
        // Direct SQS message
        payload = rawBody as { type: string; generationId: string };
      }
      
      if (payload.type !== 'generation') {
        logger.warn(`Unknown message type: ${payload.type}`);
        return;
      }

      // Process the generation
      await generationOrchestrator.startGeneration(payload.generationId);
      
      // Delete message from queue after successful processing
      if (receiptHandle) {
        const queue = getQueueProvider();
        await queue.deleteMessage(
          config.queue.generationQueueUrl!,
          receiptHandle
        );
      }

      logger.info(`Successfully processed generation: ${payload.generationId}`);
    } catch (error) {
      logger.error(`Failed to process message ${messageId}:`, error);
      // Message will become visible again after visibility timeout
      // for retry by another worker or same worker
    }
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const generationWorker = new GenerationWorker();
export default generationWorker;
