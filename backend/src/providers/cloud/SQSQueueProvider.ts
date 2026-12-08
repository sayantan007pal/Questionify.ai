import {
  SQSClient,
  SendMessageCommand,
  ReceiveMessageCommand,
  DeleteMessageCommand,
} from '@aws-sdk/client-sqs';
import { IQueueProvider, QueueMessage } from './CloudProvider';
import config from '../../config';
import logger from '../../config/logger';

/**
 * AWS SQS Queue Provider
 * Works with both AWS SQS and LocalStack
 */
export class SQSQueueProvider implements IQueueProvider {
  readonly name = 'sqs';
  private client: SQSClient;

  constructor() {
    const isLocalStack = config.cloud.provider === 'localstack';
    
    this.client = new SQSClient({
      region: config.cloud.aws.region,
      credentials: {
        accessKeyId: config.cloud.aws.accessKeyId || 'test',
        secretAccessKey: config.cloud.aws.secretAccessKey || 'test',
      },
      ...(isLocalStack && {
        endpoint: config.cloud.localstack.endpoint,
      }),
    });
  }

  isAvailable(): boolean {
    return !!(config.queue.researchQueueUrl || config.codingQueue.jdAnalysisQueueUrl);
  }

  async sendMessage(queueUrl: string, message: Record<string, unknown>): Promise<string> {
    try {
      logger.debug(`SQS: Sending message to ${queueUrl}`);

      const result = await this.client.send(
        new SendMessageCommand({
          QueueUrl: queueUrl,
          MessageBody: JSON.stringify(message),
        })
      );

      if (!result.MessageId) {
        throw new Error('SQS: No message ID returned');
      }

      logger.debug(`SQS: Message sent with ID ${result.MessageId}`);
      return result.MessageId;
    } catch (error) {
      logger.error(`SQS: Failed to send message to ${queueUrl}`, error);
      throw error;
    }
  }

  async receiveMessages(
    queueUrl: string,
    maxMessages: number = 10,
    waitTimeSeconds: number = 20
  ): Promise<QueueMessage[]> {
    try {
      logger.debug(`SQS: Receiving messages from ${queueUrl}`);

      const result = await this.client.send(
        new ReceiveMessageCommand({
          QueueUrl: queueUrl,
          MaxNumberOfMessages: maxMessages,
          WaitTimeSeconds: waitTimeSeconds,
          MessageAttributeNames: ['All'],
          MessageSystemAttributeNames: ['ApproximateReceiveCount'],
        })
      );

      if (!result.Messages || result.Messages.length === 0) {
        return [];
      }

      return result.Messages.map((msg) => ({
        messageId: msg.MessageId || '',
        receiptHandle: msg.ReceiptHandle || '',
        body: msg.Body ? JSON.parse(msg.Body) : {},
        receiveCount: Number(msg.Attributes?.ApproximateReceiveCount ?? 1),
      }));
    } catch (error) {
      logger.error(`SQS: Failed to receive messages from ${queueUrl}`, error);
      throw error;
    }
  }

  async deleteMessage(queueUrl: string, receiptHandle: string): Promise<void> {
    try {
      logger.debug(`SQS: Deleting message with handle ${receiptHandle}`);

      await this.client.send(
        new DeleteMessageCommand({
          QueueUrl: queueUrl,
          ReceiptHandle: receiptHandle,
        })
      );
    } catch (error) {
      logger.error(`SQS: Failed to delete message`, error);
      throw error;
    }
  }
}

export default SQSQueueProvider;
