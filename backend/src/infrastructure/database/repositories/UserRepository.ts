import { BaseRepository } from './BaseRepository';
import { User } from '../../../core/domain/entities/User';

export class UserRepository extends BaseRepository<User> {
  constructor() {
    super('users');
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    const result = await this.query(
      'SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email]
    );
    return result.rows[0] || null;
  }

  /**
   * Find user by phone
   */
  async findByPhone(phone: string): Promise<User | null> {
    const result = await this.query(
      'SELECT * FROM users WHERE phone = $1 AND deleted_at IS NULL',
      [phone]
    );
    return result.rows[0] || null;
  }

  /**
   * Find users by role
   */
  async findByRole(role: string, options: { page?: number; limit?: number } = {}): Promise<{ users: User[]; meta: any }> {
    const { page = 1, limit = 10 } = options;
    const offset = (page - 1) * limit;

    const countResult = await this.query(
      'SELECT COUNT(*) FROM users WHERE role = $1 AND deleted_at IS NULL',
      [role]
    );
    const total = parseInt(countResult.rows[0].count);

    const usersResult = await this.query(
      `SELECT * FROM users WHERE role = $1 AND deleted_at IS NULL 
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [role, limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return { users: usersResult.rows, meta };
  }

  /**
   * Search users by name or email
   */
  async search(query: string, options: { page?: number; limit?: number } = {}): Promise<{ users: User[]; meta: any }> {
    const { page = 1, limit = 10 } = options;
    const offset = (page - 1) * limit;
    const searchTerm = `%${query}%`;

    const countResult = await this.query(
      'SELECT COUNT(*) FROM users WHERE (full_name ILIKE $1 OR email ILIKE $1) AND deleted_at IS NULL',
      [searchTerm]
    );
    const total = parseInt(countResult.rows[0].count);

    const usersResult = await this.query(
      `SELECT * FROM users WHERE (full_name ILIKE $1 OR email ILIKE $1) AND deleted_at IS NULL 
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [searchTerm, limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return { users: usersResult.rows, meta };
  }

  /**
   * Update user's last login
   */
  async updateLastLogin(id: number): Promise<void> {
    await this.query(
      'UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1',
      [id]
    );
  }

  /**
   * Update user's verification status
   */
  async updateVerificationStatus(id: number, emailVerified?: boolean, phoneVerified?: boolean): Promise<User> {
    const updates: string[] = [];
    const params: any[] = [id];
    let paramIndex = 2;

    if (emailVerified !== undefined) {
      updates.push(`email_verified_at = ${emailVerified ? 'NOW()' : 'NULL'}`);
    }

    if (phoneVerified !== undefined) {
      updates.push(`phone_verified_at = ${phoneVerified ? 'NOW()' : 'NULL'}`);
    }

    if (updates.length === 0) {
      throw new Error('No verification status to update');
    }

    updates.push('updated_at = NOW()');

    const result = await this.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $1 RETURNING *`,
      params
    );

    return result.rows[0];
  }

  /**
   * Get user statistics
   */
  async getUserStats(id: number): Promise<{
    totalOrders: number;
    totalSpent: number;
    favoriteRestaurants: number;
    totalReviews: number;
  }> {
    const statsResult = await this.query(
      `SELECT 
        COUNT(DISTINCT o.id) as total_orders,
        COALESCE(SUM(o.total_amount), 0) as total_spent,
        COUNT(DISTINCT uf.restaurant_id) as favorite_restaurants,
        COUNT(DISTINCT r.id) as total_reviews
       FROM users u
       LEFT JOIN orders o ON u.id = o.user_id AND o.status = 'delivered'
       LEFT JOIN user_favorites uf ON u.id = uf.user_id
       LEFT JOIN reviews r ON u.id = r.user_id AND r.deleted_at IS NULL
       WHERE u.id = $1`,
      [id]
    );

    return {
      totalOrders: parseInt(statsResult.rows[0].total_orders) || 0,
      totalSpent: parseFloat(statsResult.rows[0].total_spent) || 0,
      favoriteRestaurants: parseInt(statsResult.rows[0].favorite_restaurants) || 0,
      totalReviews: parseInt(statsResult.rows[0].total_reviews) || 0,
    };
  }

  /**
   * Get user profile with addresses
   */
  async getProfileWithAddresses(id: number): Promise<User & { addresses: any[] }> {
    const userResult = await this.query(
      'SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL',
      [id]
    );

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const addressesResult = await this.query(
      'SELECT * FROM user_addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [id]
    );

    return {
      ...userResult.rows[0],
      addresses: addressesResult.rows,
    };
  }
}
