/**
 * Database Configuration Module
 * 
 * Centralized database connection management with MongoDB.
 * Provides connection, disconnection, and health check utilities.
 * 
 * @example
 * ```typescript
 * import { connectDatabase, getDatabaseStatus } from '@/config/database';
 * 
 * // Initialize connection
 * await connectDatabase();
 * 
 * // Check status
 * const status = getDatabaseStatus();
 * console.log(status.isConnected);
 * ```
 */

import mongoose from 'mongoose';
import { env } from './env';
import { logger } from '../shared/utils/logger';

// ============================================
// Connection State
// ============================================

interface IDatabaseStatus {
  isConnected: boolean;
  readyState: number;
  readyStateLabel: string;
  host?: string;
  name?: string;
  connectionTime?: Date;
}

let connectionTime: Date | undefined;

// ============================================
// Connection Options
// ============================================

const getConnectionOptions = (): mongoose.ConnectOptions => {
  const baseOptions: mongoose.ConnectOptions = {
    maxPoolSize: 10,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    family: 4, // Use IPv4
    retryWrites: true,
    w: 'majority',
  };

  // Add production-specific options
  if (env.NODE_ENV === 'production') {
    return {
      ...baseOptions,
      maxPoolSize: 50,
      minPoolSize: 10,
      heartbeatFrequencyMS: 10000,
      // Enable TLS for production
      tls: true,
      tlsAllowInvalidCertificates: false,
    };
  }

  return baseOptions;
};

// ============================================
// Connection Management
// ============================================

/**
 * Establish connection to MongoDB
 * Reads MONGODB_URI from environment variables
 */
export const connectDatabase = async (): Promise<void> => {
  try {
    const options = getConnectionOptions();
    
    logger.info('🔄 Connecting to MongoDB...');
    
    await mongoose.connect(env.MONGODB_URI, options);
    
    connectionTime = new Date();
    logger.info('✅ MongoDB connected successfully');
    
    // Log connection details in development
    if (env.NODE_ENV === 'development') {
      const db = mongoose.connection;
      logger.debug(`   Host: ${db.host}`);
      logger.debug(`   Database: ${db.name}`);
      logger.debug(`   Port: ${db.port}`);
    }

    // Set up event listeners
    setupEventListeners();
    
  } catch (error) {
    logger.error('❌ MongoDB connection failed:', error as Error);
    throw error;
  }
};

/**
 * Gracefully disconnect from MongoDB
 */
export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    connectionTime = undefined;
    logger.info('🔌 MongoDB connection closed');
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error as Error);
    throw error;
  }
};

/**
 * Get current database connection status
 */
export const getDatabaseStatus = (): IDatabaseStatus => {
  const readyState = mongoose.connection.readyState;
  const stateLabels: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
    99: 'uninitialized',
  };

  return {
    isConnected: readyState === 1,
    readyState,
    readyStateLabel: stateLabels[readyState] || 'unknown',
    host: mongoose.connection.host,
    name: mongoose.connection.name,
    connectionTime,
  };
};

/**
 * Check if database is healthy and responsive
 */
export const checkDatabaseHealth = async (): Promise<{
  healthy: boolean;
  latencyMs: number;
  message: string;
}> => {
  const start = Date.now();
  
  try {
    if (mongoose.connection.readyState !== 1) {
      return {
        healthy: false,
        latencyMs: Date.now() - start,
        message: 'Database not connected',
      };
    }

    // Ping the database
    await mongoose.connection.db?.admin().ping();
    
    const latency = Date.now() - start;
    return {
      healthy: true,
      latencyMs: latency,
      message: latency > 100 ? 'Connected (slow response)' : 'Connected',
    };
  } catch (error) {
    return {
      healthy: false,
      latencyMs: Date.now() - start,
      message: (error as Error).message,
    };
  }
};

// ============================================
// Event Listeners
// ============================================

const setupEventListeners = (): void => {
  const connection = mongoose.connection;

  connection.on('error', (error) => {
    logger.error('MongoDB connection error:', error);
  });

  connection.on('disconnected', () => {
    logger.warn('⚠️ MongoDB disconnected');
    connectionTime = undefined;
  });

  connection.on('reconnected', () => {
    connectionTime = new Date();
    logger.info('🔄 MongoDB reconnected');
  });

  connection.on('reconnectFailed', () => {
    logger.error('❌ MongoDB reconnection failed after max retries');
  });

  // Graceful shutdown handlers
  const gracefulShutdown = async (signal: string) => {
    logger.info(`${signal} received, closing MongoDB connection...`);
    await disconnectDatabase();
    process.exit(0);
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
};

// ============================================
// Utility Functions
// ============================================

/**
 * Get the native MongoDB driver's Db instance
 * Useful for operations that require the native driver
 */
export const getNativeDb = (): mongoose.mongo.Db | undefined => {
  return mongoose.connection.db;
};

/**
 * Create an ObjectId from a string
 */
export const createObjectId = (id?: string): mongoose.Types.ObjectId => {
  return id ? new mongoose.Types.ObjectId(id) : new mongoose.Types.ObjectId();
};

/**
 * Check if a string is a valid ObjectId
 */
export const isValidObjectId = (id: string): boolean => {
  return mongoose.Types.ObjectId.isValid(id);
};

// ============================================
// Re-export mongoose for convenience
// ============================================

export { mongoose };
export type { ConnectOptions } from 'mongoose';
