import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';
import { User, IUserDocument } from '../models';
import config from '../config';
import logger from '../config/logger';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: IUserDocument;
      userId?: string;
    }
  }
}

interface JWTPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

/**
 * Authentication middleware
 * Verifies JWT token and attaches user to request
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.debug('Authentication failed: No token provided');
      throw AppError.unauthorized('No token provided');
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    let decoded: JWTPayload;
    try {
      decoded = jwt.verify(token, config.auth.jwtSecret) as JWTPayload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        logger.debug('Authentication failed: Token expired');
        throw AppError.unauthorized('Token expired');
      }
      if (error instanceof jwt.JsonWebTokenError) {
        logger.debug('Authentication failed: Invalid token');
        throw AppError.unauthorized('Invalid token');
      }
      throw error;
    }

    // Get user from database
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      logger.warn(`Authentication failed: User not found for ID ${decoded.userId}`);
      throw AppError.unauthorized('User not found');
    }

    // Attach user to request
    req.user = user;
    req.userId = user._id.toString();

    logger.debug(`User authenticated: ${user.email}`);

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional authentication middleware
 * Attaches user if token is valid, but doesn't require it
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = jwt.verify(token, config.auth.jwtSecret) as JWTPayload;
      const user = await User.findById(decoded.userId);
      
      if (user) {
        req.user = user;
        req.userId = user._id.toString();
      }
    } catch (error) {
      // Silently ignore invalid tokens for optional auth
      logger.debug('Optional auth: Invalid token ignored');
    }

    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Generate JWT token for user
 */
export const generateToken = (user: IUserDocument): string => {
  const payload: Omit<JWTPayload, 'iat' | 'exp'> = {
    userId: user._id.toString(),
    email: user.email,
  };

  return jwt.sign(payload, config.auth.jwtSecret, {
    expiresIn: config.auth.jwtExpiresIn as jwt.SignOptions['expiresIn'], // e.g. '7d', checked by jsonwebtoken at sign time
  });
};

/**
 * Verify and decode a JWT token
 */
export const verifyToken = (token: string): JWTPayload => {
  return jwt.verify(token, config.auth.jwtSecret) as JWTPayload;
};

export default authenticate;
