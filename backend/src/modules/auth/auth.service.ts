/**
 * Auth Module - Service
 * Handles authentication business logic
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { BaseService } from '../../core/base';
import { UserModel } from '../../infrastructure/database';
import { env } from '../../config';
import type { IAuthTokens, IUserProfile } from '@questionify/shared';
import { UserStatus } from '@questionify/shared';

export class AuthService extends BaseService {
  constructor() {
    super('AuthService');
  }

  /**
   * Register a new user
   */
  async register(data: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
  }): Promise<{ user: IUserProfile; tokens: IAuthTokens }> {
    // Check if user exists
    const existingUser = await UserModel.findOne({ email: data.email.toLowerCase() });
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 12);

    // Create user
    const user = await UserModel.create({
      ...data,
      email: data.email.toLowerCase(),
      password: hashedPassword,
      status: UserStatus.ACTIVE,
    });

    // Generate tokens
    const tokens = this.generateTokens(user.id);

    this.logInfo('User registered successfully', { userId: user.id });

    return {
      user: this.toUserProfile(user),
      tokens,
    };
  }

  /**
   * Login user
   */
  async login(email: string, password: string): Promise<{ user: IUserProfile; tokens: IAuthTokens }> {
    // Find user with password
    const user = await UserModel.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Check user status
    if (user.status !== UserStatus.ACTIVE) {
      throw new Error('Account is not active');
    }

    // Generate tokens
    const tokens = this.generateTokens(user.id);

    this.logInfo('User logged in successfully', { userId: user.id });

    return {
      user: this.toUserProfile(user),
      tokens,
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<IAuthTokens> {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { userId: string };
      
      // Verify user still exists
      const user = await UserModel.findById(decoded.userId);
      if (!user || user.status !== UserStatus.ACTIVE) {
        throw new Error('Invalid refresh token');
      }

      return this.generateTokens(user.id);
    } catch {
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Generate JWT tokens
   */
  private generateTokens(userId: string): IAuthTokens {
    const accessToken = jwt.sign({ userId }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN,
    });

    const refreshToken = jwt.sign({ userId }, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    });

    // Parse expires in to seconds
    const expiresIn = this.parseExpiresIn(env.JWT_EXPIRES_IN);

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  /**
   * Convert user document to profile
   */
  private toUserProfile(user: InstanceType<typeof UserModel>): IUserProfile {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      avatarUrl: user.avatarUrl,
      fullName: `${user.firstName} ${user.lastName}`,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  /**
   * Parse expires in string to seconds
   */
  private parseExpiresIn(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) return 3600; // default 1 hour

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 3600;
      case 'd': return value * 86400;
      default: return 3600;
    }
  }
}

export const authService = new AuthService();
