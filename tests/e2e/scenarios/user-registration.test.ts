import request from 'supertest';
import { app } from '@/app';
import { DatabaseHelper } from '../../helpers/database.helper';
import { AuthHelper } from '../../helpers/auth.helper';
import { userFixtures } from '../../fixtures/users.fixture';

describe('User Registration E2E Tests', () => {
  afterAll(async () => {
    // Clean up test data
    await DatabaseHelper.truncateTables([
      'user_sessions',
      'user_addresses',
      'users'
    ]);
  });

  describe('Complete User Registration Flow', () => {
    it('should complete full user registration flow', async () => {
      // Step 1: User visits registration page and submits form
      const registrationData = {
        email: 'newuser@example.com',
        phone: '+1234567890',
        password: 'SecurePassword123!',
        confirm_password: 'SecurePassword123!',
        full_name: 'New User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1995-06-15',
        terms_accepted: true
      };

      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(201);

      expect(registerResponse.body).toMatchObject({
        user: expect.objectContaining({
          email: registrationData.email,
          phone: registrationData.phone,
          full_name: registrationData.full_name,
          role: 'customer',
          is_active: true,
          is_verified: false // Not verified yet
        }),
        accessToken: expect.any(String),
        refreshToken: expect.any(String)
      });

      const userId = registerResponse.body.user.id;
      const accessToken = registerResponse.body.accessToken;
      const refreshToken = registerResponse.body.refreshToken;

      // Step 2: User receives verification email and clicks link
      // In real scenario, user would click email link, but in test we simulate OTP verification
      const emailVerificationResponse = await request(app)
        .post('/api/v1/auth/verify-otp')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          otp: '123456', // Mock OTP
          type: 'email'
        })
        .expect(200);

      expect(emailVerificationResponse.body.message).toContain('verified');

      // Step 3: User receives SMS OTP and verifies phone
      const phoneVerificationResponse = await request(app)
        .post('/api/v1/auth/verify-otp')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          otp: '654321', // Mock OTP
          type: 'phone'
        })
        .expect(200);

      expect(phoneVerificationResponse.body.message).toContain('verified');

      // Step 4: User logs in with verified account
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: registrationData.email,
          password: registrationData.password
        })
        .expect(200);

      expect(loginResponse.body).toMatchObject({
        user: expect.objectContaining({
          id: userId,
          email: registrationData.email,
          is_verified: true
        }),
        accessToken: expect.any(String),
        refreshToken: expect.any(String)
      });

      // Step 5: User updates their profile
      const profileUpdateData = {
        full_name: 'Updated User Name',
        phone: '+1234567891',
        date_of_birth: '1995-07-15'
      };

      const profileUpdateResponse = await request(app)
        .put('/api/v1/users/profile')
        .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
        .send(profileUpdateData)
        .expect(200);

      expect(profileUpdateResponse.body).toMatchObject({
        id: userId,
        full_name: profileUpdateData.full_name,
        phone: profileUpdateData.phone
      });

      // Step 6: User adds delivery address
      const addressData = {
        label: 'Home',
        address_line_1: '123 Main Street',
        address_line_2: 'Apt 4B',
        city: 'Test City',
        state: 'Test State',
        postal_code: '12345',
        country: 'US',
        latitude: 40.7128,
        longitude: -74.0060,
        is_default: true
      };

      const addressResponse = await request(app)
        .post('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
        .send(addressData)
        .expect(201);

      expect(addressResponse.body).toMatchObject({
        id: expect.any(Number),
        user_id: userId,
        label: addressData.label,
        address_line_1: addressData.address_line_1,
        is_default: true
      });

      // Step 7: User views their complete profile
      const profileResponse = await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
        .expect(200);

      expect(profileResponse.body).toMatchObject({
        id: userId,
        email: registrationData.email,
        full_name: profileUpdateData.full_name,
        phone: profileUpdateData.phone,
        is_verified: true,
        addresses: expect.arrayContaining([
          expect.objectContaining({
            label: addressData.label,
            address_line_1: addressData.address_line_1
          })
        ])
      });

      // Step 8: User changes password
      const passwordChangeData = {
        current_password: registrationData.password,
        new_password: 'NewSecurePassword123!',
        confirm_password: 'NewSecurePassword123!'
      };

      const passwordChangeResponse = await request(app)
        .post('/api/v1/auth/change-password')
        .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)
        .send(passwordChangeData)
        .expect(200);

      expect(passwordChangeResponse.body.message).toContain('password changed');

      // Step 9: User logs in with new password
      const newLoginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: registrationData.email,
          password: passwordChangeData.new_password
        })
        .expect(200);

      expect(newLoginResponse.body.user.id).toBe(userId);

      // Step 10: User logs out
      const logoutResponse = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${newLoginResponse.body.accessToken}`)
        .send({
          refreshToken: newLoginResponse.body.refreshToken
        })
        .expect(200);

      expect(logoutResponse.body.message).toContain('logged out');

      // Step 11: Verify user cannot access protected routes after logout
      await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', `Bearer ${newLoginResponse.body.accessToken}`)
        .expect(401);
    });

    it('should handle registration with existing email', async () => {
      // First registration
      const registrationData = {
        email: 'existing@example.com',
        phone: '+1234567890',
        password: 'Password123!',
        full_name: 'First User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(201);

      // Try to register with same email
      const duplicateData = {
        ...registrationData,
        phone: '+1234567891',
        full_name: 'Second User'
      };

      const duplicateResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(duplicateData)
        .expect(409);

      expect(duplicateResponse.body.error).toContain('already exists');
    });

    it('should handle registration with existing phone', async () => {
      // First registration
      const registrationData = {
        email: 'unique@example.com',
        phone: '+1234567892',
        password: 'Password123!',
        full_name: 'First User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(201);

      // Try to register with same phone
      const duplicateData = {
        ...registrationData,
        email: 'another@example.com',
        full_name: 'Second User'
      };

      const duplicateResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(duplicateData)
        .expect(409);

      expect(duplicateResponse.body.error).toContain('already exists');
    });

    it('should handle invalid registration data', async () => {
      const invalidData = {
        email: 'invalid-email',
        phone: '123', // too short
        password: 'weak', // weak password
        full_name: '', // empty name
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(invalidData)
        .expect(400);

      expect(response.body.error).toContain('validation');
    });

    it('should handle password mismatch', async () => {
      const registrationData = {
        email: 'mismatch@example.com',
        phone: '+1234567893',
        password: 'Password123!',
        confirm_password: 'DifferentPassword123!',
        full_name: 'Test User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(400);

      expect(response.body.error).toContain('validation');
    });

    it('should handle forgot password flow', async () => {
      // Register user first
      const registrationData = {
        email: 'forgot@example.com',
        phone: '+1234567894',
        password: 'Password123!',
        full_name: 'Forgot User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(201);

      // Request password reset
      const forgotResponse = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({
          email: registrationData.email
        })
        .expect(200);

      expect(forgotResponse.body.message).toContain('reset email sent');

      // Try to reset password with invalid token
      const resetResponse = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: 'invalid-token',
          password: 'NewPassword123!'
        })
        .expect(400);

      expect(resetResponse.body.error).toContain('Invalid or expired token');
    });

    it('should handle token refresh flow', async () => {
      // Register and login user
      const registrationData = {
        email: 'refresh@example.com',
        phone: '+1234567895',
        password: 'Password123!',
        full_name: 'Refresh User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(201);

      const refreshToken = registerResponse.body.refreshToken;

      // Refresh token
      const refreshResponse = await request(app)
        .post('/api/v1/auth/refresh')
        .send({
          refreshToken: refreshToken
        })
        .expect(200);

      expect(refreshResponse.body).toMatchObject({
        accessToken: expect.any(String),
        refreshToken: expect.any(String)
      });

      // Use new access token
      const profileResponse = await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', `Bearer ${refreshResponse.body.accessToken}`)
        .expect(200);

      expect(profileResponse.body.email).toBe(registrationData.email);
    });

    it('should handle account deactivation flow', async () => {
      // Register user
      const registrationData = {
        email: 'deactivate@example.com',
        phone: '+1234567896',
        password: 'Password123!',
        full_name: 'Deactivate User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(201);

      const userId = registerResponse.body.user.id;
      const accessToken = registerResponse.body.accessToken;

      // Deactivate account (admin action)
      const adminToken = AuthHelper.generateTestToken({ 
        id: 999, 
        email: 'admin@example.com', 
        role: 'admin' 
      });

      const deactivateResponse = await request(app)
        .put(`/api/v1/users/${userId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          is_active: false,
          reason: 'Account deactivated by admin'
        })
        .expect(200);

      expect(deactivateResponse.body.is_active).toBe(false);

      // Try to login with deactivated account
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: registrationData.email,
          password: registrationData.password
        })
        .expect(401);

      expect(loginResponse.body.error).toContain('account is inactive');

      // Try to access protected routes with old token
      await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(401);
    });
  });

  describe('User Profile Management Flow', () => {
    let userToken: string;
    let userId: number;

    beforeAll(async () => {
      // Create test user
      const registrationData = {
        email: 'profile@example.com',
        phone: '+1234567897',
        password: 'Password123!',
        full_name: 'Profile User',
        country_code: 'US',
        city_id: 1,
        date_of_birth: '1990-01-01'
      };

      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(registrationData)
        .expect(201);

      userId = registerResponse.body.user.id;
      userToken = registerResponse.body.accessToken;
    });

    it('should manage multiple delivery addresses', async () => {
      // Add first address
      const homeAddress = {
        label: 'Home',
        address_line_1: '123 Home Street',
        city: 'Home City',
        state: 'Home State',
        postal_code: '12345',
        country: 'US',
        is_default: true
      };

      const homeResponse = await request(app)
        .post('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${userToken}`)
        .send(homeAddress)
        .expect(201);

      expect(homeResponse.body.is_default).toBe(true);

      // Add second address
      const workAddress = {
        label: 'Work',
        address_line_1: '456 Work Avenue',
        city: 'Work City',
        state: 'Work State',
        postal_code: '54321',
        country: 'US',
        is_default: false
      };

      const workResponse = await request(app)
        .post('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${userToken}`)
        .send(workAddress)
        .expect(201);

      expect(workResponse.body.is_default).toBe(false);

      // List all addresses
      const addressesResponse = await request(app)
        .get('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(addressesResponse.body.addresses).toHaveLength(2);
      expect(addressesResponse.body.addresses).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ label: 'Home', is_default: true }),
          expect.objectContaining({ label: 'Work', is_default: false })
        ])
      );

      // Update work address to be default
      const updateResponse = await request(app)
        .put(`/api/v1/users/addresses/${workResponse.body.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          is_default: true
        })
        .expect(200);

      expect(updateResponse.body.is_default).toBe(true);

      // Verify home address is no longer default
      const updatedAddressesResponse = await request(app)
        .get('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      const homeAddressData = updatedAddressesResponse.body.addresses.find(
        (addr: any) => addr.label === 'Home'
      );
      expect(homeAddressData.is_default).toBe(false);

      // Delete work address
      await request(app)
        .delete(`/api/v1/users/addresses/${workResponse.body.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      // Verify address is deleted
      const finalAddressesResponse = await request(app)
        .get('/api/v1/users/addresses')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(finalAddressesResponse.body.addresses).toHaveLength(1);
      expect(finalAddressesResponse.body.addresses[0].label).toBe('Home');
    });

    it('should track user activity and statistics', async () => {
      // Get user statistics
      const statsResponse = await request(app)
        .get('/api/v1/users/statistics')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(statsResponse.body).toMatchObject({
        totalOrders: expect.any(Number),
        totalSpent: expect.any(Number),
        favoriteRestaurants: expect.any(Number),
        totalReviews: expect.any(Number)
      });
    });
  });
});





