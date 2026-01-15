import { QueueMessage } from '../../providers/cloud/CloudProvider';

// ===========================================
// Agent Interface
// ===========================================
// Microservices-ready: Each agent can be extracted to its own service
// by implementing this interface and configuring queue URLs via env vars

/**
 * IAgent - Common interface for all agents
 * Enables easy migration to microservices architecture
 */
export interface IAgent {
  /** Agent name for logging and identification */
  readonly name: string;
  
  /** Agent version for compatibility tracking */
  readonly version: string;
  
  /**
   * Process a single message from the queue
   * @param message - The queue message to process
   * @returns Promise resolving when processing is complete
   */
  processMessage(message: QueueMessage): Promise<void>;
  
  /**
   * Health check for the agent
   * @returns true if agent is healthy and ready to process
   */
  isHealthy(): boolean;
  
  /**
   * Get agent metrics for monitoring
   */
  getMetrics(): AgentMetrics;
  
  /**
   * Graceful shutdown
   */
  shutdown(): Promise<void>;
}

// ===========================================
// Agent Metrics
// ===========================================
export interface AgentMetrics {
  messagesProcessed: number;
  messagesSucceeded: number;
  messagesFailed: number;
  averageProcessingTimeMs: number;
  lastProcessedAt: Date | null;
  uptime: number;
}

// ===========================================
// Agent Configuration
// ===========================================
export interface AgentConfig {
  /** Queue URL to consume messages from */
  inputQueueUrl: string;
  
  /** Queue URL(s) to publish messages to */
  outputQueueUrls: string[];
  
  /** Dead letter queue URL */
  dlqUrl?: string;
  
  /** Maximum number of concurrent messages to process */
  concurrency: number;
  
  /** Message visibility timeout in seconds */
  visibilityTimeout: number;
  
  /** Maximum retries before sending to DLQ */
  maxRetries: number;
}

// ===========================================
// Base Agent Abstract Class
// ===========================================
import logger from '../../config/logger';

export abstract class BaseAgent implements IAgent {
  abstract readonly name: string;
  abstract readonly version: string;
  
  protected metrics: AgentMetrics = {
    messagesProcessed: 0,
    messagesSucceeded: 0,
    messagesFailed: 0,
    averageProcessingTimeMs: 0,
    lastProcessedAt: null,
    uptime: Date.now(),
  };
  
  protected isShuttingDown = false;
  protected processingTimesMs: number[] = [];
  
  abstract processMessage(message: QueueMessage): Promise<void>;
  
  isHealthy(): boolean {
    return !this.isShuttingDown;
  }
  
  getMetrics(): AgentMetrics {
    return {
      ...this.metrics,
      uptime: Date.now() - this.metrics.uptime,
      averageProcessingTimeMs: this.calculateAverageProcessingTime(),
    };
  }
  
  async shutdown(): Promise<void> {
    logger.info(`${this.name} shutting down...`);
    this.isShuttingDown = true;
    // Wait for any in-flight processing (subclasses can override)
    await new Promise(resolve => setTimeout(resolve, 1000));
    logger.info(`${this.name} shutdown complete`);
  }
  
  protected recordProcessingSuccess(processingTimeMs: number): void {
    this.metrics.messagesProcessed++;
    this.metrics.messagesSucceeded++;
    this.metrics.lastProcessedAt = new Date();
    this.processingTimesMs.push(processingTimeMs);
    // Keep last 100 processing times
    if (this.processingTimesMs.length > 100) {
      this.processingTimesMs.shift();
    }
  }
  
  protected recordProcessingFailure(): void {
    this.metrics.messagesProcessed++;
    this.metrics.messagesFailed++;
    this.metrics.lastProcessedAt = new Date();
  }
  
  private calculateAverageProcessingTime(): number {
    if (this.processingTimesMs.length === 0) return 0;
    const sum = this.processingTimesMs.reduce((a, b) => a + b, 0);
    return Math.round(sum / this.processingTimesMs.length);
  }
}

// ===========================================
// Agent Processing Result
// ===========================================
export interface AgentProcessingResult {
  success: boolean;
  outputMessages?: Array<{
    queueUrl: string;
    message: Record<string, unknown>;
  }>;
  error?: string;
  shouldRetry?: boolean;
}

// ===========================================
// Export Types
// ===========================================
export type { QueueMessage };
