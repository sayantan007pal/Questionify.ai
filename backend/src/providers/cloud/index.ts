// Export cloud providers
export {
  IStorageProvider,
  IQueueProvider,
  QueueMessage,
  MAX_RECEIVES,
} from './CloudProvider';
export { S3StorageProvider } from './S3StorageProvider';
export { SQSQueueProvider } from './SQSQueueProvider';
export { MongoQueueProvider, deadMessageCount } from './MongoQueueProvider';
export {
  cloudProviderFactory,
  getStorageProvider,
  getQueueProvider,
} from './CloudProviderFactory';
