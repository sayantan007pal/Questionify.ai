/**
 * Base Service
 * Provides common service functionality following DRY principle
 */

import { logger } from '../../shared/utils/logger';

export abstract class BaseService {
  protected readonly serviceName: string;

  constructor(serviceName: string) {
    this.serviceName = serviceName;
  }

  /**
   * Log info message
   */
  protected logInfo(message: string, meta?: Record<string, unknown>): void {
    logger.info(`[${this.serviceName}] ${message}`, meta);
  }

  /**
   * Log error message
   */
  protected logError(message: string, error?: Error, meta?: Record<string, unknown>): void {
    logger.error(`[${this.serviceName}] ${message}`, {
      ...meta,
      error: error?.message,
      stack: error?.stack,
    });
  }

  /**
   * Log warning message
   */
  protected logWarn(message: string, meta?: Record<string, unknown>): void {
    logger.warn(`[${this.serviceName}] ${message}`, meta);
  }

  /**
   * Log debug message
   */
  protected logDebug(message: string, meta?: Record<string, unknown>): void {
    logger.debug(`[${this.serviceName}] ${message}`, meta);
  }
}
