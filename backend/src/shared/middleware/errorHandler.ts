/**
 * Error Handler Middleware
 */

import type { Request, Response, NextFunction } from 'express';
import { HttpStatus, ErrorCode } from '@questionify/shared';
import type { IApiResponse } from '@questionify/shared';
import { env } from '../../config';
import { logger } from '../utils/logger';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  isOperational?: boolean;
}

/**
 * Global error handler middleware
 */
export const errorHandler = (
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  const statusCode = err.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;
  const code = err.code || ErrorCode.INTERNAL_ERROR;

  // Log error
  logger.error('Error occurred', {
    message: err.message,
    code,
    statusCode,
    stack: err.stack,
  });

  const response: IApiResponse = {
    success: false,
    error: {
      code,
      message: err.message || 'An unexpected error occurred',
      ...(env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  };

  return res.status(statusCode).json(response);
};

/**
 * Not found handler
 */
export const notFoundHandler = (req: Request, res: Response): Response => {
  const response: IApiResponse = {
    success: false,
    error: {
      code: ErrorCode.NOT_FOUND,
      message: `Route ${req.method} ${req.path} not found`,
    },
  };

  return res.status(HttpStatus.NOT_FOUND).json(response);
};

/**
 * Create an operational error
 */
export const createError = (
  message: string,
  statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR,
  code: string = ErrorCode.INTERNAL_ERROR
): AppError => {
  const error = new Error(message) as AppError;
  error.statusCode = statusCode;
  error.code = code;
  error.isOperational = true;
  return error;
};
