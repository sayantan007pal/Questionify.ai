import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';
import { AppError } from '../utils/AppError';
import logger from '../config/logger';

/**
 * Validation middleware factory
 * Runs validation chains and returns errors if any
 */
export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Run all validations
    await Promise.all(validations.map(validation => validation.run(req)));

    // Check for errors
    const errors = validationResult(req);
    
    if (errors.isEmpty()) {
      return next();
    }

    // Format errors
    const formattedErrors = errors.array().map(err => {
      if (err.type === 'field') {
        return {
          field: err.path,
          message: err.msg,
        };
      }
      return { message: err.msg };
    });

    logger.debug(`Validation failed: ${formattedErrors.map(e => e.field || 'unknown').join(', ')}`);

    // Return validation error
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors,
    });
  };
};

/**
 * Require specific fields in request body
 */
export const requireFields = (fields: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const missing = fields.filter(field => !(field in req.body));
    
    if (missing.length > 0) {
      logger.debug(`Missing required fields: ${missing.join(', ')}`);
      next(AppError.badRequest(`Missing required fields: ${missing.join(', ')}`));
      return;
    }
    
    next();
  };
};

/**
 * Sanitize request body by removing undefined/null values
 */
export const sanitizeBody = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (req.body && typeof req.body === 'object') {
    const sanitized: Record<string, unknown> = {};
    
    for (const [key, value] of Object.entries(req.body)) {
      if (value !== undefined && value !== null) {
        sanitized[key] = typeof value === 'string' ? value.trim() : value;
      }
    }
    
    req.body = sanitized;
  }
  
  next();
};

export default validate;
