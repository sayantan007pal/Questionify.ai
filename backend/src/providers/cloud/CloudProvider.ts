import { Readable } from 'stream';

/**
 * Abstract Storage Provider Interface
 * Implements Strategy Pattern for cloud-agnostic storage
 */
export interface IStorageProvider {
  /**
   * Provider name identifier
   */
  readonly name: string;

  /**
   * Upload a file to storage
   * @param key - Storage key/path
   * @param body - File content
   * @param contentType - MIME type
   */
  upload(key: string, body: Buffer | Readable | string, contentType: string): Promise<string>;

  /**
   * Download a file from storage
   * @param key - Storage key/path
   */
  download(key: string): Promise<Buffer>;

  /**
   * Delete a file from storage
   * @param key - Storage key/path
   */
  delete(key: string): Promise<void>;

  /**
   * Generate a pre-signed URL for download
   * @param key - Storage key/path
   * @param expiresIn - URL expiration time in seconds
   */
  getSignedUrl(key: string, expiresIn?: number): Promise<string>;

  /**
   * Check if a file exists
   * @param key - Storage key/path
   */
  exists(key: string): Promise<boolean>;

  /**
   * Check if the provider is available and configured
   */
  isAvailable(): boolean;
}

/**
 * Abstract Queue Provider Interface
 * For async job processing (SQS, Pub/Sub, etc.)
 */
export interface IQueueProvider {
  /**
   * Provider name identifier
   */
  readonly name: string;

  /**
   * Send a message to the queue
   * @param queueUrl - Queue URL/identifier
   * @param message - Message body (will be JSON stringified)
   */
  sendMessage(queueUrl: string, message: Record<string, unknown>): Promise<string>;

  /**
   * Receive messages from the queue
   * @param queueUrl - Queue URL/identifier
   * @param maxMessages - Maximum messages to receive
   * @param waitTimeSeconds - Long polling wait time
   */
  receiveMessages(
    queueUrl: string,
    maxMessages?: number,
    waitTimeSeconds?: number
  ): Promise<QueueMessage[]>;

  /**
   * Delete a message from the queue
   * @param queueUrl - Queue URL/identifier
   * @param receiptHandle - Message receipt handle
   */
  deleteMessage(queueUrl: string, receiptHandle: string): Promise<void>;

  /**
   * Check if the provider is available and configured
   */
  isAvailable(): boolean;
}

/**
 * Queue message structure
 */
export interface QueueMessage {
  messageId: string;
  receiptHandle: string;
  body: Record<string, unknown>;
  /** How many times this message has been delivered, including this time */
  receiveCount?: number;
}

/**
 * Abstract Pub/Sub Provider Interface
 * For event publishing (SNS, Pub/Sub, etc.)
 */
export interface IPubSubProvider {
  /**
   * Provider name identifier
   */
  readonly name: string;

  /**
   * Publish a message to a topic
   * @param topicArn - Topic ARN/identifier
   * @param message - Message body (will be JSON stringified)
   * @param attributes - Optional message attributes
   */
  publish(
    topicArn: string,
    message: Record<string, unknown>,
    attributes?: Record<string, string>
  ): Promise<string>;

  /**
   * Check if the provider is available and configured
   */
  isAvailable(): boolean;
}
