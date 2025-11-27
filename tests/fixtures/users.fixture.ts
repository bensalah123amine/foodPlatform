import { User } from '@/shared/types';

export const userFixtures = {
  /**
   * Basic customer user
   */
  customer: {
    id: 1,
    email: 'customer@example.com',
    phone: '+1234567890',
    password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', // 'password123'
    full_name: 'John Customer',
    role: 'customer',
    is_active: true,
    is_verified: true,
    country_code: 'US',
    city_id: 1,
    date_of_birth: new Date('1990-01-01'),
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01')
  } as User,

  /**
   * Admin user
   */
  admin: {
    id: 2,
    email: 'admin@example.com',
    phone: '+1234567891',
    password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', // 'password123'
    full_name: 'Admin User',
    role: 'admin',
    is_active: true,
    is_verified: true,
    country_code: 'US',
    city_id: 1,
    date_of_birth: new Date('1985-05-15'),
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01')
  } as User,

  /**
   * Restaurant owner user
   */
  restaurantOwner: {
    id: 3,
    email: 'owner@restaurant.com',
    phone: '+1234567892',
    password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', // 'password123'
    full_name: 'Restaurant Owner',
    role: 'restaurant_owner',
    is_active: true,
    is_verified: true,
    country_code: 'US',
    city_id: 1,
    date_of_birth: new Date('1988-03-20'),
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01')
  } as User,

  /**
   * Delivery driver user
   */
  deliveryDriver: {
    id: 4,
    email: 'driver@example.com',
    phone: '+1234567893',
    password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', // 'password123'
    full_name: 'Delivery Driver',
    role: 'delivery_driver',
    is_active: true,
    is_verified: true,
    country_code: 'US',
    city_id: 1,
    date_of_birth: new Date('1992-07-10'),
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01')
  } as User,

  /**
   * Unverified user
   */
  unverifiedUser: {
    id: 5,
    email: 'unverified@example.com',
    phone: '+1234567894',
    password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', // 'password123'
    full_name: 'Unverified User',
    role: 'customer',
    is_active: true,
    is_verified: false,
    country_code: 'US',
    city_id: 1,
    date_of_birth: new Date('1995-12-25'),
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01')
  } as User,

  /**
   * Inactive user
   */
  inactiveUser: {
    id: 6,
    email: 'inactive@example.com',
    phone: '+1234567895',
    password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K', // 'password123'
    full_name: 'Inactive User',
    role: 'customer',
    is_active: false,
    is_verified: true,
    country_code: 'US',
    city_id: 1,
    date_of_birth: new Date('1980-08-15'),
    created_at: new Date('2023-01-01'),
    updated_at: new Date('2023-01-01')
  } as User,

  /**
   * Multiple users for bulk operations
   */
  multipleUsers: [
    {
      id: 10,
      email: 'user1@example.com',
      phone: '+1234567801',
      password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K',
      full_name: 'User One',
      role: 'customer',
      is_active: true,
      is_verified: true,
      country_code: 'US',
      city_id: 1,
      date_of_birth: new Date('1990-01-01'),
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    },
    {
      id: 11,
      email: 'user2@example.com',
      phone: '+1234567802',
      password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K',
      full_name: 'User Two',
      role: 'customer',
      is_active: true,
      is_verified: true,
      country_code: 'US',
      city_id: 1,
      date_of_birth: new Date('1991-02-02'),
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    },
    {
      id: 12,
      email: 'user3@example.com',
      phone: '+1234567803',
      password_hash: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8KzKz2K',
      full_name: 'User Three',
      role: 'customer',
      is_active: true,
      is_verified: true,
      country_code: 'US',
      city_id: 1,
      date_of_birth: new Date('1992-03-03'),
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    }
  ] as User[],

  /**
   * User registration data
   */
  registrationData: {
    email: 'newuser@example.com',
    phone: '+1234567899',
    password: 'NewPassword123!',
    full_name: 'New User',
    country_code: 'US',
    city_id: 1,
    date_of_birth: '1995-06-15'
  },

  /**
   * User update data
   */
  updateData: {
    full_name: 'Updated Name',
    phone: '+1234567898',
    date_of_birth: '1990-12-25'
  },

  /**
   * User login credentials
   */
  loginCredentials: {
    email: 'customer@example.com',
    password: 'password123'
  },

  /**
   * Invalid login credentials
   */
  invalidLoginCredentials: {
    email: 'customer@example.com',
    password: 'wrongpassword'
  },

  /**
   * Password change data
   */
  passwordChangeData: {
    current_password: 'password123',
    new_password: 'NewPassword123!',
    confirm_password: 'NewPassword123!'
  }
};
