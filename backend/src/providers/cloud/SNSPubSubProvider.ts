import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { IPubSubProvider } from './CloudProvider';
import config from '../../config';
import logger from '../../config/logger';

/**
 * AWS SNS Pub/Sub Provider
 * Works with both AWS SNS and LocalStack
 */
export class SNSPubSubProvider implements IPubSubProvider {
  readonly name = 'sns';
  private client: SNSClient;

  constructor() {
    const isLocalStack = config.cloud.provider === 'localstack';
    
    this.client = new SNSClient({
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
    return !!config.pubsub.generationTopicArn;
  }

  async publish(
    topicArn: string,
    message: Record<string, unknown>,
    attributes?: Record<string, string>
  ): Promise<string> {
    try {
      logger.debug(`SNS: Publishing message to ${topicArn}`);

      const messageAttributes: Record<string, { DataType: string; StringValue: string }> = {};
      
      if (attributes) {
        for (const [key, value] of Object.entries(attributes)) {
          messageAttributes[key] = {
            DataType: 'String',
            StringValue: value,
          };
        }
      }

      const result = await this.client.send(
        new PublishCommand({
          TopicArn: topicArn,
          Message: JSON.stringify(message),
          MessageAttributes: Object.keys(messageAttributes).length > 0 
            ? messageAttributes 
            : undefined,
        })
      );

      if (!result.MessageId) {
        throw new Error('SNS: No message ID returned');
      }

      logger.debug(`SNS: Message published with ID ${result.MessageId}`);
      return result.MessageId;
    } catch (error) {
      logger.error(`SNS: Failed to publish message to ${topicArn}`, error);
      throw error;
    }
  }
}

export default SNSPubSubProvider;
