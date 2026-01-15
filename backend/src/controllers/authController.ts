import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models';
import { generateToken, asyncHandler } from '../middleware';
import { AppError } from '../utils';
import logger from '../config/logger';

/**
 * Register a new user
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, name, password } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw AppError.conflict('Email already registered');
  }

  // Create user with hashed password
  const user = new User({
    email: email.toLowerCase(),
    name,
    passwordHash: password, // Will be hashed by pre-save hook
  });

  await user.save();

  // Generate token
  const token = generateToken(user);

  logger.info(`New user registered: ${email}`);

  res.status(201).json({
    success: true,
    data: {
      user: user.toSafeObject(),
      token,
    },
    message: 'Registration successful',
  });
});

/**
 * Login user
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Find user with password
  const user = await User.findByEmail(email);
  if (!user) {
    throw AppError.unauthorized('Invalid email or password');
  }

  // Check password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    logger.warn(`Failed login attempt for email: ${email}`);
    throw AppError.unauthorized('Invalid email or password');
  }

  // Generate token
  const token = generateToken(user);

  logger.info(`User logged in: ${email}`);

  res.json({
    success: true,
    data: {
      user: user.toSafeObject(),
      token,
    },
    message: 'Login successful',
  });
});

/**
 * Get current user
 * GET /api/auth/me
 */
export const getMe = asyncHandler(async (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      user: req.user?.toSafeObject(),
    },
  });
});

/**
 * Logout user (client-side token removal)
 * POST /api/auth/logout
 */
export const logout = asyncHandler(async (req: Request, res: Response) => {
  // In a stateless JWT system, logout is handled client-side
  // This endpoint is here for future session invalidation if needed
  
  logger.info(`User logged out: ${req.user?.email}`);

  res.json({
    success: true,
    message: 'Logout successful',
  });
});

/**
 * Update password
 * PUT /api/auth/password
 */
export const updatePassword = asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;

  // Get user with password
  const user = await User.findById(req.userId).select('+passwordHash');
  if (!user) {
    throw AppError.notFound('User not found');
  }

  // Verify current password
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw AppError.unauthorized('Current password is incorrect');
  }

  // Update password
  user.passwordHash = newPassword; // Will be hashed by pre-save hook
  await user.save();

  logger.info(`Password updated for user: ${user.email}`);

  // Generate new token
  const token = generateToken(user);

  res.json({
    success: true,
    data: { token },
    message: 'Password updated successfully',
  });
});
