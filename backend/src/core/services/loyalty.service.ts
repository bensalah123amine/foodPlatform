import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';
import { NotFoundError, ValidationError, InsufficientPointsError } from '../../shared/errors';

export interface LoyaltyTransaction {
  user_id: number;
  points: number;
  transaction_type: 'earned' | 'redeemed' | 'expired' | 'bonus';
  order_id?: number;
  description: string;
  expires_at?: Date;
}

export interface LoyaltyBalance {
  user_id: number;
  total_points: number;
  available_points: number;
  expired_points: number;
  pending_points: number;
}

export interface RedemptionRequest {
  user_id: number;
  points_to_redeem: number;
  redemption_type: 'discount' | 'free_item' | 'cashback';
  order_id?: number;
  description: string;
}

export class LoyaltyService {
  private readonly POINTS_PER_DOLLAR = 10; // 10 points per $1 spent
  private readonly POINT_VALUE = 0.01; // $0.01 per point
  private readonly POINTS_EXPIRY_MONTHS = 12; // Points expire after 12 months

  /**
   * Add points to user account
   */
  async addPoints(transaction: LoyaltyTransaction): Promise<any> {
    try {
      const { user_id, points, transaction_type, order_id, description, expires_at } = transaction;

      // Validate user exists
      await this.validateUser(user_id);

      // Calculate expiry date if not provided
      const expiryDate = expires_at || this.calculateExpiryDate();

      // Start transaction
      const client = await db.getClient();
      await client.query('BEGIN');

      try {
        // Add points transaction
        const transactionResult = await client.query(`
          INSERT INTO loyalty_transactions (
            user_id, points, transaction_type, order_id, description, expires_at, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
          RETURNING *
        `, [user_id, points, transaction_type, order_id, description, expiryDate]);

        // Update user balance
        await this.updateUserBalance(client, user_id, points);

        await client.query('COMMIT');

        logger.info(`Loyalty points added for user ${user_id}`, {
          user_id,
          points,
          transaction_type,
          order_id
        });

        return transactionResult.rows[0];
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error(`Failed to add points for user ${transaction.user_id}:`, error);
      throw new Error(`Failed to add points: ${error.message}`);
    }
  }

  /**
   * Redeem points from user account
   */
  async redeemPoints(redemption: RedemptionRequest): Promise<any> {
    try {
      const { user_id, points_to_redeem, redemption_type, order_id, description } = redemption;

      // Validate user exists
      await this.validateUser(user_id);

      // Check if user has enough points
      const balance = await this.getBalance(user_id);
      if (balance.available_points < points_to_redeem) {
        throw new InsufficientPointsError('Insufficient loyalty points');
      }

      // Start transaction
      const client = await db.getClient();
      await client.query('BEGIN');

      try {
        // Create redemption transaction
        const redemptionResult = await client.query(`
          INSERT INTO loyalty_transactions (
            user_id, points, transaction_type, order_id, description, created_at
          ) VALUES ($1, $2, 'redeemed', $3, $4, NOW())
          RETURNING *
        `, [user_id, -points_to_redeem, order_id, description]);

        // Update user balance
        await this.updateUserBalance(client, user_id, -points_to_redeem);

        await client.query('COMMIT');

        logger.info(`Loyalty points redeemed for user ${user_id}`, {
          user_id,
          points_redeemed: points_to_redeem,
          redemption_type,
          order_id
        });

        return redemptionResult.rows[0];
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error(`Failed to redeem points for user ${redemption.user_id}:`, error);
      throw new Error(`Failed to redeem points: ${error.message}`);
    }
  }

  /**
   * Get user loyalty balance
   */
  async getBalance(user_id: number): Promise<LoyaltyBalance> {
    try {
      // Get current balance
      const balanceResult = await db.query(`
        SELECT COALESCE(SUM(points), 0) as total_points
        FROM loyalty_transactions
        WHERE user_id = $1
      `, [user_id]);

      const totalPoints = parseInt(balanceResult.rows[0].total_points);

      // Get expired points
      const expiredResult = await db.query(`
        SELECT COALESCE(SUM(points), 0) as expired_points
        FROM loyalty_transactions
        WHERE user_id = $1 AND expires_at < NOW() AND transaction_type = 'earned'
      `, [user_id]);

      const expiredPoints = parseInt(expiredResult.rows[0].expired_points);

      // Get pending points (from recent orders)
      const pendingResult = await db.query(`
        SELECT COALESCE(SUM(points), 0) as pending_points
        FROM loyalty_transactions
        WHERE user_id = $1 AND transaction_type = 'earned' AND expires_at > NOW()
          AND created_at > NOW() - INTERVAL '7 days'
      `, [user_id]);

      const pendingPoints = parseInt(pendingResult.rows[0].pending_points);

      const availablePoints = Math.max(0, totalPoints - expiredPoints);

      return {
        user_id,
        total_points: totalPoints,
        available_points: availablePoints,
        expired_points: expiredPoints,
        pending_points: pendingPoints
      };
    } catch (error) {
      logger.error(`Failed to get balance for user ${user_id}:`, error);
      throw new Error(`Failed to get balance: ${error.message}`);
    }
  }

  /**
   * Expire old points
   */
  async expirePoints(): Promise<number> {
    try {
      const result = await db.query(`
        UPDATE loyalty_transactions 
        SET status = 'expired', updated_at = NOW()
        WHERE transaction_type = 'earned' 
          AND expires_at < NOW() 
          AND status = 'active'
        RETURNING user_id, points
      `);

      const expiredCount = result.rowCount || 0;

      // Update user balances for affected users
      if (expiredCount > 0) {
        const affectedUsers = [...new Set(result.rows.map(row => row.user_id))];
        
        for (const user_id of affectedUsers) {
          await this.recalculateUserBalance(user_id);
        }
      }

      logger.info(`Expired ${expiredCount} loyalty point transactions`);
      return expiredCount;
    } catch (error) {
      logger.error('Failed to expire points:', error);
      throw new Error(`Failed to expire points: ${error.message}`);
    }
  }

  /**
   * Calculate points for order
   */
  async calculateOrderPoints(order_id: number): Promise<number> {
    try {
      const orderResult = await db.query(`
        SELECT total_amount, user_id
        FROM orders
        WHERE id = $1 AND status = 'completed'
      `, [order_id]);

      if (orderResult.rows.length === 0) {
        throw new NotFoundError('Order not found or not completed');
      }

      const order = orderResult.rows[0];
      const points = Math.floor(order.total_amount * this.POINTS_PER_DOLLAR);

      return points;
    } catch (error) {
      logger.error(`Failed to calculate points for order ${order_id}:`, error);
      throw new Error(`Failed to calculate points: ${error.message}`);
    }
  }

  /**
   * Award points for completed order
   */
  async awardOrderPoints(order_id: number): Promise<any> {
    try {
      const points = await this.calculateOrderPoints(order_id);
      
      if (points <= 0) {
        return null;
      }

      const orderResult = await db.query(`
        SELECT user_id, total_amount
        FROM orders
        WHERE id = $1
      `, [order_id]);

      const order = orderResult.rows[0];

      const transaction: LoyaltyTransaction = {
        user_id: order.user_id,
        points,
        transaction_type: 'earned',
        order_id,
        description: `Points earned for order #${order_id} ($${order.total_amount})`
      };

      return await this.addPoints(transaction);
    } catch (error) {
      logger.error(`Failed to award points for order ${order_id}:`, error);
      throw new Error(`Failed to award points: ${error.message}`);
    }
  }

  /**
   * Get user transaction history
   */
  async getTransactionHistory(user_id: number, options: { page?: number; limit?: number; type?: string } = {}): Promise<any> {
    const { page = 1, limit = 20, type } = options;
    const offset = (page - 1) * limit;

    let whereConditions = ['user_id = $1'];
    let params: any[] = [user_id];
    let paramCount = 1;

    if (type) {
      paramCount++;
      whereConditions.push(`transaction_type = $${paramCount}`);
      params.push(type);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(`
      SELECT COUNT(*) as total
      FROM loyalty_transactions
      WHERE ${whereClause}
    `, params);
    const total = parseInt(countResult.rows[0].total);

    // Get transactions
    const transactionsResult = await db.query(`
      SELECT lt.*, o.total_amount as order_amount
      FROM loyalty_transactions lt
      LEFT JOIN orders o ON lt.order_id = o.id
      WHERE ${whereClause}
      ORDER BY lt.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...params, limit, offset]);

    const totalPages = Math.ceil(total / limit);

    return {
      transactions: transactionsResult.rows,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };
  }

  /**
   * Get loyalty program statistics
   */
  async getLoyaltyStats(): Promise<any> {
    try {
      const [totalUsersResult, totalPointsResult, redeemedPointsResult] = await Promise.all([
        db.query(`
          SELECT COUNT(DISTINCT user_id) as total_users
          FROM loyalty_transactions
        `),
        
        db.query(`
          SELECT COALESCE(SUM(CASE WHEN transaction_type = 'earned' THEN points END), 0) as total_points_earned
          FROM loyalty_transactions
        `),
        
        db.query(`
          SELECT COALESCE(SUM(CASE WHEN transaction_type = 'redeemed' THEN ABS(points) END), 0) as total_points_redeemed
          FROM loyalty_transactions
        `)
      ]);

      return {
        total_users: parseInt(totalUsersResult.rows[0].total_users),
        total_points_earned: parseInt(totalPointsResult.rows[0].total_points_earned),
        total_points_redeemed: parseInt(redeemedPointsResult.rows[0].total_points_redeemed),
        active_points: parseInt(totalPointsResult.rows[0].total_points_earned) - parseInt(redeemedPointsResult.rows[0].total_points_redeemed)
      };
    } catch (error) {
      logger.error('Failed to get loyalty stats:', error);
      throw new Error(`Failed to get loyalty stats: ${error.message}`);
    }
  }

  /**
   * Convert points to discount amount
   */
  convertPointsToDiscount(points: number): number {
    return points * this.POINT_VALUE;
  }

  /**
   * Convert discount amount to points
   */
  convertDiscountToPoints(discountAmount: number): number {
    return Math.floor(discountAmount / this.POINT_VALUE);
  }

  /**
   * Private helper methods
   */
  private async validateUser(user_id: number): Promise<void> {
    const result = await db.query(
      'SELECT id FROM users WHERE id = $1 AND is_active = true',
      [user_id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('User not found or inactive');
    }
  }

  private calculateExpiryDate(): Date {
    const expiryDate = new Date();
    expiryDate.setMonth(expiryDate.getMonth() + this.POINTS_EXPIRY_MONTHS);
    return expiryDate;
  }

  private async updateUserBalance(client: any, user_id: number, pointsChange: number): Promise<void> {
    // Update or insert user balance
    await client.query(`
      INSERT INTO user_loyalty_balance (user_id, total_points, updated_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (user_id) 
      DO UPDATE SET 
        total_points = user_loyalty_balance.total_points + $2,
        updated_at = NOW()
    `, [user_id, pointsChange]);
  }

  private async recalculateUserBalance(user_id: number): Promise<void> {
    const balanceResult = await db.query(`
      SELECT COALESCE(SUM(points), 0) as total_points
      FROM loyalty_transactions
      WHERE user_id = $1
    `, [user_id]);

    const totalPoints = parseInt(balanceResult.rows[0].total_points);

    await db.query(`
      INSERT INTO user_loyalty_balance (user_id, total_points, updated_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (user_id) 
      DO UPDATE SET 
        total_points = $2,
        updated_at = NOW()
    `, [user_id, totalPoints]);
  }

  /**
   * Get top loyalty users
   */
  async getTopLoyaltyUsers(limit: number = 10): Promise<any[]> {
    try {
      const result = await db.query(`
        SELECT ulb.user_id, ulb.total_points, u.full_name, u.email,
               COUNT(lt.id) as transaction_count
        FROM user_loyalty_balance ulb
        JOIN users u ON ulb.user_id = u.id
        LEFT JOIN loyalty_transactions lt ON ulb.user_id = lt.user_id
        WHERE u.is_active = true
        GROUP BY ulb.user_id, ulb.total_points, u.full_name, u.email
        ORDER BY ulb.total_points DESC
        LIMIT $1
      `, [limit]);

      return result.rows;
    } catch (error) {
      logger.error('Failed to get top loyalty users:', error);
      throw new Error(`Failed to get top loyalty users: ${error.message}`);
    }
  }

  /**
   * Award bonus points
   */
  async awardBonusPoints(user_id: number, points: number, reason: string): Promise<any> {
    const transaction: LoyaltyTransaction = {
      user_id,
      points,
      transaction_type: 'bonus',
      description: `Bonus points: ${reason}`
    };

    return await this.addPoints(transaction);
  }
}

export const loyaltyService = new LoyaltyService();
