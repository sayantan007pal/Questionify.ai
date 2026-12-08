import { Request, Response } from 'express';
import { getQueueProvider } from '../providers/cloud';
import config from '../config';
import logger from '../config/logger';
import mongoose from 'mongoose';

/**
 * Monitoring Controller
 * Health checks, metrics, and monitoring endpoints
 */

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  uptime: number;
  timestamp: string;
  components: {
    database: ComponentHealth;
    queue: ComponentHealth;
  };
}

interface ComponentHealth {
  status: 'up' | 'down' | 'unknown';
  latency?: number;
  message?: string;
}

const startTime = Date.now();

/**
 * Get comprehensive health status
 * GET /api/health/full
 */
export const getFullHealth = async (req: Request, res: Response): Promise<void> => {
  const health: HealthStatus = {
    status: 'healthy',
    version: process.env.npm_package_version || '1.0.0',
    uptime: Math.floor((Date.now() - startTime) / 1000),
    timestamp: new Date().toISOString(),
    components: {
      database: await checkDatabaseHealth(),
      queue: await checkQueueHealth(),
    },
  };

  // Determine overall status
  const componentStatuses = [
    health.components.database.status,
    health.components.queue.status,
  ];

  if (componentStatuses.includes('down')) {
    health.status = 'unhealthy';
  } else if (componentStatuses.includes('unknown')) {
    health.status = 'degraded';
  }

  logger.debug(`Health check completed: ${health.status}`);

  const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503;
  res.status(statusCode).json(health);
};

/**
 * Check database health
 */
async function checkDatabaseHealth(): Promise<ComponentHealth> {
  try {
    const start = Date.now();
    await mongoose.connection.db?.admin().ping();
    const latency = Date.now() - start;
    
    return {
      status: 'up',
      latency,
    };
  } catch (error) {
    logger.warn('Database health check failed:', error);
    return {
      status: 'down',
      message: error instanceof Error ? error.message : 'Database connection failed',
    };
  }
}

/**
 * Check queue health
 */
async function checkQueueHealth(): Promise<ComponentHealth> {
  try {
    // Just check if queue provider is available
    const queue = getQueueProvider();
    return {
      status: 'up',
    };
  } catch (error) {
    return {
      status: 'down',
      message: 'Queue provider not available',
    };
  }
}

/**
 * Get process metrics
 * GET /api/health/metrics
 * Agents run in separate worker processes, so their state is not visible here.
 */
export const getMetrics = async (req: Request, res: Response): Promise<void> => {
  try {
    const metrics = {
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - startTime) / 1000),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
    };

    res.json({
      success: true,
      data: metrics,
    });
  } catch (error) {
    logger.error('Failed to get metrics:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get metrics',
    });
  }
};

/**
 * Get configuration (non-sensitive)
 * GET /api/health/config
 */
export const getConfig = async (req: Request, res: Response): Promise<void> => {
  const publicConfig = {
    environment: config.nodeEnv,
    version: process.env.npm_package_version || '1.0.0',
    agents: {
      judgeQualityThreshold: config.agents.judgeQualityThreshold,
      maxRegenerationAttempts: config.agents.maxRegenerationAttempts,
      frontendPollInterval: config.agents.frontendPollInterval,
    },
    llm: {
      provider: config.llm.provider,
    },
    search: {
      provider: config.search.provider,
    },
    queues: {
      researchConfigured: !!config.queue.researchQueueUrl,
      questionGenConfigured: !!config.queue.questionGenQueueUrl,
      judgeConfigured: !!config.queue.judgeQueueUrl,
      feedbackConfigured: !!config.queue.feedbackQueueUrl,
      approvalConfigured: !!config.queue.approvalQueueUrl,
    },
  };

  res.json({
    success: true,
    data: publicConfig,
  });
};

export default {
  getFullHealth,
  getMetrics,
  getConfig,
};
