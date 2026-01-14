/**
 * Questionify Backend API
 * Express.js Application Entry Point
 */

import express, { type Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { env } from './config';
import { connectDatabase } from './infrastructure/database';
import { logger, morganStream } from './shared/utils/logger';
import { errorHandler, notFoundHandler } from './shared/middleware';
import { API_ROUTES, type IHealthCheckResponse } from '@questionify/shared';

// Import routes
import { authRoutes } from './modules/auth';
import { evaluationRoutes } from './modules/evaluation';

/**
 * Create and configure Express application
 */
const createApp = (): Application => {
  const app = express();

  // Security middleware
  app.use(helmet());
  app.use(cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }));

  // Rate limiting
  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX_REQUESTS,
      message: { success: false, error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests' } },
    })
  );

  // Body parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Compression
  app.use(compression());

  // Logging
  app.use(morgan(env.LOG_FORMAT, { stream: morganStream }));

  // Health check endpoint
  app.get(API_ROUTES.HEALTH, (_req, res) => {
    const healthResponse: IHealthCheckResponse = {
      status: 'healthy',
      version: '1.0.0',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
      },
    };
    res.json(healthResponse);
  });

  // API Routes
  app.use(`${env.API_PREFIX}/auth`, authRoutes);
  app.use(`${env.API_PREFIX}/evaluations`, evaluationRoutes);

  // TODO: Add more routes as modules are created
  // app.use(`${env.API_PREFIX}/users`, userRoutes);
  // app.use(`${env.API_PREFIX}/questions`, questionRoutes);
  // app.use(`${env.API_PREFIX}/interviews`, interviewRoutes);
  // app.use(`${env.API_PREFIX}/rubrics`, rubricRoutes);

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

/**
 * Start the server
 */
const startServer = async (): Promise<void> => {
  try {
    // Connect to database
    await connectDatabase();

    // Create and start app
    const app = createApp();

    app.listen(env.PORT, () => {
      logger.info(`🚀 Server is running on http://${env.HOST}:${env.PORT}`);
      logger.info(`📚 API available at http://${env.HOST}:${env.PORT}${env.API_PREFIX}`);
      logger.info(`🏥 Health check at http://${env.HOST}:${env.PORT}/health`);
      logger.info(`🌍 Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error as Error);
    process.exit(1);
  }
};

// Start the server
startServer();

export { createApp };
