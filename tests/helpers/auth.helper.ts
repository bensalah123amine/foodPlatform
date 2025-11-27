import jwt from 'jsonwebtoken';
import { generateToken, generateRefreshToken } from '@/shared/utils';
import { User } from '@/shared/types';

export class AuthHelper {
  /**
   * Generate a test JWT token
   */
  static generateTestToken(payload: any = {}): string {
    const defaultPayload = {
      id: 1,
      email: 'test@example.com',
      role: 'customer',
      ...payload
    };

    return jwt.sign(defaultPayload, 'test-jwt-secret', { expiresIn: '1h' });
  }

  /**
   * Generate a test refresh token
   */
  static generateTestRefreshToken(payload: any = {}): string {
    const defaultPayload = {
      id: 1,
      email: 'test@example.com',
      role: 'customer',
      ...payload
    };

    return jwt.sign(defaultPayload, 'test-jwt-refresh-secret', { expiresIn: '7d' });
  }

  /**
   * Generate valid tokens for a user
   */
  static async generateTokensForUser(user: User): Promise<{ accessToken: string; refreshToken: string }> {
    const accessToken = await generateToken(user);
    const refreshToken = await generateRefreshToken(user);
    
    return { accessToken, refreshToken };
  }

  /**
   * Create a test user object
   */
  static createTestUser(overrides: Partial<User> = {}): User {
    return {
      id: 1,
      email: 'test@example.com',
      phone: '+1234567890',
      full_name: 'Test User',
      role: 'customer',
      is_active: true,
      is_verified: true,
      country_code: 'US',
      city_id: 1,
      date_of_birth: new Date('1990-01-01'),
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides
    };
  }

  /**
   * Create a test admin user object
   */
  static createTestAdminUser(overrides: Partial<User> = {}): User {
    return this.createTestUser({
      role: 'admin',
      email: 'admin@example.com',
      full_name: 'Admin User',
      ...overrides
    });
  }

  /**
   * Create a test restaurant owner user object
   */
  static createTestRestaurantOwner(overrides: Partial<User> = {}): User {
    return this.createTestUser({
      role: 'restaurant_owner',
      email: 'owner@restaurant.com',
      full_name: 'Restaurant Owner',
      ...overrides
    });
  }

  /**
   * Create authorization header for API requests
   */
  static createAuthHeader(token: string): { Authorization: string } {
    return {
      Authorization: `Bearer ${token}`
    };
  }

  /**
   * Create test user registration data
   */
  static createRegistrationData(overrides: any = {}): any {
    return {
      email: 'newuser@example.com',
      phone: '+1234567890',
      password: 'TestPassword123!',
      full_name: 'New Test User',
      country_code: 'US',
      city_id: 1,
      date_of_birth: '1990-01-01',
      ...overrides
    };
  }

  /**
   * Create test login credentials
   */
  static createLoginCredentials(overrides: any = {}): any {
    return {
      email: 'test@example.com',
      password: 'TestPassword123!',
      ...overrides
    };
  }

  /**
   * Create test password reset data
   */
  static createPasswordResetData(overrides: any = {}): any {
    return {
      email: 'test@example.com',
      ...overrides
    };
  }

  /**
   * Create test password change data
   */
  static createPasswordChangeData(overrides: any = {}): any {
    return {
      current_password: 'OldPassword123!',
      new_password: 'NewPassword123!',
      confirm_password: 'NewPassword123!',
      ...overrides
    };
  }

  /**
   * Create test OTP verification data
   */
  static createOTPVerificationData(overrides: any = {}): any {
    return {
      otp: '123456',
      type: 'email',
      ...overrides
    };
  }

  /**
   * Mock JWT verification
   */
  static mockJWTVerification(user: User): void {
    jest.spyOn(jwt, 'verify').mockImplementation((token: string, secret: string) => {
      if (secret === 'test-jwt-secret') {
        return {
          id: user.id,
          email: user.email,
          role: user.role,
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 3600
        };
      }
      throw new Error('Invalid token');
    });
  }

  /**
   * Mock JWT decode
   */
  static mockJWTDecode(user: User): void {
    jest.spyOn(jwt, 'decode').mockReturnValue({
      id: user.id,
      email: user.email,
      role: user.role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600
    });
  }

  /**
   * Create test session data
   */
  static createTestSession(user: User): any {
    return {
      user_id: user.id,
      token: this.generateTestToken({ id: user.id, email: user.email, role: user.role }),
      refresh_token: this.generateTestRefreshToken({ id: user.id, email: user.email, role: user.role }),
      expires_at: new Date(Date.now() + 3600000), // 1 hour from now
      created_at: new Date(),
      updated_at: new Date()
    };
  }
}
