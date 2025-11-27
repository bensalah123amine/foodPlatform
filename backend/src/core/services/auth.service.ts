import { db } from '@/infrastructure/database/connection';
import { redisClient } from '@/infrastructure/cache/redis.client';
import { emailService } from './email.service';
import { smsService } from './sms.service';
import { 
  generateToken, 
  generateRefreshToken, 
  verifyRefreshToken, 
  hashPassword, 
  comparePassword, 
  generateOTP 
} from '@/shared/utils';
import { User, UserRole } from '@/shared/types';
import { AuthenticationError, NotFoundError, ConflictError } from '@/shared/errors';
import { config } from '@/config';

export class AuthService {
  async register(userData: any): Promise<User> {
    const { email, phone, password, full_name, country_code, city_id, date_of_birth } = userData;

    // Hash password
    const password_hash = await hashPassword(password);

    // Create user
    const result = await db.query(
      `INSERT INTO users (email, phone, password_hash, full_name, country_code, city_id, date_of_birth)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, email, phone, full_name, role, is_active, is_verified, created_at, updated_at`,
      [email, phone, password_hash, full_name, country_code, city_id, date_of_birth]
    );

    const user = result.rows[0];

    // Send verification email if email provided
    if (email) {
      await this.sendEmailVerification(user.id, email);
    }

    // Send OTP for phone verification
    await this.sendPhoneVerification(user.id, phone);

    return user;
  }

  async login(credentials: { email?: string; phone?: string; password: string }): Promise<any> {
    const { email, phone, password } = credentials;

    // Find user by email or phone
    let query = 'SELECT * FROM users WHERE ';
    let params: any[] = [];

    if (email) {
      query += 'email = $1';
      params.push(email);
    } else if (phone) {
      query += 'phone = $1';
      params.push(phone);
    } else {
      throw new AuthenticationError('Email or phone is required');
    }

    query += ' AND is_active = true';

    const result = await db.query(query, params);
    
    if (result.rows.length === 0) {
      throw new AuthenticationError('Invalid credentials');
    }

    const user = result.rows[0];

    // Verify password
    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid credentials');
    }

    // Generate tokens
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
    };

    const accessToken = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Store refresh token in Redis
    await redisClient.set(`refresh_token:${user.id}`, refreshToken, 7 * 24 * 60 * 60); // 7 days

    // Update last login
    await db.query(
      'UPDATE users SET last_login_at = NOW() WHERE id = $1',
      [user.id]
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        full_name: user.full_name,
        role: user.role,
        is_verified: user.is_verified,
      },
      accessToken,
      refreshToken,
    };
  }

  async refreshToken(refreshToken: string): Promise<any> {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      
      // Check if refresh token exists in Redis
      const storedToken = await redisClient.get(`refresh_token:${decoded.userId}`);
      if (!storedToken || storedToken !== refreshToken) {
        throw new AuthenticationError('Invalid refresh token');
      }

      // Generate new tokens
      const tokenPayload = {
        userId: decoded.userId,
        email: decoded.email,
        phone: decoded.phone,
        role: decoded.role,
      };

      const newAccessToken = generateToken(tokenPayload);
      const newRefreshToken = generateRefreshToken(tokenPayload);

      // Update refresh token in Redis
      await redisClient.set(`refresh_token:${decoded.userId}`, newRefreshToken, 7 * 24 * 60 * 60);

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      throw new AuthenticationError('Invalid refresh token');
    }
  }

  async logout(userId: number): Promise<void> {
    // Remove refresh token from Redis
    await redisClient.del(`refresh_token:${userId}`);
  }

  async forgotPassword(credentials: { email?: string; phone?: string }): Promise<void> {
    const { email, phone } = credentials;

    let query = 'SELECT id, email, phone, full_name FROM users WHERE ';
    let params: any[] = [];

    if (email) {
      query += 'email = $1';
      params.push(email);
    } else if (phone) {
      query += 'phone = $1';
      params.push(phone);
    } else {
      throw new BadRequestError('Email or phone is required');
    }

    query += ' AND is_active = true';

    const result = await db.query(query, params);
    
    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = result.rows[0];

    // Generate reset token
    const resetToken = generateOTP(32);
    
    // Store reset token in Redis (expires in 1 hour)
    await redisClient.set(`password_reset:${resetToken}`, user.id.toString(), 60 * 60);

    // Send reset email
    if (email) {
      await emailService.sendPasswordResetEmail(email, user.full_name, resetToken);
    }

    // Send reset SMS
    if (phone) {
      await smsService.sendPasswordResetSMS(phone, resetToken);
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    // Get user ID from reset token
    const userId = await redisClient.get(`password_reset:${token}`);
    if (!userId) {
      throw new AuthenticationError('Invalid or expired reset token');
    }

    // Hash new password
    const password_hash = await hashPassword(newPassword);

    // Update password
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [password_hash, parseInt(userId)]
    );

    // Remove reset token
    await redisClient.del(`password_reset:${token}`);
  }

  async verifyEmail(token: string): Promise<void> {
    // Get user ID from verification token
    const userId = await redisClient.get(`email_verification:${token}`);
    if (!userId) {
      throw new AuthenticationError('Invalid or expired verification token');
    }

    // Update user email verification status
    await db.query(
      'UPDATE users SET email_verified_at = NOW(), is_verified = true WHERE id = $1',
      [parseInt(userId)]
    );

    // Remove verification token
    await redisClient.del(`email_verification:${token}`);
  }

  async verifyPhone(phone: string, otp: string): Promise<void> {
    // Get stored OTP
    const storedOtp = await redisClient.get(`phone_otp:${phone}`);
    if (!storedOtp || storedOtp !== otp) {
      throw new AuthenticationError('Invalid or expired OTP');
    }

    // Find user by phone
    const result = await db.query(
      'SELECT id FROM users WHERE phone = $1 AND is_active = true',
      [phone]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const userId = result.rows[0].id;

    // Update user phone verification status
    await db.query(
      'UPDATE users SET phone_verified_at = NOW(), is_verified = true WHERE id = $1',
      [userId]
    );

    // Remove OTP
    await redisClient.del(`phone_otp:${phone}`);
  }

  async resendOtp(phone: string): Promise<void> {
    // Check if user exists
    const result = await db.query(
      'SELECT id, full_name FROM users WHERE phone = $1 AND is_active = true',
      [phone]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = result.rows[0];

    // Send new OTP
    await this.sendPhoneVerification(user.id, phone);
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    // Get user current password
    const result = await db.query(
      'SELECT password_hash FROM users WHERE id = $1 AND is_active = true',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = result.rows[0];

    // Verify current password
    const isCurrentPasswordValid = await comparePassword(currentPassword, user.password_hash);
    if (!isCurrentPasswordValid) {
      throw new AuthenticationError('Current password is incorrect');
    }

    // Hash new password
    const password_hash = await hashPassword(newPassword);

    // Update password
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [password_hash, userId]
    );
  }

  private async sendEmailVerification(userId: number, email: string): Promise<void> {
    const verificationToken = generateOTP(32);
    
    // Store verification token in Redis (expires in 24 hours)
    await redisClient.set(`email_verification:${verificationToken}`, userId.toString(), 24 * 60 * 60);

    // Send verification email
    await emailService.sendEmailVerification(email, verificationToken);
  }

  private async sendPhoneVerification(userId: number, phone: string): Promise<void> {
    const otp = generateOTP(6);
    
    // Store OTP in Redis (expires in 5 minutes)
    await redisClient.set(`phone_otp:${phone}`, otp, 5 * 60);

    // Send OTP SMS
    await smsService.sendOTP(phone, otp);
  }

  /**
   * Generate access and refresh tokens
   */
  async generateTokens(user: any): Promise<{ accessToken: string; refreshToken: string }> {
    const tokenPayload = {
      userId: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      permissions: user.permissions || []
    };

    const accessToken = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Store refresh token in Redis
    await redisClient.set(`refresh_token:${user.id}`, refreshToken, 7 * 24 * 60 * 60); // 7 days

    return { accessToken, refreshToken };
  }

  /**
   * Send OTP to phone number
   */
  async sendOTP(phone: string): Promise<void> {
    const otp = generateOTP(6);
    
    // Store OTP in Redis (expires in 5 minutes)
    await redisClient.set(`phone_otp:${phone}`, otp, 5 * 60);

    // Send OTP SMS
    await smsService.sendOTP(phone, otp);
  }

  /**
   * Validate OTP for phone verification
   */
  async validateOTP(phone: string, otp: string): Promise<boolean> {
    const storedOtp = await redisClient.get(`phone_otp:${phone}`);
    
    if (!storedOtp || storedOtp !== otp) {
      return false;
    }

    // Remove OTP after successful validation
    await redisClient.del(`phone_otp:${phone}`);
    return true;
  }

  /**
   * Verify email with token
   */
  async verifyEmail(token: string): Promise<{ success: boolean; message: string }> {
    try {
      // Get user ID from verification token
      const userId = await redisClient.get(`email_verification:${token}`);
      if (!userId) {
        return { success: false, message: 'Invalid or expired verification token' };
      }

      // Update user email verification status
      await db.query(
        'UPDATE users SET email_verified_at = NOW(), is_verified = true WHERE id = $1',
        [parseInt(userId)]
      );

      // Remove verification token
      await redisClient.del(`email_verification:${token}`);

      return { success: true, message: 'Email verified successfully' };
    } catch (error) {
      return { success: false, message: 'Email verification failed' };
    }
  }

  /**
   * Resend email verification
   */
  async resendEmailVerification(email: string): Promise<void> {
    // Check if user exists
    const result = await db.query(
      'SELECT id, full_name FROM users WHERE email = $1 AND is_active = true',
      [email]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = result.rows[0];

    // Send verification email
    await this.sendEmailVerification(user.id, email);
  }

  /**
   * Check if user is verified
   */
  async isUserVerified(userId: number): Promise<boolean> {
    const result = await db.query(
      'SELECT is_verified FROM users WHERE id = $1 AND is_active = true',
      [userId]
    );

    return result.rows.length > 0 ? result.rows[0].is_verified : false;
  }

  /**
   * Get user verification status
   */
  async getVerificationStatus(userId: number): Promise<{
    email_verified: boolean;
    phone_verified: boolean;
    is_verified: boolean;
  }> {
    const result = await db.query(
      'SELECT email_verified_at, phone_verified_at, is_verified FROM users WHERE id = $1 AND is_active = true',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = result.rows[0];
    return {
      email_verified: !!user.email_verified_at,
      phone_verified: !!user.phone_verified_at,
      is_verified: user.is_verified
    };
  }
}

export const authService = new AuthService();


