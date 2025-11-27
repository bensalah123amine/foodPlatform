import { Request, Response } from 'express';
import { logger } from '@/infrastructure/monitoring/logger';
import { db } from '@/infrastructure/database/connection';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { config } from '@/config';

export const authController = {
  async login(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔐 [AUTH] Login attempt with data:', { email: req.body.email, phone: req.body.phone });
      
      // Trim email and phone
      const email = req.body.email?.trim() || '';
      const phone = req.body.phone?.trim() || '';
      const password = req.body.password;
      
      // Basic validation
      if (!password || (!email && !phone)) {
        console.log('❌ [AUTH] Login failed - missing credentials');
        res.status(400).json({
          success: false,
          message: 'Email/phone and password are required'
        });
        return;
      }

      // Find user in database
      let userQuery = '';
      let queryParams: any[] = [];
      
      if (email) {
        userQuery = 'SELECT * FROM food_delivery.users WHERE email = $1 AND deleted_at IS NULL';
        queryParams = [email];
      } else if (phone) {
        userQuery = 'SELECT * FROM food_delivery.users WHERE phone = $1 AND deleted_at IS NULL';
        queryParams = [phone];
      }
      
      const userResult = await db.query(userQuery, queryParams);
      
      if (userResult.rows.length === 0) {
        console.log('❌ [AUTH] User not found:', email || phone);
        res.status(401).json({
          success: false,
          message: 'Invalid email/phone or password'
        });
        return;
      }
      
      const user = userResult.rows[0];
      
      // Check if user is active
      if (!user.is_active) {
        console.log('❌ [AUTH] User account is inactive:', user.id);
        res.status(401).json({
          success: false,
          message: 'Account is inactive'
        });
        return;
      }
      
      // Verify password
      console.log('🔍 [AUTH] Comparing password...');
      console.log('🔍 [AUTH] Password hash length:', user.password_hash?.length);
      console.log('🔍 [AUTH] Password hash:', user.password_hash);
      
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      
      console.log('🔍 [AUTH] Password valid:', isValidPassword);
      
      if (!isValidPassword) {
        console.log('❌ [AUTH] Invalid password for user:', user.id);
        res.status(401).json({
          success: false,
          message: 'Invalid email/phone or password'
        });
        return;
      }
      
      // Generate JWT tokens
      const tokenPayload = {
        userId: user.id.toString(),
        email: user.email,
        phone: user.phone,
        role: user.role
      };
      
      const accessToken = jwt.sign(tokenPayload, String(config.jwt.secret), {
        expiresIn: config.jwt.expiresIn
      } as jwt.SignOptions);
      
      const refreshToken = jwt.sign(tokenPayload, String(config.jwt.refreshSecret), {
        expiresIn: config.jwt.refreshExpiresIn
      } as jwt.SignOptions);
      
      // Return user data without password
      const { password_hash, ...userWithoutPassword } = user;
      
      console.log('✅ [AUTH] Login successful for user:', user.id);
      
      // Split full_name into firstName and lastName
      const nameParts = (user.full_name || '').split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      
      res.json({
        success: true,
        message: 'Login successful',
        user: {
          id: user.id.toString(),
          email: user.email,
          phone: user.phone,
          firstName: firstName,
          lastName: lastName,
          avatar: user.profile_image || null,
          isVerified: user.is_verified || false,
          createdAt: user.created_at,
          updatedAt: user.updated_at
        },
        accessToken,
        refreshToken
      });
    } catch (error) {
      console.error('❌ [AUTH] Login error:', error);
      logger.error('Error during login:', error);
      res.status(500).json({
        success: false,
        message: 'Login failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, phone, password, full_name } = req.body;
      
      // Basic validation
      if (!password || (!email && !phone) || !full_name) {
        res.status(400).json({
          success: false,
          message: 'Email/phone, password, and full name are required'
        });
        return;
      }

      // Mock registration response - replace with actual auth service
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          user: {
            id: Date.now(),
            email: email || phone,
            phone: phone || email,
            full_name,
            role: 'user',
            is_verified: false
          },
          token: 'mock-jwt-token',
          refreshToken: 'mock-refresh-token'
        }
      });
    } catch (error) {
      logger.error('Error during registration:', error);
      res.status(500).json({
        success: false,
        message: 'Registration failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        res.status(400).json({
          success: false,
          message: 'Refresh token is required'
        });
        return;
      }

      // Mock refresh token response - replace with actual auth service
      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: {
          token: 'new-mock-jwt-token',
          refreshToken: 'new-mock-refresh-token'
        }
      });
    } catch (error) {
      logger.error('Error refreshing token:', error);
      res.status(500).json({
        success: false,
        message: 'Token refresh failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async logout(req: Request, res: Response): Promise<void> {
    try {
      // Mock logout response - replace with actual auth service
      res.json({
        success: true,
        message: 'Logout successful'
      });
    } catch (error) {
      logger.error('Error during logout:', error);
      res.status(500).json({
        success: false,
        message: 'Logout failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async verifyEmail(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.body;
      
      if (!token) {
        res.status(400).json({
          success: false,
          message: 'Verification token is required'
        });
        return;
      }

      // Mock email verification response - replace with actual auth service
      res.json({
        success: true,
        message: 'Email verified successfully',
        data: {
          user: {
            id: 1,
            email: 'user@example.com',
            is_verified: true
          }
        }
      });
    } catch (error) {
      logger.error('Error verifying email:', error);
      res.status(500).json({
        success: false,
        message: 'Email verification failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async verifyPhone(req: Request, res: Response): Promise<void> {
    try {
      const { phone, otp } = req.body;
      
      if (!phone || !otp) {
        res.status(400).json({
          success: false,
          message: 'Phone number and OTP are required'
        });
        return;
      }

      // Mock phone verification response - replace with actual auth service
      res.json({
        success: true,
        message: 'Phone verified successfully',
        data: {
          user: {
            id: 1,
            phone,
            is_phone_verified: true
          }
        }
      });
    } catch (error) {
      logger.error('Error verifying phone:', error);
      res.status(500).json({
        success: false,
        message: 'Phone verification failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const { email, phone } = req.body;
      
      if (!email && !phone) {
        res.status(400).json({
          success: false,
          message: 'Email or phone number is required'
        });
        return;
      }

      // Mock forgot password response - replace with actual auth service
      res.json({
        success: true,
        message: 'Password reset instructions sent',
        data: {
          resetToken: 'mock-reset-token',
          expiresIn: '1 hour'
        }
      });
    } catch (error) {
      logger.error('Error processing forgot password:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process forgot password request',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, newPassword } = req.body;
      
      if (!token || !newPassword) {
        res.status(400).json({
          success: false,
          message: 'Reset token and new password are required'
        });
        return;
      }

      // Mock password reset response - replace with actual auth service
      res.json({
        success: true,
        message: 'Password reset successfully',
        data: {
          user: {
            id: 1,
            email: 'user@example.com'
          }
        }
      });
    } catch (error) {
      logger.error('Error resetting password:', error);
      res.status(500).json({
        success: false,
        message: 'Password reset failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async resendOtp(req: Request, res: Response): Promise<void> {
    try {
      const { email, phone } = req.body;
      
      if (!email && !phone) {
        res.status(400).json({
          success: false,
          message: 'Email or phone number is required'
        });
        return;
      }

      // Mock resend OTP response - replace with actual auth service
      res.json({
        success: true,
        message: 'OTP sent successfully',
        data: {
          otp: '123456', // In real implementation, don't send OTP in response
          expiresIn: '5 minutes'
        }
      });
    } catch (error) {
      logger.error('Error resending OTP:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to resend OTP',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        res.status(400).json({
          success: false,
          message: 'Current password and new password are required'
        });
        return;
      }

      // Mock change password response - replace with actual auth service
      res.json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      logger.error('Error changing password:', error);
      res.status(500).json({
        success: false,
        message: 'Password change failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getProfile(req: Request, res: Response): Promise<void> {
    try {
      // Mock profile response - replace with actual auth service
      res.json({
        success: true,
        message: 'Profile retrieved successfully',
        data: {
          user: {
            id: req.user?.id || 1,
            email: req.user?.email || 'user@example.com',
            full_name: 'Test User',
            role: req.user?.role || 'user',
            is_verified: true,
            created_at: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Error getting profile:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get profile',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const { full_name, phone } = req.body;
      
      // Mock profile update response - replace with actual auth service
      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: {
            id: req.user?.id || 1,
            email: req.user?.email || 'user@example.com',
            full_name: full_name || 'Updated User',
            phone: phone || req.user?.email,
            role: req.user?.role || 'user',
            updated_at: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Error updating profile:', error);
      res.status(500).json({
        success: false,
        message: 'Profile update failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getAllUsers(req: Request, res: Response): Promise<void> {
    try {
      // Mock get all users response - replace with actual auth service
      res.json({
        success: true,
        message: 'Users retrieved successfully',
        data: {
          users: [
            {
              id: 1,
              email: 'user1@example.com',
              full_name: 'User One',
              role: 'user',
              is_verified: true,
              created_at: new Date().toISOString()
            },
            {
              id: 2,
              email: 'user2@example.com',
              full_name: 'User Two',
              role: 'user',
              is_verified: false,
              created_at: new Date().toISOString()
            }
          ],
          total: 2,
          page: 1,
          limit: 10
        }
      });
    } catch (error) {
      logger.error('Error getting all users:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get users',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async updateUserStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      if (!id || !status) {
        res.status(400).json({
          success: false,
          message: 'User ID and status are required'
        });
        return;
      }

      // Mock update user status response - replace with actual auth service
      res.json({
        success: true,
        message: 'User status updated successfully',
        data: {
          user: {
            id: parseInt(id),
            email: 'user@example.com',
            full_name: 'Test User',
            role: 'user',
            status,
            updated_at: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      logger.error('Error updating user status:', error);
      res.status(500).json({
        success: false,
        message: 'User status update failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
};