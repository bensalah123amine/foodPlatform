#!/usr/bin/env ts-node

import { config } from 'dotenv';
import { Pool } from 'pg';
import { hashPassword } from '../src/shared/utils';
import { logger } from '../src/infrastructure/monitoring/logger';

// Load environment variables
config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'food_platform',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
};

const db = new Pool(dbConfig);

interface AdminUserData {
  email: string;
  phone: string;
  password: string;
  full_name: string;
  country_code: string;
  city_id: number;
  date_of_birth: string;
}

class AdminUserManager {
  private db: Pool;

  constructor(database: Pool) {
    this.db = database;
  }

  async createAdmin(userData: AdminUserData): Promise<any> {
    const client = await this.db.connect();
    
    try {
      await client.query('BEGIN');

      // Check if admin already exists
      const existingAdmin = await client.query(
        'SELECT id FROM users WHERE email = $1 OR role = $2',
        [userData.email, 'admin']
      );

      if (existingAdmin.rows.length > 0) {
        throw new Error('Admin user already exists');
      }

      // Hash password
      const hashedPassword = await hashPassword(userData.password);

      // Create admin user
      const result = await client.query(`
        INSERT INTO users (
          email, phone, password_hash, full_name, role, 
          country_code, city_id, date_of_birth, 
          is_active, is_verified, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        RETURNING id, email, phone, full_name, role, is_active, is_verified, created_at
      `, [
        userData.email,
        userData.phone,
        hashedPassword,
        userData.full_name,
        'admin',
        userData.country_code,
        userData.city_id,
        userData.date_of_birth,
        true, // is_active
        true  // is_verified
      ]);

      await client.query('COMMIT');

      const admin = result.rows[0];
      logger.info(`Admin user created successfully: ${admin.email}`);
      
      return {
        id: admin.id,
        email: admin.email,
        phone: admin.phone,
        full_name: admin.full_name,
        role: admin.role,
        is_active: admin.is_active,
        is_verified: admin.is_verified,
        created_at: admin.created_at
      };

    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to create admin user:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async updateAdminPassword(adminId: number, newPassword: string): Promise<void> {
    const client = await this.db.connect();
    
    try {
      await client.query('BEGIN');

      // Verify admin exists
      const admin = await client.query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [adminId, 'admin']
      );

      if (admin.rows.length === 0) {
        throw new Error('Admin user not found');
      }

      // Hash new password
      const hashedPassword = await hashPassword(newPassword);

      // Update password
      await client.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [hashedPassword, adminId]
      );

      await client.query('COMMIT');
      logger.info(`Admin password updated successfully for user ID: ${adminId}`);

    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to update admin password:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async updateAdminEmail(adminId: number, newEmail: string): Promise<void> {
    const client = await this.db.connect();
    
    try {
      await client.query('BEGIN');

      // Check if email already exists
      const existingUser = await client.query(
        'SELECT id FROM users WHERE email = $1 AND id != $2',
        [newEmail, adminId]
      );

      if (existingUser.rows.length > 0) {
        throw new Error('Email already exists');
      }

      // Verify admin exists
      const admin = await client.query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [adminId, 'admin']
      );

      if (admin.rows.length === 0) {
        throw new Error('Admin user not found');
      }

      // Update email
      await client.query(
        'UPDATE users SET email = $1, updated_at = NOW() WHERE id = $2',
        [newEmail, adminId]
      );

      await client.query('COMMIT');
      logger.info(`Admin email updated successfully for user ID: ${adminId}`);

    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to update admin email:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async deactivateAdmin(adminId: number): Promise<void> {
    const client = await this.db.connect();
    
    try {
      await client.query('BEGIN');

      // Verify admin exists
      const admin = await client.query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [adminId, 'admin']
      );

      if (admin.rows.length === 0) {
        throw new Error('Admin user not found');
      }

      // Deactivate admin
      await client.query(
        'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1',
        [adminId]
      );

      await client.query('COMMIT');
      logger.info(`Admin deactivated successfully for user ID: ${adminId}`);

    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to deactivate admin:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async activateAdmin(adminId: number): Promise<void> {
    const client = await this.db.connect();
    
    try {
      await client.query('BEGIN');

      // Verify admin exists
      const admin = await client.query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [adminId, 'admin']
      );

      if (admin.rows.length === 0) {
        throw new Error('Admin user not found');
      }

      // Activate admin
      await client.query(
        'UPDATE users SET is_active = true, updated_at = NOW() WHERE id = $1',
        [adminId]
      );

      await client.query('COMMIT');
      logger.info(`Admin activated successfully for user ID: ${adminId}`);

    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to activate admin:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async listAdmins(): Promise<any[]> {
    const client = await this.db.connect();
    
    try {
      const result = await client.query(`
        SELECT 
          id, email, phone, full_name, role, 
          is_active, is_verified, created_at, updated_at
        FROM users 
        WHERE role = 'admin'
        ORDER BY created_at DESC
      `);

      return result.rows.map(admin => ({
        id: admin.id,
        email: admin.email,
        phone: admin.phone,
        full_name: admin.full_name,
        role: admin.role,
        is_active: admin.is_active,
        is_verified: admin.is_verified,
        created_at: admin.created_at,
        updated_at: admin.updated_at
      }));

    } finally {
      client.release();
    }
  }

  async getAdminById(adminId: number): Promise<any | null> {
    const client = await this.db.connect();
    
    try {
      const result = await client.query(`
        SELECT 
          id, email, phone, full_name, role, 
          is_active, is_verified, created_at, updated_at
        FROM users 
        WHERE id = $1 AND role = 'admin'
      `, [adminId]);

      if (result.rows.length === 0) {
        return null;
      }

      const admin = result.rows[0];
      return {
        id: admin.id,
        email: admin.email,
        phone: admin.phone,
        full_name: admin.full_name,
        role: admin.role,
        is_active: admin.is_active,
        is_verified: admin.is_verified,
        created_at: admin.created_at,
        updated_at: admin.updated_at
      };

    } finally {
      client.release();
    }
  }

  async deleteAdmin(adminId: number): Promise<void> {
    const client = await this.db.connect();
    
    try {
      await client.query('BEGIN');

      // Verify admin exists
      const admin = await client.query(
        'SELECT id FROM users WHERE id = $1 AND role = $2',
        [adminId, 'admin']
      );

      if (admin.rows.length === 0) {
        throw new Error('Admin user not found');
      }

      // Check if this is the last admin
      const adminCount = await client.query(
        'SELECT COUNT(*) FROM users WHERE role = $1 AND is_active = true',
        ['admin']
      );

      if (parseInt(adminCount.rows[0].count) <= 1) {
        throw new Error('Cannot delete the last active admin user');
      }

      // Soft delete admin (set is_active to false)
      await client.query(
        'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1',
        [adminId]
      );

      await client.query('COMMIT');
      logger.info(`Admin soft deleted successfully for user ID: ${adminId}`);

    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to delete admin:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  async generateRandomPassword(length: number = 16): Promise<string> {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    return password;
  }

  async validateAdminData(userData: AdminUserData): Promise<string[]> {
    const errors: string[] = [];

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userData.email)) {
      errors.push('Invalid email format');
    }

    // Phone validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(userData.phone)) {
      errors.push('Invalid phone number format');
    }

    // Password validation
    if (userData.password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(userData.password)) {
      errors.push('Password must contain at least one lowercase letter, one uppercase letter, and one number');
    }

    // Name validation
    if (userData.full_name.trim().length < 2) {
      errors.push('Full name must be at least 2 characters long');
    }

    // Date validation
    const birthDate = new Date(userData.date_of_birth);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    
    if (age < 18 || age > 100) {
      errors.push('Age must be between 18 and 100 years');
    }

    return errors;
  }
}

async function runAdminManager() {
  const adminManager = new AdminUserManager(db);
  
  try {
    const command = process.argv[2];
    const options = process.argv.slice(3);

    switch (command) {
      case 'create':
        if (options.length < 7) {
          logger.error('Usage: create <email> <phone> <password> <full_name> <country_code> <city_id> <date_of_birth>');
          process.exit(1);
        }

        const userData: AdminUserData = {
          email: options[0],
          phone: options[1],
          password: options[2],
          full_name: options[3],
          country_code: options[4],
          city_id: parseInt(options[5]),
          date_of_birth: options[6]
        };

        // Validate data
        const validationErrors = await adminManager.validateAdminData(userData);
        if (validationErrors.length > 0) {
          logger.error('Validation errors:', validationErrors);
          process.exit(1);
        }

        const admin = await adminManager.createAdmin(userData);
        logger.info('Admin created successfully:', admin);
        break;

      case 'create-random':
        const randomPassword = await adminManager.generateRandomPassword();
        const randomUserData: AdminUserData = {
          email: options[0] || 'admin@foodplatform.com',
          phone: options[1] || '+1234567890',
          password: randomPassword,
          full_name: options[2] || 'System Administrator',
          country_code: options[3] || 'US',
          city_id: parseInt(options[4]) || 1,
          date_of_birth: options[5] || '1985-01-01'
        };

        const randomAdmin = await adminManager.createAdmin(randomUserData);
        logger.info('Admin created successfully:', randomAdmin);
        logger.info(`Generated password: ${randomPassword}`);
        break;

      case 'list':
        const admins = await adminManager.listAdmins();
        logger.info('Admin users:');
        admins.forEach(admin => {
          logger.info(`- ID: ${admin.id}, Email: ${admin.email}, Name: ${admin.full_name}, Active: ${admin.is_active}`);
        });
        break;

      case 'get':
        const adminId = parseInt(options[0]);
        if (!adminId) {
          logger.error('Admin ID is required');
          process.exit(1);
        }

        const admin = await adminManager.getAdminById(adminId);
        if (admin) {
          logger.info('Admin details:', admin);
        } else {
          logger.error('Admin not found');
          process.exit(1);
        }
        break;

      case 'update-password':
        const updateAdminId = parseInt(options[0]);
        const newPassword = options[1];
        
        if (!updateAdminId || !newPassword) {
          logger.error('Usage: update-password <admin_id> <new_password>');
          process.exit(1);
        }

        await adminManager.updateAdminPassword(updateAdminId, newPassword);
        break;

      case 'update-email':
        const emailAdminId = parseInt(options[0]);
        const newEmail = options[1];
        
        if (!emailAdminId || !newEmail) {
          logger.error('Usage: update-email <admin_id> <new_email>');
          process.exit(1);
        }

        await adminManager.updateAdminEmail(emailAdminId, newEmail);
        break;

      case 'activate':
        const activateAdminId = parseInt(options[0]);
        if (!activateAdminId) {
          logger.error('Admin ID is required');
          process.exit(1);
        }

        await adminManager.activateAdmin(activateAdminId);
        break;

      case 'deactivate':
        const deactivateAdminId = parseInt(options[0]);
        if (!deactivateAdminId) {
          logger.error('Admin ID is required');
          process.exit(1);
        }

        await adminManager.deactivateAdmin(deactivateAdminId);
        break;

      case 'delete':
        const deleteAdminId = parseInt(options[0]);
        if (!deleteAdminId) {
          logger.error('Admin ID is required');
          process.exit(1);
        }

        await adminManager.deleteAdmin(deleteAdminId);
        break;

      default:
        logger.info('Usage: npm run create-admin [command] [options]');
        logger.info('Commands:');
        logger.info('  create <email> <phone> <password> <full_name> <country_code> <city_id> <date_of_birth>');
        logger.info('  create-random [email] [phone] [full_name] [country_code] [city_id] [date_of_birth]');
        logger.info('  list');
        logger.info('  get <admin_id>');
        logger.info('  update-password <admin_id> <new_password>');
        logger.info('  update-email <admin_id> <new_email>');
        logger.info('  activate <admin_id>');
        logger.info('  deactivate <admin_id>');
        logger.info('  delete <admin_id>');
        break;
    }
  } catch (error) {
    logger.error('Admin management process failed:', error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

// Run admin manager if this script is executed directly
if (require.main === module) {
  runAdminManager()
    .then(() => {
      logger.info('Admin management process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Admin management process failed:', error);
      process.exit(1);
    });
}

export { AdminUserManager };





