import { AuthService } from '@/core/services/auth.service';
import { DatabaseHelper } from '../../helpers/database.helper';
import { AuthHelper } from '../../helpers/auth.helper';
import { userFixtures } from '../../fixtures/users.fixture';
import { AuthenticationError, NotFoundError, ConflictError } from '@/shared/errors';

// Mock dependencies
jest.mock('@/infrastructure/database/connection');
jest.mock('@/infrastructure/cache/redis.client');
jest.mock('@/core/services/email.service');
jest.mock('@/core/services/sms.service');

describe('AuthService', () => {
  let authService: AuthService;
  let mockDb: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock database
    mockDb = {
      query: jest.fn(),
      getClient: jest.fn()
    };
    
    // Mock the database connection
    require('@/infrastructure/database/connection').db = mockDb;
    
    authService = new AuthService();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = userFixtures.registrationData;
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await authService.register(userData);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining([
          userData.email,
          userData.phone,
          expect.any(String), // hashed password
          userData.full_name,
          userData.country_code,
          userData.city_id,
          userData.date_of_birth
        ])
      );
      expect(result).toEqual(expectedUser);
    });

    it('should throw ConflictError if user already exists', async () => {
      const userData = userFixtures.registrationData;
      
      mockDb.query.mockRejectedValueOnce({
        code: '23505', // PostgreSQL unique violation error code
        constraint: 'users_email_key'
      });

      await expect(authService.register(userData)).rejects.toThrow(ConflictError);
    });

    it('should hash password before storing', async () => {
      const userData = userFixtures.registrationData;
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      await authService.register(userData);

      const insertCall = mockDb.query.mock.calls[0];
      const hashedPassword = insertCall[1][2]; // password is the 3rd parameter
      
      expect(hashedPassword).not.toBe(userData.password);
      expect(hashedPassword).toMatch(/^\$2[aby]\$\d+\$/); // bcrypt hash format
    });
  });

  describe('login', () => {
    it('should login user with email successfully', async () => {
      const credentials = userFixtures.loginCredentials;
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });

      const result = await authService.login(credentials);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [credentials.email]
      );
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should login user with phone successfully', async () => {
      const credentials = { phone: '+1234567890', password: 'password123' };
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });

      const result = await authService.login(credentials);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [credentials.phone]
      );
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw AuthenticationError for invalid credentials', async () => {
      const credentials = userFixtures.invalidLoginCredentials;
      
      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      await expect(authService.login(credentials)).rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError for inactive user', async () => {
      const credentials = userFixtures.loginCredentials;
      const inactiveUser = userFixtures.inactiveUser;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [inactiveUser]
      });

      await expect(authService.login(credentials)).rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError for wrong password', async () => {
      const credentials = userFixtures.invalidLoginCredentials;
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });

      await expect(authService.login(credentials)).rejects.toThrow(AuthenticationError);
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const user = userFixtures.customer;
      const refreshToken = AuthHelper.generateTestRefreshToken({ id: user.id });
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });

      const result = await authService.refreshToken(refreshToken);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should throw AuthenticationError for invalid refresh token', async () => {
      const invalidToken = 'invalid-token';

      await expect(authService.refreshToken(invalidToken)).rejects.toThrow(AuthenticationError);
    });

    it('should throw AuthenticationError for expired refresh token', async () => {
      const expiredToken = AuthHelper.generateTestRefreshToken({ 
        exp: Math.floor(Date.now() / 1000) - 3600 // expired 1 hour ago
      });

      await expect(authService.refreshToken(expiredToken)).rejects.toThrow(AuthenticationError);
    });
  });

  describe('logout', () => {
    it('should logout user successfully', async () => {
      const userId = 1;
      const refreshToken = AuthHelper.generateTestRefreshToken({ id: userId });
      
      mockDb.query.mockResolvedValueOnce({
        rowCount: 1
      });

      await authService.logout(userId, refreshToken);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM user_sessions'),
        [userId, refreshToken]
      );
    });
  });

  describe('forgotPassword', () => {
    it('should send password reset email for existing user', async () => {
      const email = 'customer@example.com';
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });

      await authService.forgotPassword(email);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [email]
      );
    });

    it('should not throw error for non-existing user (security)', async () => {
      const email = 'nonexistent@example.com';
      
      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      await expect(authService.forgotPassword(email)).resolves.not.toThrow();
    });
  });

  describe('resetPassword', () => {
    it('should reset password successfully', async () => {
      const token = 'valid-reset-token';
      const newPassword = 'NewPassword123!';
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });
      
      mockDb.query.mockResolvedValueOnce({
        rowCount: 1
      });

      await authService.resetPassword(token, newPassword);

      expect(mockDb.query).toHaveBeenCalledTimes(2);
    });

    it('should throw AuthenticationError for invalid reset token', async () => {
      const token = 'invalid-token';
      const newPassword = 'NewPassword123!';

      await expect(authService.resetPassword(token, newPassword)).rejects.toThrow(AuthenticationError);
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const userId = 1;
      const passwordData = userFixtures.passwordChangeData;
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });
      
      mockDb.query.mockResolvedValueOnce({
        rowCount: 1
      });

      await authService.changePassword(userId, passwordData);

      expect(mockDb.query).toHaveBeenCalledTimes(2);
    });

    it('should throw AuthenticationError for wrong current password', async () => {
      const userId = 1;
      const passwordData = {
        current_password: 'wrongpassword',
        new_password: 'NewPassword123!',
        confirm_password: 'NewPassword123!'
      };
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });

      await expect(authService.changePassword(userId, passwordData)).rejects.toThrow(AuthenticationError);
    });
  });

  describe('verifyOTP', () => {
    it('should verify OTP successfully', async () => {
      const userId = 1;
      const otpData = userFixtures.otpVerificationData;
      
      mockDb.query.mockResolvedValueOnce({
        rowCount: 1
      });

      await authService.verifyOTP(userId, otpData);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        expect.arrayContaining([userId, otpData.otp])
      );
    });

    it('should throw AuthenticationError for invalid OTP', async () => {
      const userId = 1;
      const otpData = { otp: '000000', type: 'email' };
      
      mockDb.query.mockResolvedValueOnce({
        rowCount: 0
      });

      await expect(authService.verifyOTP(userId, otpData)).rejects.toThrow(AuthenticationError);
    });
  });

  describe('resendOTP', () => {
    it('should resend OTP for email verification', async () => {
      const userId = 1;
      const type = 'email';
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });

      await authService.resendOTP(userId, type);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [userId]
      );
    });

    it('should resend OTP for phone verification', async () => {
      const userId = 1;
      const type = 'phone';
      const user = userFixtures.customer;
      
      mockDb.query.mockResolvedValueOnce({
        rows: [user]
      });

      await authService.resendOTP(userId, type);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [userId]
      );
    });

    it('should throw NotFoundError for non-existing user', async () => {
      const userId = 999;
      const type = 'email';
      
      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      await expect(authService.resendOTP(userId, type)).rejects.toThrow(NotFoundError);
    });
  });
});





