/**
 * Auth Module - Service
 * Handles authentication business logic
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { BaseService } from '../../core/base';
import { UserModel } from '../../infrastructure/database';
import { env } from '../../config';
import type { IAuthTokens, IUserProfile } from '@shared';
import { UserStatus } from '@shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyUser = any;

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

    // Create user with profile structure matching the User model
    const user = await UserModel.create({
      email: data.email.toLowerCase(),
      passwordHash: hashedPassword,
      profile: {
        name: `${data.firstName} ${data.lastName}`,
      },
      subscription: {
        plan: 'free',
        status: 'active',
      },
    }) as AnyUser;

    // Generate tokens
    const tokens = this.generateTokens(user._id.toString());

    this.logInfo('User registered successfully', { userId: user._id });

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
    const user = await UserModel.findOne({ email: email.toLowerCase() }).select('+passwordHash') as AnyUser;
    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Check user subscription status
    if (user.subscription?.status !== 'active') {
      throw new Error('Account is not active');
    }

    // Generate tokens
    const tokens = this.generateTokens(user._id.toString());

    this.logInfo('User logged in successfully', { userId: user._id });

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
      const user = await UserModel.findById(decoded.userId) as AnyUser;
      if (!user || user.subscription?.status !== 'active') {
        throw new Error('Invalid refresh token');
      }

      return this.generateTokens(user._id.toString());
    } catch {
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Generate JWT tokens
   */
  private generateTokens(userId: string): IAuthTokens {
    const accessToken = jwt.sign({ userId }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });

    const refreshToken = jwt.sign({ userId }, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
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
  private toUserProfile(user: AnyUser): IUserProfile {
    const name = user.profile?.name || user.email.split('@')[0];
    const nameParts = name.split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    return {
      id: user._id.toString(),
      email: user.email,
      firstName,
      lastName,
      role: 'interviewer' as any,
      avatarUrl: undefined,
      fullName: name,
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

