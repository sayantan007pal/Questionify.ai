/**
 * Base Controller
 * Provides common controller functionality following DRY principle
 */

import type { Request, Response, NextFunction } from 'express';
import { HttpStatus, ErrorCode } from '@questionify/shared';
import type { IApiResponse, IApiError } from '@questionify/shared';

export abstract class BaseController {
  /**
   * Send a successful response
   */
  protected sendSuccess<T>(
    res: Response,
    data: T,
    message?: string,
    statusCode: number = HttpStatus.OK
  ): Response {
    const response: IApiResponse<T> = {
      success: true,
      data,
      message,
    };
    return res.status(statusCode).json(response);
  }

  /**
   * Send a created response
   */
  protected sendCreated<T>(res: Response, data: T, message?: string): Response {
    return this.sendSuccess(res, data, message, HttpStatus.CREATED);
  }

  /**
   * Send a no content response
   */
  protected sendNoContent(res: Response): Response {
    return res.status(HttpStatus.NO_CONTENT).send();
  }

  /**
   * Send an error response
   */
  protected sendError(
    res: Response,
    error: IApiError,
    statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR
  ): Response {
    const response: IApiResponse = {
      success: false,
      error,
    };
    return res.status(statusCode).json(response);
  }

  /**
   * Send a bad request error
   */
  protected sendBadRequest(res: Response, message: string, details?: Record<string, unknown>): Response {
    return this.sendError(
      res,
      {
        code: ErrorCode.VALIDATION_ERROR,
        message,
        details,
      },
      HttpStatus.BAD_REQUEST
    );
  }

  /**
   * Send a not found error
   */
  protected sendNotFound(res: Response, resource: string = 'Resource'): Response {
    return this.sendError(
      res,
      {
        code: ErrorCode.NOT_FOUND,
        message: `${resource} not found`,
      },
      HttpStatus.NOT_FOUND
    );
  }

  /**
   * Send an unauthorized error
   */
  protected sendUnauthorized(res: Response, message: string = 'Unauthorized'): Response {
    return this.sendError(
      res,
      {
        code: ErrorCode.UNAUTHORIZED,
        message,
      },
      HttpStatus.UNAUTHORIZED
    );
  }

  /**
   * Wrap async route handlers to catch errors
   */
  protected asyncHandler(
    fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
  ) {
    return (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }
}
