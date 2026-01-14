/**
 * Auth Module - Routes
 */

import { Router } from 'express';
import { AuthController } from './auth.controller';

const router = Router();
const authController = new AuthController();

// POST /auth/register - Register new user
router.post('/register', authController.register);

// POST /auth/login - Login user
router.post('/login', authController.login);

// POST /auth/logout - Logout user
router.post('/logout', authController.logout);

// POST /auth/refresh - Refresh access token
router.post('/refresh', authController.refreshToken);

// POST /auth/forgot-password - Request password reset
router.post('/forgot-password', authController.forgotPassword);

// POST /auth/reset-password - Reset password with token
router.post('/reset-password', authController.resetPassword);

export const authRoutes = router;
