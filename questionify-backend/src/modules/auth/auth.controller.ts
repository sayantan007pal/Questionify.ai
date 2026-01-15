/**
 * Auth Module - Controller
 * Handles HTTP request/response for authentication
 */

import type { Request, Response } from 'express';
import { BaseController } from '../../core/base';
import { authService } from './auth.service';
import { loginSchema, registerSchema } from '@shared';
import { HttpStatus } from '@shared';

export class AuthController extends BaseController {
  /**
   * Register new user
   * POST /auth/register
   */
  register = this.asyncHandler(async (req: Request, res: Response) => {
    const validation = registerSchema.safeParse(req.body);
    
    if (!validation.success) {
      return this.sendBadRequest(res, 'Validation failed', validation.error.flatten().fieldErrors);
    }

    const { confirmPassword: _, ...userData } = validation.data;
    const result = await authService.register(userData as { email: string; firstName: string; lastName: string; password: string });

    return this.sendCreated(res, result, 'User registered successfully');
  });

  /**
   * Login user
   * POST /auth/login
   */
  login = this.asyncHandler(async (req: Request, res: Response) => {
    const validation = loginSchema.safeParse(req.body);
    
    if (!validation.success) {
      return this.sendBadRequest(res, 'Validation failed', validation.error.flatten().fieldErrors);
    }

    const { email, password } = validation.data;
    const result = await authService.login(email, password);

    return this.sendSuccess(res, result, 'Login successful');
  });

  /**
   * Logout user
   * POST /auth/logout
   */
  logout = this.asyncHandler(async (_req: Request, res: Response) => {
    // In a stateless JWT system, logout is handled client-side
    // You might want to add token blacklisting for enhanced security
    return this.sendSuccess(res, null, 'Logout successful');
  });

  /**
   * Refresh access token
   * POST /auth/refresh
   */
  refreshToken = this.asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return this.sendBadRequest(res, 'Refresh token is required');
    }

    const tokens = await authService.refreshToken(refreshToken);

    return this.sendSuccess(res, { tokens }, 'Token refreshed successfully');
  });

  /**
   * Request password reset
   * POST /auth/forgot-password
   */
  forgotPassword = this.asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;

    if (!email) {
      return this.sendBadRequest(res, 'Email is required');
    }

    // TODO: Implement password reset email
    // For now, just return success to prevent email enumeration
    return this.sendSuccess(
      res,
      null,
      'If an account exists with this email, a password reset link will be sent'
    );
  });

  /**
   * Reset password with token
   * POST /auth/reset-password
   */
  resetPassword = this.asyncHandler(async (req: Request, res: Response) => {
    const { token, password, confirmPassword } = req.body;

    if (!token || !password || !confirmPassword) {
      return this.sendBadRequest(res, 'Token, password, and confirmPassword are required');
    }

    if (password !== confirmPassword) {
      return this.sendBadRequest(res, 'Passwords do not match');
    }

    // TODO: Implement password reset logic
    return this.sendSuccess(res, null, 'Password reset successfully', HttpStatus.OK);
  });
}
