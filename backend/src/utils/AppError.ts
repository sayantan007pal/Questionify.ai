/**
 * Custom Application Error Class
 * Extends Error with HTTP status codes and operational flags
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code?: string;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    code?: string
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.code = code;

    // Maintain proper stack trace
    Error.captureStackTrace(this, this.constructor);

    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(message: string, code?: string): AppError {
    return new AppError(message, 400, true, code);
  }

  static unauthorized(message: string = 'Unauthorized', code?: string): AppError {
    return new AppError(message, 401, true, code);
  }

  static forbidden(message: string = 'Forbidden', code?: string): AppError {
    return new AppError(message, 403, true, code);
  }

  static notFound(message: string = 'Resource not found', code?: string): AppError {
    return new AppError(message, 404, true, code);
  }

  static conflict(message: string, code?: string): AppError {
    return new AppError(message, 409, true, code);
  }

  static tooManyRequests(message: string = 'Too many requests', code?: string): AppError {
    return new AppError(message, 429, true, code);
  }

  static internal(message: string = 'Internal server error', code?: string): AppError {
    return new AppError(message, 500, false, code);
  }

  static serviceUnavailable(message: string = 'Service unavailable', code?: string): AppError {
    return new AppError(message, 503, true, code);
  }
}

/** Trying again cannot help. Workers close the question or request at once instead of redelivering its message. */
export class NonRetryableError extends AppError {
  constructor(message: string, statusCode: number = 500) {
    super(message, statusCode);
    Object.setPrototypeOf(this, NonRetryableError.prototype); // AppError's constructor sets its own
  }
}

export default AppError;
