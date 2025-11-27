import { authService } from '../services/auth.service';
import { userService } from '../services/user.service';
import { emailService } from '../services/email.service';
import { auditService } from '../services/audit.service';
import { AuthenticationError, ValidationError, NotFoundError } from '../../shared/errors';
import { logger } from '../../infrastructure/monitoring/logger';

export interface LoginRequest {
  email?: string;
  phone?: string;
  password: string;
  ip_address?: string;
  user_agent?: string;
}

export interface LoginResponse {
  user: any;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterRequest {
  email?: string;
  phone?: string;
  password: string;
  full_name: string;
  country_code?: string;
  city_id?: number;
  date_of_birth?: Date;
  ip_address?: string;
  user_agent?: string;
}

export interface RegisterResponse {
  user: any;
  accessToken: string;
  refreshToken: string;
  verification_required: boolean;
}

export class LoginUseCase {
  async execute(request: LoginRequest): Promise<LoginResponse> {
    try {
      const { email, phone, password, ip_address, user_agent } = request;

      // Validate input
      if (!email && !phone) {
        throw new ValidationError('Email or phone is required');
      }

      if (!password) {
        throw new ValidationError('Password is required');
      }

      // Authenticate user
      const loginResult = await authService.login({
        email,
        phone,
        password
      });

      // Log login event
      await auditService.logLogin(
        loginResult.user.id,
        ip_address,
        user_agent,
        {
          login_method: email ? 'email' : 'phone',
          timestamp: new Date()
        }
      );

      logger.info(`User logged in: ${loginResult.user.id}`, {
        user_id: loginResult.user.id,
        login_method: email ? 'email' : 'phone',
        ip_address
      });

      return {
        user: loginResult.user,
        accessToken: loginResult.accessToken,
        refreshToken: loginResult.refreshToken
      };
    } catch (error) {
      logger.error('Login use case failed:', error);
      throw error;
    }
  }
}

export class RegisterUseCase {
  async execute(request: RegisterRequest): Promise<RegisterResponse> {
    try {
      const { email, phone, password, full_name, country_code, city_id, date_of_birth, ip_address, user_agent } = request;

      // Validate input
      if (!email && !phone) {
        throw new ValidationError('Email or phone is required');
      }

      if (!password || password.length < 6) {
        throw new ValidationError('Password must be at least 6 characters long');
      }

      if (!full_name) {
        throw new ValidationError('Full name is required');
      }

      // Check if user already exists
      const existingUser = await userService.findByEmailOrPhone(email, phone);
      if (existingUser) {
        throw new ValidationError('User already exists with this email or phone');
      }

      // Register user
      const user = await authService.register({
        email,
        phone,
        password,
        full_name,
        country_code,
        city_id,
        date_of_birth
      });

      // Generate tokens
      const tokens = await authService.generateTokens(user);

      // Log registration event
      await auditService.log({
        entity_type: 'user',
        entity_id: user.id,
        action: 'create',
        new_values: {
          email: user.email,
          phone: user.phone,
          full_name: user.full_name,
          role: user.role
        },
        user_id: user.id,
        ip_address,
        user_agent,
        metadata: {
          registration_method: email ? 'email' : 'phone',
          timestamp: new Date()
        }
      });

      logger.info(`User registered: ${user.id}`, {
        user_id: user.id,
        registration_method: email ? 'email' : 'phone',
        ip_address
      });

      return {
        user: {
          id: user.id,
          email: user.email,
          phone: user.phone,
          full_name: user.full_name,
          role: user.role,
          is_verified: user.is_verified
        },
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        verification_required: !user.is_verified
      };
    } catch (error) {
      logger.error('Register use case failed:', error);
      throw error;
    }
  }
}

export class RefreshTokenUseCase {
  async execute(refreshToken: string, ip_address?: string, user_agent?: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      if (!refreshToken) {
        throw new ValidationError('Refresh token is required');
      }

      // Refresh tokens
      const tokens = await authService.refreshToken(refreshToken);

      // Log token refresh event
      await auditService.log({
        entity_type: 'user',
        entity_id: 0, // We don't have user_id here
        action: 'login',
        user_id: undefined,
        ip_address,
        user_agent,
        metadata: {
          action_type: 'token_refresh',
          timestamp: new Date()
        }
      });

      logger.info('Token refreshed', {
        ip_address,
        timestamp: new Date()
      });

      return tokens;
    } catch (error) {
      logger.error('Refresh token use case failed:', error);
      throw error;
    }
  }
}

export class LogoutUseCase {
  async execute(userId: number, ip_address?: string, user_agent?: string): Promise<void> {
    try {
      // Logout user
      await authService.logout(userId);

      // Log logout event
      await auditService.logLogout(userId, ip_address, user_agent);

      logger.info(`User logged out: ${userId}`, {
        user_id: userId,
        ip_address
      });
    } catch (error) {
      logger.error(`Logout use case failed for user ${userId}:`, error);
      throw error;
    }
  }
}

export class ForgotPasswordUseCase {
  async execute(credentials: { email?: string; phone?: string }, ip_address?: string, user_agent?: string): Promise<void> {
    try {
      const { email, phone } = credentials;

      if (!email && !phone) {
        throw new ValidationError('Email or phone is required');
      }

      // Process forgot password
      await authService.forgotPassword({ email, phone });

      // Log forgot password event
      await auditService.log({
        entity_type: 'user',
        entity_id: 0, // We don't have user_id here
        action: 'update',
        user_id: undefined,
        ip_address,
        user_agent,
        metadata: {
          action_type: 'forgot_password',
          method: email ? 'email' : 'phone',
          timestamp: new Date()
        }
      });

      logger.info('Forgot password requested', {
        method: email ? 'email' : 'phone',
        ip_address
      });
    } catch (error) {
      logger.error('Forgot password use case failed:', error);
      throw error;
    }
  }
}

export class ResetPasswordUseCase {
  async execute(token: string, newPassword: string, ip_address?: string, user_agent?: string): Promise<void> {
    try {
      if (!token) {
        throw new ValidationError('Reset token is required');
      }

      if (!newPassword || newPassword.length < 6) {
        throw new ValidationError('Password must be at least 6 characters long');
      }

      // Reset password
      await authService.resetPassword(token, newPassword);

      // Log password reset event
      await auditService.log({
        entity_type: 'user',
        entity_id: 0, // We don't have user_id here
        action: 'update',
        user_id: undefined,
        ip_address,
        user_agent,
        metadata: {
          action_type: 'password_reset',
          timestamp: new Date()
        }
      });

      logger.info('Password reset completed', {
        ip_address
      });
    } catch (error) {
      logger.error('Reset password use case failed:', error);
      throw error;
    }
  }
}

export class VerifyEmailUseCase {
  async execute(token: string, ip_address?: string, user_agent?: string): Promise<{ success: boolean; message: string }> {
    try {
      if (!token) {
        throw new ValidationError('Verification token is required');
      }

      // Verify email
      const result = await authService.verifyEmail(token);

      // Log email verification event
      await auditService.log({
        entity_type: 'user',
        entity_id: 0, // We don't have user_id here
        action: 'update',
        user_id: undefined,
        ip_address,
        user_agent,
        metadata: {
          action_type: 'email_verification',
          success: result.success,
          timestamp: new Date()
        }
      });

      logger.info('Email verification attempted', {
        success: result.success,
        ip_address
      });

      return result;
    } catch (error) {
      logger.error('Verify email use case failed:', error);
      throw error;
    }
  }
}

export class VerifyPhoneUseCase {
  async execute(phone: string, otp: string, ip_address?: string, user_agent?: string): Promise<void> {
    try {
      if (!phone) {
        throw new ValidationError('Phone number is required');
      }

      if (!otp) {
        throw new ValidationError('OTP is required');
      }

      // Verify phone
      await authService.verifyPhone(phone, otp);

      // Log phone verification event
      await auditService.log({
        entity_type: 'user',
        entity_id: 0, // We don't have user_id here
        action: 'update',
        user_id: undefined,
        ip_address,
        user_agent,
        metadata: {
          action_type: 'phone_verification',
          phone,
          timestamp: new Date()
        }
      });

      logger.info('Phone verification completed', {
        phone,
        ip_address
      });
    } catch (error) {
      logger.error('Verify phone use case failed:', error);
      throw error;
    }
  }
}

export class SendOTPUseCase {
  async execute(phone: string, ip_address?: string, user_agent?: string): Promise<void> {
    try {
      if (!phone) {
        throw new ValidationError('Phone number is required');
      }

      // Send OTP
      await authService.sendOTP(phone);

      // Log OTP send event
      await auditService.log({
        entity_type: 'user',
        entity_id: 0, // We don't have user_id here
        action: 'create',
        user_id: undefined,
        ip_address,
        user_agent,
        metadata: {
          action_type: 'otp_sent',
          phone,
          timestamp: new Date()
        }
      });

      logger.info('OTP sent', {
        phone,
        ip_address
      });
    } catch (error) {
      logger.error('Send OTP use case failed:', error);
      throw error;
    }
  }
}

export class ValidateOTPUseCase {
  async execute(phone: string, otp: string, ip_address?: string, user_agent?: string): Promise<boolean> {
    try {
      if (!phone) {
        throw new ValidationError('Phone number is required');
      }

      if (!otp) {
        throw new ValidationError('OTP is required');
      }

      // Validate OTP
      const isValid = await authService.validateOTP(phone, otp);

      // Log OTP validation event
      await auditService.log({
        entity_type: 'user',
        entity_id: 0, // We don't have user_id here
        action: 'view',
        user_id: undefined,
        ip_address,
        user_agent,
        metadata: {
          action_type: 'otp_validation',
          phone,
          success: isValid,
          timestamp: new Date()
        }
      });

      logger.info('OTP validation attempted', {
        phone,
        success: isValid,
        ip_address
      });

      return isValid;
    } catch (error) {
      logger.error('Validate OTP use case failed:', error);
      throw error;
    }
  }
}
