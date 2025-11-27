import { db } from '@/infrastructure/database/connection';
import { User } from '@/shared/types';
import { NotFoundError, ConflictError } from '@/shared/errors';
import { hashPassword, comparePassword } from '@/shared/utils';

export class UserService {
  async create(userData: any): Promise<User> {
    const { email, phone, password, full_name, country_code, city_id, date_of_birth, role = 'customer' } = userData;

    // Check if user already exists
    const existingUser = await this.findByEmailOrPhone(email, phone);
    if (existingUser) {
      throw new ConflictError('User already exists with this email or phone');
    }

    // Hash password
    const password_hash = await hashPassword(password);

    // Create user
    const result = await db.query(
      `INSERT INTO users (email, phone, password_hash, full_name, country_code, city_id, date_of_birth, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, email, phone, full_name, role, is_active, is_verified, created_at, updated_at`,
      [email, phone, password_hash, full_name, country_code, city_id, date_of_birth, role]
    );

    return result.rows[0];
  }

  async findById(id: number): Promise<User | null> {
    const result = await db.query(
      'SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );

    return result.rows[0] || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const result = await db.query(
      'SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email]
    );

    return result.rows[0] || null;
  }

  async findByPhone(phone: string): Promise<User | null> {
    const result = await db.query(
      'SELECT * FROM users WHERE phone = $1 AND deleted_at IS NULL',
      [phone]
    );

    return result.rows[0] || null;
  }

  async findByEmailOrPhone(email?: string, phone?: string): Promise<User | null> {
    if (email && phone) {
      const result = await db.query(
        'SELECT * FROM users WHERE (email = $1 OR phone = $2) AND deleted_at IS NULL',
        [email, phone]
      );
      return result.rows[0] || null;
    } else if (email) {
      return this.findByEmail(email);
    } else if (phone) {
      return this.findByPhone(phone);
    }
    return null;
  }

  async update(id: number, updateData: any): Promise<User> {
    const fields = Object.keys(updateData);
    const values = Object.values(updateData);
    
    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
    const query = `UPDATE users SET ${setClause}, updated_at = NOW() WHERE id = $1 RETURNING *`;

    const result = await db.query(query, [id, ...values]);

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    return result.rows[0];
  }

  async updatePassword(id: number, newPassword: string): Promise<void> {
    const password_hash = await hashPassword(newPassword);
    
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [password_hash, id]
    );
  }

  async updateStatus(id: number, isActive: boolean): Promise<User> {
    const result = await db.query(
      'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [isActive, id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    return result.rows[0];
  }

  async delete(id: number): Promise<void> {
    const result = await db.query(
      'UPDATE users SET deleted_at = NOW() WHERE id = $1',
      [id]
    );

    if (result.rowCount === 0) {
      throw new NotFoundError('User not found');
    }
  }

  async findAll(options: {
    page?: number;
    limit?: number;
    role?: string;
    is_active?: boolean;
    search?: string;
  } = {}): Promise<{ users: User[]; meta: any }> {
    const { page = 1, limit = 10, role, is_active, search } = options;
    const offset = (page - 1) * limit;

    let whereConditions = ['deleted_at IS NULL'];
    let params: any[] = [];
    let paramIndex = 1;

    if (role) {
      whereConditions.push(`role = $${paramIndex}`);
      params.push(role);
      paramIndex++;
    }

    if (is_active !== undefined) {
      whereConditions.push(`is_active = $${paramIndex}`);
      params.push(is_active);
      paramIndex++;
    }

    if (search) {
      whereConditions.push(`(full_name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR phone ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(
      `SELECT COUNT(*) FROM users WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get users
    const usersResult = await db.query(
      `SELECT * FROM users WHERE ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return {
      users: usersResult.rows,
      meta,
    };
  }

  async getAddresses(userId: number): Promise<any[]> {
    const result = await db.query(
      'SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [userId]
    );

    return result.rows;
  }

  async addAddress(userId: number, addressData: any): Promise<any> {
    const { label, address_line1, address_line2, city_id, postal_code, latitude, longitude, is_default = false } = addressData;

    // If this is set as default, unset other default addresses
    if (is_default) {
      await db.query(
        'UPDATE user_addresses SET is_default = false WHERE user_id = $1',
        [userId]
      );
    }

    const result = await db.query(
      `INSERT INTO user_addresses (user_id, label, address_line1, address_line2, city_id, postal_code, latitude, longitude, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [userId, label, address_line1, address_line2, city_id, postal_code, latitude, longitude, is_default]
    );

    return result.rows[0];
  }

  async updateAddress(userId: number, addressId: number, addressData: any): Promise<any> {
    const { label, address_line1, address_line2, city_id, postal_code, latitude, longitude, is_default } = addressData;

    // If this is set as default, unset other default addresses
    if (is_default) {
      await db.query(
        'UPDATE user_addresses SET is_default = false WHERE user_id = $1 AND id != $2',
        [userId, addressId]
      );
    }

    const fields = Object.keys(addressData);
    const values = Object.values(addressData);
    
    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    const setClause = fields.map((field, index) => `${field} = $${index + 3}`).join(', ');
    const query = `UPDATE user_addresses SET ${setClause}, updated_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING *`;

    const result = await db.query(query, [addressId, userId, ...values]);

    if (result.rows.length === 0) {
      throw new NotFoundError('Address not found');
    }

    return result.rows[0];
  }

  async deleteAddress(userId: number, addressId: number): Promise<void> {
    const result = await db.query(
      'DELETE FROM user_addresses WHERE id = $1 AND user_id = $2',
      [addressId, userId]
    );

    if (result.rowCount === 0) {
      throw new NotFoundError('Address not found');
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    // Get user current password
    const result = await db.query(
      'SELECT password_hash FROM users WHERE id = $1 AND is_active = true',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = result.rows[0];

    // Verify current password
    const isCurrentPasswordValid = await comparePassword(currentPassword, user.password_hash);
    if (!isCurrentPasswordValid) {
      throw new AuthenticationError('Current password is incorrect');
    }

    // Hash new password
    const password_hash = await hashPassword(newPassword);

    // Update password
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [password_hash, userId]
    );
  }

  /**
   * Get user profile with addresses
   */
  async getProfile(userId: number): Promise<any> {
    const userResult = await db.query(
      'SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL',
      [userId]
    );

    if (userResult.rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    const user = userResult.rows[0];
    
    // Get user addresses
    const addressesResult = await db.query(
      'SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [userId]
    );

    return {
      ...user,
      addresses: addressesResult.rows
    };
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: number, profileData: any): Promise<User> {
    const allowedFields = ['full_name', 'email', 'phone', 'date_of_birth', 'avatar'];
    const updateData: any = {};

    // Filter allowed fields
    Object.keys(profileData).forEach(key => {
      if (allowedFields.includes(key) && profileData[key] !== undefined) {
        updateData[key] = profileData[key];
      }
    });

    if (Object.keys(updateData).length === 0) {
      throw new Error('No valid fields to update');
    }

    return this.update(userId, updateData);
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId: number): Promise<any> {
    // Get order statistics
    const orderStats = await db.query(`
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount END), 0) as total_spent
      FROM orders 
      WHERE user_id = $1
    `, [userId]);

    // Get favorite restaurants count
    const favoritesCount = await db.query(`
      SELECT COUNT(*) as favorites_count
      FROM user_favorites 
      WHERE user_id = $1
    `, [userId]);

    // Get reviews count
    const reviewsCount = await db.query(`
      SELECT COUNT(*) as reviews_count
      FROM reviews 
      WHERE user_id = $1 AND deleted_at IS NULL
    `, [userId]);

    return {
      orders: orderStats.rows[0],
      favorites: favoritesCount.rows[0],
      reviews: reviewsCount.rows[0]
    };
  }
}

export const userService = new UserService();


