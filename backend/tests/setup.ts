import { config } from 'dotenv';
import { Pool } from 'pg';

// Load test environment variables
config({ path: '.env.test' });

// Test database configuration
const testDbConfig = {
  host: process.env.TEST_DB_HOST || 'localhost',
  port: parseInt(process.env.TEST_DB_PORT || '5432'),
  database: process.env.TEST_DB_NAME || 'food_platform_test',
  user: process.env.TEST_DB_USER || 'postgres',
  password: process.env.TEST_DB_PASSWORD || 'password',
};

// Create test database connection
export const testDb = new Pool(testDbConfig);

// Global test setup
beforeAll(async () => {
  // Connect to test database
  await testDb.connect();
  
  // Run database migrations for test database
  // This would typically run your migration scripts
});

// Global test teardown
afterAll(async () => {
  // Clean up test database
  await testDb.query('DROP SCHEMA IF EXISTS public CASCADE');
  await testDb.query('CREATE SCHEMA public');
  
  // Close database connection
  await testDb.end();
});

// Clean up after each test
afterEach(async () => {
  // Clean up test data after each test
  const tables = [
    'order_items',
    'orders',
    'reviews',
    'user_favorites',
    'user_addresses',
    'users',
    'restaurants',
    'menu_items',
    'categories',
    'cities',
    'countries'
  ];
  
  for (const table of tables) {
    try {
      await testDb.query(`DELETE FROM ${table}`);
    } catch (error) {
      // Table might not exist, ignore error
    }
  }
});

// Mock external services
jest.mock('@/infrastructure/cache/redis.client', () => ({
  redisClient: {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    exists: jest.fn(),
  },
}));

jest.mock('@/core/services/email.service', () => ({
  emailService: {
    sendEmail: jest.fn().mockResolvedValue(true),
    sendVerificationEmail: jest.fn().mockResolvedValue(true),
  },
}));

jest.mock('@/core/services/sms.service', () => ({
  smsService: {
    sendSMS: jest.fn().mockResolvedValue(true),
    sendOTP: jest.fn().mockResolvedValue(true),
  },
}));

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret';
process.env.ENCRYPTION_KEY = 'test-encryption-key-32-chars-long';
