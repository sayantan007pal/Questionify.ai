import { IStorageProvider, IQueueProvider, IPubSubProvider } from './CloudProvider';
import { S3StorageProvider } from './S3StorageProvider';
import { SQSQueueProvider } from './SQSQueueProvider';
import { SNSPubSubProvider } from './SNSPubSubProvider';
import config from '../../config';
import logger from '../../config/logger';

/**
 * Factory for creating cloud providers
 * Implements Factory Pattern for cloud-agnostic provider instantiation
 * 
 * Currently supports AWS/LocalStack.
 * Architecture allows easy addition of GCP and Azure providers.
 */
class CloudProviderFactory {
  private static instance: CloudProviderFactory;
  
  private storageProvider: IStorageProvider | null = null;
  private queueProvider: IQueueProvider | null = null;
  private pubsubProvider: IPubSubProvider | null = null;

  private constructor() {
    this.initializeProviders();
  }

  public static getInstance(): CloudProviderFactory {
    if (!CloudProviderFactory.instance) {
      CloudProviderFactory.instance = new CloudProviderFactory();
    }
    return CloudProviderFactory.instance;
  }

  /**
   * Initialize providers based on cloud configuration
   */
  private initializeProviders(): void {
    const cloudProvider = config.cloud.provider;

    switch (cloudProvider) {
      case 'aws':
      case 'localstack':
        this.initializeAWSProviders();
        break;
      // Future: Add GCP and Azure providers
      // case 'gcp':
      //   this.initializeGCPProviders();
      //   break;
      // case 'azure':
      //   this.initializeAzureProviders();
      //   break;
      default:
        this.initializeAWSProviders();
    }
  }

  private initializeAWSProviders(): void {
    // Initialize S3 storage
    const storage = new S3StorageProvider();
    if (storage.isAvailable()) {
      this.storageProvider = storage;
      logger.info('✅ S3 storage provider initialized');
    }

    // Initialize SQS queue
    const queue = new SQSQueueProvider();
    if (queue.isAvailable()) {
      this.queueProvider = queue;
      logger.info('✅ SQS queue provider initialized');
    }

    // Initialize SNS pub/sub
    const pubsub = new SNSPubSubProvider();
    if (pubsub.isAvailable()) {
      this.pubsubProvider = pubsub;
      logger.info('✅ SNS pub/sub provider initialized');
    }
  }

  /**
   * Get the storage provider
   */
  public getStorageProvider(): IStorageProvider {
    if (!this.storageProvider) {
      throw new Error('Storage provider is not configured');
    }
    return this.storageProvider;
  }

  /**
   * Get the queue provider
   */
  public getQueueProvider(): IQueueProvider {
    if (!this.queueProvider) {
      throw new Error('Queue provider is not configured');
    }
    return this.queueProvider;
  }

  /**
   * Get the pub/sub provider
   */
  public getPubSubProvider(): IPubSubProvider {
    if (!this.pubsubProvider) {
      throw new Error('PubSub provider is not configured');
    }
    return this.pubsubProvider;
  }

  /**
   * Check if storage is available
   */
  public hasStorage(): boolean {
    return this.storageProvider !== null;
  }

  /**
   * Check if queue is available
   */
  public hasQueue(): boolean {
    return this.queueProvider !== null;
  }

  /**
   * Check if pub/sub is available
   */
  public hasPubSub(): boolean {
    return this.pubsubProvider !== null;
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

export function getPubSubProvider(): IPubSubProvider {
  return cloudProviderFactory.getPubSubProvider();
}

export default cloudProviderFactory;
