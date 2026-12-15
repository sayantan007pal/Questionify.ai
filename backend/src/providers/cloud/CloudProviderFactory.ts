import { IStorageProvider, IQueueProvider } from './CloudProvider';
import { S3StorageProvider } from './S3StorageProvider';
import { SQSQueueProvider } from './SQSQueueProvider';
import { MongoQueueProvider } from './MongoQueueProvider';
import config from '../../config';
import logger from '../../config/logger';

/**
 * Picks the storage and queue implementations from config.
 * Storage speaks the S3 API, which LocalStack, AWS, Oracle Object Storage and most other clouds offer (set S3_ENDPOINT).
 * The queue is SQS (LocalStack, AWS) or a collection in the app's MongoDB (QUEUE_PROVIDER=mongo).
 */
class CloudProviderFactory {
  private static instance: CloudProviderFactory;

  private storageProvider: IStorageProvider | null = null;
  private queueProvider: IQueueProvider | null = null;

  private constructor() {
    const storage = new S3StorageProvider();
    if (storage.isAvailable()) {
      this.storageProvider = storage;
      logger.info('✅ S3 storage provider initialized');
    }

    const queue = config.queue.provider === 'mongo' ? new MongoQueueProvider() : new SQSQueueProvider();
    if (queue.isAvailable()) {
      this.queueProvider = queue;
      logger.info(`✅ ${queue.name} queue provider initialized`);
    }
  }

  public static getInstance(): CloudProviderFactory {
    if (!CloudProviderFactory.instance) {
      CloudProviderFactory.instance = new CloudProviderFactory();
    }
    return CloudProviderFactory.instance;
  }

  public getStorageProvider(): IStorageProvider {
    if (!this.storageProvider) {
      throw new Error('Storage provider is not configured');
    }
    return this.storageProvider;
  }

  public getQueueProvider(): IQueueProvider {
    if (!this.queueProvider) {
      throw new Error('Queue provider is not configured');
    }
    return this.queueProvider;
  }
}

// Export singleton instance
export const cloudProviderFactory = CloudProviderFactory.getInstance();

// Convenience functions
export function getStorageProvider(): IStorageProvider {
  return cloudProviderFactory.getStorageProvider();
}

export function getQueueProvider(): IQueueProvider {
  return cloudProviderFactory.getQueueProvider();
}

export default cloudProviderFactory;
