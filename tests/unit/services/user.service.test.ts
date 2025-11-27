import { UserService } from '@/core/services/user.service';
import { DatabaseHelper } from '../../helpers/database.helper';
import { userFixtures } from '../../fixtures/users.fixture';
import { NotFoundError, ConflictError } from '@/shared/errors';

// Mock dependencies
jest.mock('@/infrastructure/database/connection');

describe('UserService', () => {
  let userService: UserService;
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
    
    userService = new UserService();
  });

  describe('create', () => {
    it('should create a new user successfully', async () => {
      const userData = userFixtures.registrationData;
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userService.create(userData);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining([
          userData.email,
          userData.phone,
          expect.any(String), // hashed password
          userData.full_name,
          userData.country_code,
          userData.city_id,
          userData.date_of_birth,
          'customer' // default role
        ])
      );
      expect(result).toEqual(expectedUser);
    });

    it('should create user with custom role', async () => {
      const userData = { ...userFixtures.registrationData, role: 'admin' };
      const expectedUser = { ...userFixtures.customer, role: 'admin' };

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userService.create(userData);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining([userData.role])
      );
      expect(result.role).toBe('admin');
    });

    it('should throw ConflictError if user already exists', async () => {
      const userData = userFixtures.registrationData;
      
      mockDb.query.mockRejectedValueOnce({
        code: '23505', // PostgreSQL unique violation error code
        constraint: 'users_email_key'
      });

      await expect(userService.create(userData)).rejects.toThrow(ConflictError);
    });

    it('should hash password before storing', async () => {
      const userData = userFixtures.registrationData;
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      await userService.create(userData);

      const insertCall = mockDb.query.mock.calls[0];
      const hashedPassword = insertCall[1][2]; // password is the 3rd parameter
      
      expect(hashedPassword).not.toBe(userData.password);
      expect(hashedPassword).toMatch(/^\$2[aby]\$\d+\$/); // bcrypt hash format
    });
  });

  describe('findById', () => {
    it('should find user by ID successfully', async () => {
      const userId = 1;
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userService.findById(userId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [userId]
      );
      expect(result).toEqual(expectedUser);
    });

    it('should return null if user not found', async () => {
      const userId = 999;

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      const result = await userService.findById(userId);

      expect(result).toBeNull();
    });
  });

  describe('findByEmailOrPhone', () => {
    it('should find user by email', async () => {
      const email = 'customer@example.com';
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userService.findByEmailOrPhone(email, null);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [email]
      );
      expect(result).toEqual(expectedUser);
    });

    it('should find user by phone', async () => {
      const phone = '+1234567890';
      const expectedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [expectedUser]
      });

      const result = await userService.findByEmailOrPhone(null, phone);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT'),
        [phone]
      );
      expect(result).toEqual(expectedUser);
    });

    it('should return null if user not found', async () => {
      const email = 'nonexistent@example.com';

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      const result = await userService.findByEmailOrPhone(email, null);

      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update user successfully', async () => {
      const userId = 1;
      const updateData = userFixtures.updateData;
      const updatedUser = { ...userFixtures.customer, ...updateData };

      mockDb.query.mockResolvedValueOnce({
        rows: [updatedUser]
      });

      const result = await userService.update(userId, updateData);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        expect.arrayContaining([userId])
      );
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundError if user not found', async () => {
      const userId = 999;
      const updateData = userFixtures.updateData;

      mockDb.query.mockResolvedValueOnce({
        rows: []
      });

      await expect(userService.update(userId, updateData)).rejects.toThrow(NotFoundError);
    });

    it('should hash password if provided in update data', async () => {
      const userId = 1;
      const updateData = { password: 'NewPassword123!' };
      const updatedUser = userFixtures.customer;

      mockDb.query.mockResolvedValueOnce({
        rows: [updatedUser]
      });

      await userService.update(userId, updateData);

      const updateCall = mockDb.query.mock.calls[0];
      const hashedPassword = updateCall[1].find((param: any) => 
        typeof param === 'string' && param.match(/^\$2[aby]\$\d+\$/)
      );
      
      expect(hashedPassword).toBeDefined();
      expect(hashedPassword).not.toBe(updateData.password);
    });
  });

  describe('delete', () => {
    it('should soft delete user successfully', async () => {
      const userId = 1;

      mockDb.query.mockResolvedValueOnce({
        rowCount: 1
      });

      await userService.delete(userId);

      expect(mockDb.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        expect.arrayContaining([userId])
      );
    });

    it('should throw NotFoundError if user not found', async () => {
      const userId = 999;

      mockDb.query.mockResolvedValueOnce({
        rowCount: 0
      });

      await expect(userService.delete(userId)).rejects.toThrow(NotFoundError);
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

      const result = await userService.getUserStats(userId);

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

      const result = await userService.getUserStats(userId);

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

      const result = await userService.getProfileWithAddresses(userId);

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

      const result = await userService.getProfileWithAddresses(userId);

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

      const result = await userService.findAll(options);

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

      const result = await userService.findAll(options);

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

      const result = await userService.findAll(options);

      expect(result.users).toEqual(users);
    });
  });
});





