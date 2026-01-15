/**
 * Frontend Logger Utility
 * 
 * Provides consistent logging across the frontend with:
 * - Environment-aware logging (only logs in development)
 * - Structured log levels (debug, info, warn, error)
 * - Optional prefix for component/module identification
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LoggerOptions {
  prefix?: string;
  enabled?: boolean;
}

class Logger {
  private prefix: string;
  private enabled: boolean;
  private isDevelopment: boolean;

  constructor(options: LoggerOptions = {}) {
    this.prefix = options.prefix || '';
    this.isDevelopment = process.env.NODE_ENV !== 'production';
    this.enabled = options.enabled ?? this.isDevelopment;
  }

  private formatMessage(level: LogLevel, message: string): string {
    const timestamp = new Date().toISOString();
    const prefix = this.prefix ? `[${this.prefix}]` : '';
    return `${timestamp} ${prefix} [${level.toUpperCase()}]: ${message}`;
  }

  private log(level: LogLevel, message: string, ...args: unknown[]): void {
    if (!this.enabled) return;

    const formattedMessage = this.formatMessage(level, message);

    switch (level) {
      case 'debug':
        console.debug(formattedMessage, ...args);
        break;
      case 'info':
        console.info(formattedMessage, ...args);
        break;
      case 'warn':
        console.warn(formattedMessage, ...args);
        break;
      case 'error':
        console.error(formattedMessage, ...args);
        break;
    }
  }

  /**
   * Log debug messages (only in development)
   */
  debug(message: string, ...args: unknown[]): void {
    this.log('debug', message, ...args);
  }

  /**
   * Log info messages
   */
  info(message: string, ...args: unknown[]): void {
    this.log('info', message, ...args);
  }

  /**
   * Log warning messages
   */
  warn(message: string, ...args: unknown[]): void {
    this.log('warn', message, ...args);
  }

  /**
   * Log error messages
   */
  error(message: string, ...args: unknown[]): void {
    this.log('error', message, ...args);
  }

  /**
   * Create a child logger with a specific prefix
   */
  child(prefix: string): Logger {
    const childPrefix = this.prefix ? `${this.prefix}:${prefix}` : prefix;
    return new Logger({ prefix: childPrefix, enabled: this.enabled });
  }
}

// Create default logger instance
export const logger = new Logger({ prefix: 'Questionify' });

// Create scoped loggers for different modules
export const apiLogger = logger.child('API');
export const authLogger = logger.child('Auth');
export const generationLogger = logger.child('Generation');
export const storeLogger = logger.child('Store');

export default logger;
