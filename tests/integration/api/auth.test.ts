import request from 'supertest';
import { app } from '@/app';
import { DatabaseHelper } from '../../helpers/database.helper';
import { AuthHelper } from '../../helpers/auth.helper';
import { userFixtures } from '../../fixtures/users.fixture';

describe('Auth API Integration Tests', () => {
  let authToken: string;
  let userId: number;

  beforeAll(async () => {
    // Set up test data
    const user = await DatabaseHelper.insert('users', userFixtures.customer);
    userId = user.id;
    authToken = AuthHelper.generateTestToken({ id: user.id, email: user.email, role: user.role });
  });

  afterAll(async () => {
    // Clean up test data
    await DatabaseHelper.truncateTables(['users', 'user_sessions']);
  });

  describe('POST /api/v1/auth/register', () => {
    it('should register a new user successfully', async () => {
      const registrationData = userFixtures.registrationData;

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.email).toBe(registrationData.email);
      expect(response.body.user.full_name).toBe(registrationData.full_name);
    });

    it('should return 400 for invalid registration data', async () => {
      const invalidData = {
        email: 'invalid-email',
        password: 'weak',
        full_name: ''
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('validation');
    });

    it('should return 409 for existing email', async () => {
      const existingUserData = {
        ...userFixtures.registrationData,
        email: userFixtures.customer.email
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(existingUserData)
        .expect(409);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('already exists');
    });

    it('should return 409 for existing phone', async () => {
      const existingUserData = {
        ...userFixtures.registrationData,
        phone: userFixtures.customer.phone
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(existingUserData)
        .expect(409);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('already exists');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should login user with email successfully', async () => {
      const loginData = userFixtures.loginCredentials;

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.email).toBe(loginData.email);
    });

    it('should login user with phone successfully', async () => {
      const loginData = {
        phone: userFixtures.customer.phone,
        password: userFixtures.loginCredentials.password
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('should return 401 for invalid credentials', async () => {
      const invalidCredentials = userFixtures.invalidLoginCredentials;

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(invalidCredentials)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid credentials');
    });

    it('should return 401 for inactive user', async () => {
      // Create inactive user
      const inactiveUser = await DatabaseHelper.insert('users', userFixtures.inactiveUser);
      
      const loginData = {
        email: inactiveUser.email,
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('account is inactive');
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    it('should refresh token successfully', async () => {
      const refreshToken = AuthHelper.generateTestRefreshToken({ 
        id: userId, 
        email: userFixtures.customer.email, 
        role: userFixtures.customer.role 
      });

      const response = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('should return 401 for invalid refresh token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'invalid-token' })
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid refresh token');
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should logout user successfully', async () => {
      const refreshToken = AuthHelper.generateTestRefreshToken({ 
        id: userId, 
        email: userFixtures.customer.email, 
        role: userFixtures.customer.role 
      });

      const response = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ refreshToken })
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('logged out');
    });

    it('should return 401 without authorization header', async () => {
      const response = await request(app)
        .post('/api/v1/auth/logout')
        .send({ refreshToken: 'some-token' })
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });
  });

  describe('POST /api/v1/auth/forgot-password', () => {
    it('should send password reset email for existing user', async () => {
      const response = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: userFixtures.customer.email })
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('reset email sent');
    });

    it('should return 200 for non-existing user (security)', async () => {
      const response = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'nonexistent@example.com' })
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('reset email sent');
    });

    it('should return 400 for invalid email', async () => {
      const response = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'invalid-email' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('validation');
    });
  });

  describe('POST /api/v1/auth/reset-password', () => {
    it('should return 400 for invalid reset token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: 'invalid-token',
          password: 'NewPassword123!'
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid or expired token');
    });

    it('should return 400 for weak password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: 'some-token',
          password: 'weak'
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('validation');
    });
  });

  describe('POST /api/v1/auth/change-password', () => {
    it('should change password successfully', async () => {
      const passwordData = userFixtures.passwordChangeData;

      const response = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('password changed');
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .post('/api/v1/auth/change-password')
        .send(userFixtures.passwordChangeData)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 400 for wrong current password', async () => {
      const invalidPasswordData = {
        ...userFixtures.passwordChangeData,
        current_password: 'wrongpassword'
      };

      const response = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidPasswordData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Current password is incorrect');
    });
  });

  describe('POST /api/v1/auth/verify-otp', () => {
    it('should verify OTP successfully', async () => {
      const otpData = userFixtures.otpVerificationData;

      const response = await request(app)
        .post('/api/v1/auth/verify-otp')
        .set('Authorization', `Bearer ${authToken}`)
        .send(otpData)
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('verified');
    });

    it('should return 400 for invalid OTP', async () => {
      const invalidOtpData = {
        otp: '000000',
        type: 'email'
      };

      const response = await request(app)
        .post('/api/v1/auth/verify-otp')
        .set('Authorization', `Bearer ${authToken}`)
        .send(invalidOtpData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid OTP');
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .post('/api/v1/auth/verify-otp')
        .send(userFixtures.otpVerificationData)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });
  });

  describe('POST /api/v1/auth/resend-otp', () => {
    it('should resend OTP successfully', async () => {
      const response = await request(app)
        .post('/api/v1/auth/resend-otp')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'email' })
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('OTP sent');
    });

    it('should return 400 for invalid type', async () => {
      const response = await request(app)
        .post('/api/v1/auth/resend-otp')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ type: 'invalid' })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('validation');
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .post('/api/v1/auth/resend-otp')
        .send({ type: 'email' })
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should return current user profile', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('email');
      expect(response.body).toHaveProperty('full_name');
      expect(response.body.email).toBe(userFixtures.customer.email);
    });

    it('should return 401 without authorization', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid token');
    });
  });
});





