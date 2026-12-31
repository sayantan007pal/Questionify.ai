import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import logger from '../config/logger';
import config from '../config';

/**
 * Error response interface
 */
interface ErrorResponse {
  success: false;
  message: string;
  error?: string;
  code?: string;
  stack?: string;
}

/**
 * Global error handling middleware
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction // Express only treats 4-argument middleware as an error handler
): void => {
  // Default values
  let statusCode = 500;
  let message = 'Internal Server Error';
  let code: string | undefined;
  let isOperational = false;

  // Handle AppError instances
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;
    isOperational = err.isOperational;
  } else if (err.name === 'ValidationError') {
    // Mongoose validation error
    statusCode = 400;
    message = err.message;
    isOperational = true;
  } else if (err.name === 'CastError') {
    // Mongoose cast error (invalid ObjectId)
    statusCode = 400;
    message = 'Invalid ID format';
    isOperational = true;
  } else if ((err as NodeJS.ErrnoException).code === 'ECONNREFUSED') {
    // Database connection error
    statusCode = 503;
    message = 'Service temporarily unavailable';
    isOperational = true;
  }

  // Log error
  if (!isOperational || statusCode >= 500) {
    logger.error(`[${statusCode}] ${message}`, {
      error: err.message,
      stack: err.stack,
      path: req.path,
      method: req.method,
    });
  } else {
    logger.warn(`[${statusCode}] ${message}`, {
      path: req.path,
      method: req.method,
    });
  }

  // Build response
  const response: ErrorResponse = {
    success: false,
    message,
  };

  if (code) {
    response.code = code;
  }

  // Include stack trace in development
  if (config.isDevelopment) {
    response.stack = err.stack;
    response.error = err.message;
  }

  // The chat answer had already started, so the error goes out as its last event
  if (res.headersSent && res.get('Content-Type')?.startsWith('text/event-stream')) {
    res.end(`data: ${JSON.stringify(response)}\n\n`);
    return;
  }

  res.status(statusCode).json(response);
};

/**
 * Not found handler for undefined routes
 */
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  next(AppError.notFound(`Route ${req.originalUrl} not found`));
};

/**
 * Async handler wrapper to catch errors in async route handlers
 */
export const asyncHandler = <T>(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export default errorHandler;
