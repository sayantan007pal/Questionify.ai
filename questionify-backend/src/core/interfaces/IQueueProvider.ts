/**
 * Queue Provider Interface
 * Implements Interface Segregation Principle (ISP)
 * Abstracts message queue operations for cloud-agnostic design
 */

export interface IQueueMessage<T = unknown> {
  id: string;
  body: T;
  receiptHandle?: string;
  attributes?: Record<string, string>;
}

export interface IQueueProvider {
  /**
   * Send a message to the queue
   * @param queueUrl - The queue URL/identifier
   * @param message - The message body
   * @param delaySeconds - Optional delay before the message is available
   * @returns The message ID
   */
  sendMessage<T>(queueUrl: string, message: T, delaySeconds?: number): Promise<string>;

  /**
   * Send multiple messages to the queue
   * @param queueUrl - The queue URL/identifier
   * @param messages - Array of message bodies
   * @returns Array of message IDs
   */
  sendBatchMessages<T>(queueUrl: string, messages: T[]): Promise<string[]>;

  /**
   * Receive messages from the queue
   * @param queueUrl - The queue URL/identifier
   * @param maxMessages - Maximum number of messages to receive
   * @param waitTimeSeconds - How long to wait for messages (long polling)
   * @returns Array of received messages
   */
  receiveMessages<T>(
    queueUrl: string,
    maxMessages?: number,
    waitTimeSeconds?: number
  ): Promise<IQueueMessage<T>[]>;

  /**
   * Delete a message from the queue
   * @param queueUrl - The queue URL/identifier
   * @param receiptHandle - The receipt handle of the message
   */
  deleteMessage(queueUrl: string, receiptHandle: string): Promise<void>;

  /**
   * Delete multiple messages from the queue
   * @param queueUrl - The queue URL/identifier
   * @param receiptHandles - Array of receipt handles
   */
  deleteBatchMessages(queueUrl: string, receiptHandles: string[]): Promise<void>;

  /**
   * Get the approximate number of messages in the queue
   * @param queueUrl - The queue URL/identifier
   * @returns The approximate message count
   */
  getQueueSize(queueUrl: string): Promise<number>;
}
