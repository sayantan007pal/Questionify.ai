/**
 * Worker Entry Point
 * Run separately from the main API server to process queue jobs
 * 
 * Usage: npm run worker
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import config from './config';
import logger from './config/logger';
import { generationWorker } from './workers';

async function startWorker(): Promise<void> {
  try {
    // Connect to MongoDB
    logger.info('Connecting to MongoDB...');
    await mongoose.connect(config.database.uri);
    logger.info('Connected to MongoDB');

    // Handle graceful shutdown
    const shutdown = async () => {
      logger.info('Shutting down worker...');
      generationWorker.stop();
      await mongoose.disconnect();
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

    // Start the worker
    logger.info('Starting generation worker...');
    await generationWorker.start();
  } catch (error) {
    logger.error('Failed to start worker:', error);
    process.exit(1);
  }
}

startWorker();
