import { UserRepository } from '@/infrastructure/database/repositories/UserRepository';
import { DatabaseHelper } from '../../helpers/database.helper';
import { userFixtures } from '../../fixtures/users.fixture';

// Mock dependencies
jest.mock('@/infrastructure/database/connection');

describe('UserRepository', () => {
  let userRepository: UserRepository;
  let mockDb: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock database
    mockDb = {
      query: jest.fn()
    };
    
    // Mock the database connection
    require('@/infrastructure/database/connection').db = mockDb;
    
    userRepository = new UserRepository();
  });

  describe('findByEmail', () => {
    it('should find user by email successfully', async () => {
      const email = 'customer@example.com';
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userRepository.findByEmail(email);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [email]
      );
      expect(result).toEqual(expectedUser);
    });

    it('should return null if user not found', async () => {
      const email = 'nonexistent@example.com';

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      const result = await userRepository.findByEmail(email);

      expect(result).toBeNull();
    });
  });

  describe('findByPhone', () => {
    it('should find user by phone successfully', async () => {
      const phone = '+1234567890';
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userRepository.findByPhone(phone);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [phone]
      );
      expect(result).toEqual(expectedUser);
    });

    it('should return null if user not found', async () => {
      const phone = '+9999999999';

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      const result = await userRepository.findByPhone(phone);

      expect(result).toBeNull();
    });
  });

  describe('findByEmailOrPhone', () => {
    it('should find user by email', async () => {
      const email = 'customer@example.com';
      const phone = null;
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userRepository.findByEmailOrPhone(email, phone);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [email]
      );
      expect(result).toEqual(expectedUser);
    });

    it('should find user by phone', async () => {
      const email = null;
      const phone = '+1234567890';
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userRepository.findByEmailOrPhone(email, phone);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [phone]
      );
      expect(result).toEqual(expectedUser);
    });

    it('should find user by both email and phone', async () => {
      const email = 'customer@example.com';
      const phone = '+1234567890';
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userRepository.findByEmailOrPhone(email, phone);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [email, phone]
      );
      expect(result).toEqual(expectedUser);
    });
  });

  describe('updateVerificationStatus', () => {
    it('should update email verification status', async () => {
      const userId = 1;
      const emailVerified = true;
      const phoneVerified = undefined;
      const updatedUser = { ...userFixtures.customer, is_verified: true };

      mockDb.query.mockResolvedValueOnce({
        rows: [updatedUser]
      });

      const result = await userRepository.updateVerificationStatus(userId, emailVerified, phoneVerified);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        expect.arrayContaining([userId, emailVerified])
      );
      expect(result).toEqual(updatedUser);
    });

    it('should update phone verification status', async () => {
      const userId = 1;
      const emailVerified = undefined;
      const phoneVerified = true;
      const updatedUser = { ...userFixtures.customer, is_verified: true };

      mockDb.query.mockResolvedValueOnce({
        rows: [updatedUser]
      });

      const result = await userRepository.updateVerificationStatus(userId, emailVerified, phoneVerified);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        expect.arrayContaining([userId, phoneVerified])
      );
      expect(result).toEqual(updatedUser);
    });

    it('should update both verification statuses', async () => {
      const userId = 1;
      const emailVerified = true;
      const phoneVerified = true;
      const updatedUser = { ...userFixtures.customer, is_verified: true };

      mockDb.query.mockResolvedValueOnce({
        rows: [updatedUser]
      });

      const result = await userRepository.updateVerificationStatus(userId, emailVerified, phoneVerified);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        expect.arrayContaining([userId, emailVerified, phoneVerified])
      );
      expect(result).toEqual(updatedUser);
    });
  });

  describe('getUserStats', () => {
    it('should return user statistics', async () => {
      const userId = 1;
      const expectedStats = {
        totalOrders: 25,
        totalSpent: 625.50,
        favoriteRestaurants: 5,
        totalReviews: 12
      };

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedStats]
      });

      const result = await userRepository.getUserStats(userId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [userId]
      );
      expect(result).toEqual(expectedStats);
    });

    it('should return zero stats for user with no activity', async () => {
      const userId = 1;
      const emptyStats = {
        totalOrders: 0,
        totalSpent: 0,
        favoriteRestaurants: 0,
        totalReviews: 0
      };

      mockDb.query.mockResolvedValueOnce({
        rows: [emptyStats]
      });

      const result = await userRepository.getUserStats(userId);

      expect(result).toEqual(emptyStats);
    });
  });

  describe('getProfileWithAddresses', () => {
    it('should return user profile with addresses', async () => {
      const userId = 1;
      const userProfile = {
        ...userFixtures.customer,
        addresses: [
          {
            id: 1,
            label: 'Home',
            address_line_1: '123 Main Street',
            city: 'Test City',
            is_default: true
          }
        ]
      };

      mockDb.query.mockResolvedValueOnce({
        rows: [userProfile]
      });

      const result = await userRepository.getProfileWithAddresses(userId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [userId]
      );
      expect(result).toEqual(userProfile);
    });

    it('should return user profile with empty addresses', async () => {
      const userId = 1;
      const userProfile = {
        ...userFixtures.customer,
        addresses: []
      };

      mockDb.query.mockResolvedValueOnce({
        rows: [userProfile]
      });

      const result = await userRepository.getProfileWithAddresses(userId);

      expect(result.addresses).toEqual([]);
    });
  });

  describe('findAll', () => {
    it('should return paginated users', async () => {
      const options = { page: 1, limit: 10 };
      const users = userFixtures.multipleUsers;
      const totalCount = 3;

      mockDb.query.mockResolvedValueOnce({
        rows: users
      });

      mockDb.query.mockResolvedValueOnce({
        rows: [{ count: totalCount }]
      });

      const result = await userRepository.findAll(options);

      expect(result.users).toEqual(users);
      expect(result.meta.total).toBe(totalCount);
      expect(result.meta.page).toBe(options.page);
      expect(result.meta.limit).toBe(options.limit);
    });

    it('should filter users by role', async () => {
      const options = { page: 1, limit: 10, role: 'customer' };
      const users = userFixtures.multipleUsers.filter(u => u.role === 'customer');

      mockDb.query.mockResolvedValueOnce({
        rows: users
      });

      mockDb.query.mockResolvedValueOnce({
        rows: [{ count: users.length }]
      });

      const result = await userRepository.findAll(options);

      expect(result.users).toEqual(users);
    });

    it('should filter users by active status', async () => {
      const options = { page: 1, limit: 10, is_active: true };
      const users = userFixtures.multipleUsers.filter(u => u.is_active);

      mockDb.query.mockResolvedValueOnce({
        rows: users
      });

      mockDb.query.mockResolvedValueOnce({
        rows: [{ count: users.length }]
      });

      const result = await userRepository.findAll(options);

      expect(result.users).toEqual(users);
    });

    it('should search users by name', async () => {
      const options = { page: 1, limit: 10, search: 'John' };
      const users = userFixtures.multipleUsers.filter(u => 
        u.full_name.toLowerCase().includes('john')
      );

      mockDb.query.mockResolvedValueOnce({
        rows: users
      });

      mockDb.query.mockResolvedValueOnce({
        rows: [{ count: users.length }]
      });

      const result = await userRepository.findAll(options);

      expect(result.users).toEqual(users);
    });
  });

  describe('updateLastLogin', () => {
    it('should update last login timestamp', async () => {
      const userId = 1;
      const updatedUser = { ...userFixtures.customer, last_login_at: new Date() };

      mockDb.query.mockResolvedValueOnce({
        rows: [updatedUser]
      });

      const result = await userRepository.updateLastLogin(userId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        [userId]
      );
      expect(result).toEqual(updatedUser);
    });
  });

  describe('findByIds', () => {
    it('should find multiple users by IDs', async () => {
      const userIds = [1, 2, 3];
      const users = userFixtures.multipleUsers;

      mockDb.query.mockResolvedValueOnce({
        rows: users
      });

      const result = await userRepository.findByIds(userIds);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [userIds]
      );
      expect(result).toEqual(users);
    });

    it('should return empty array if no users found', async () => {
      const userIds = [999, 998];

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      const result = await userRepository.findByIds(userIds);

      expect(result).toEqual([]);
    });
  });
});





