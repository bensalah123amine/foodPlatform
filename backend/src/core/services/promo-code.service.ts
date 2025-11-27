import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';
import { NotFoundError, ValidationError, ExpiredPromoError, InvalidPromoError } from '../../shared/errors';

export interface PromoCode {
  id?: number;
  code: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed_amount' | 'free_delivery';
  value: number;
  min_order_amount?: number;
  max_discount?: number;
  usage_limit?: number;
  usage_count: number;
  user_limit?: number;
  valid_from: Date;
  valid_until: Date;
  is_active: boolean;
  applicable_restaurants?: number[];
  applicable_categories?: number[];
  created_by: number;
}

export interface PromoCodeValidation {
  is_valid: boolean;
  discount_amount: number;
  message: string;
  promo_code?: PromoCode;
}

export interface PromoCodeUsage {
  id?: number;
  promo_code_id: number;
  user_id: number;
  order_id: number;
  discount_amount: number;
  used_at: Date;
}

export class PromoCodeService {
  /**
   * Validate promo code
   */
  async validate(code: string, user_id: number, order_amount: number, restaurant_id?: number): Promise<PromoCodeValidation> {
    try {
      // Get promo code
      const promoCode = await this.getPromoCodeByCode(code);
      
      if (!promoCode) {
        return {
          is_valid: false,
          discount_amount: 0,
          message: 'Promo code not found'
        };
      }

      // Check if promo code is active
      if (!promoCode.is_active) {
        return {
          is_valid: false,
          discount_amount: 0,
          message: 'Promo code is not active'
        };
      }

      // Check validity period
      const now = new Date();
      if (now < promoCode.valid_from || now > promoCode.valid_until) {
        return {
          is_valid: false,
          discount_amount: 0,
          message: 'Promo code has expired'
        };
      }

      // Check usage limit
      if (promoCode.usage_limit && promoCode.usage_count >= promoCode.usage_limit) {
        return {
          is_valid: false,
          discount_amount: 0,
          message: 'Promo code usage limit exceeded'
        };
      }

      // Check user limit
      if (promoCode.user_limit) {
        const userUsageCount = await this.getUserUsageCount(promoCode.id!, user_id);
        if (userUsageCount >= promoCode.user_limit) {
          return {
            is_valid: false,
            discount_amount: 0,
            message: 'You have reached the maximum usage limit for this promo code'
          };
        }
      }

      // Check minimum order amount
      if (promoCode.min_order_amount && order_amount < promoCode.min_order_amount) {
        return {
          is_valid: false,
          discount_amount: 0,
          message: `Minimum order amount of $${promoCode.min_order_amount} required`
        };
      }

      // Check restaurant applicability
      if (promoCode.applicable_restaurants && restaurant_id) {
        if (!promoCode.applicable_restaurants.includes(restaurant_id)) {
          return {
            is_valid: false,
            discount_amount: 0,
            message: 'This promo code is not applicable to this restaurant'
          };
        }
      }

      // Calculate discount amount
      const discountAmount = this.calculateDiscount(promoCode, order_amount);

      return {
        is_valid: true,
        discount_amount: discountAmount,
        message: 'Promo code is valid',
        promo_code: promoCode
      };
    } catch (error) {
      logger.error(`Failed to validate promo code ${code}:`, error);
      return {
        is_valid: false,
        discount_amount: 0,
        message: 'Failed to validate promo code'
      };
    }
  }

  /**
   * Apply promo code to order
   */
  async apply(code: string, user_id: number, order_id: number): Promise<any> {
    try {
      // Get order details
      const orderResult = await db.query(`
        SELECT o.*, r.id as restaurant_id
        FROM orders o
        JOIN restaurants r ON o.restaurant_id = r.id
        WHERE o.id = $1
      `, [order_id]);

      if (orderResult.rows.length === 0) {
        throw new NotFoundError('Order not found');
      }

      const order = orderResult.rows[0];

      // Validate promo code
      const validation = await this.validate(code, user_id, order.total_amount, order.restaurant_id);
      
      if (!validation.is_valid) {
        throw new InvalidPromoError(validation.message);
      }

      const promoCode = validation.promo_code!;

      // Start transaction
      const client = await db.getClient();
      await client.query('BEGIN');

      try {
        // Record promo code usage
        const usageResult = await client.query(`
          INSERT INTO promo_code_usage (
            promo_code_id, user_id, order_id, discount_amount, used_at
          ) VALUES ($1, $2, $3, $4, NOW())
          RETURNING *
        `, [promoCode.id, user_id, order_id, validation.discount_amount]);

        // Update promo code usage count
        await client.query(`
          UPDATE promo_codes 
          SET usage_count = usage_count + 1, updated_at = NOW()
          WHERE id = $1
        `, [promoCode.id]);

        // Update order with promo code and discount
        await client.query(`
          UPDATE orders 
          SET promo_code = $1, discount_amount = $2, total_amount = total_amount - $2, updated_at = NOW()
          WHERE id = $3
        `, [code, validation.discount_amount, order_id]);

        await client.query('COMMIT');

        logger.info(`Promo code ${code} applied to order ${order_id}`, {
          promo_code_id: promoCode.id,
          user_id,
          order_id,
          discount_amount: validation.discount_amount
        });

        return usageResult.rows[0];
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error(`Failed to apply promo code ${code} to order ${order_id}:`, error);
      throw new Error(`Failed to apply promo code: ${error.message}`);
    }
  }

  /**
   * Calculate discount amount
   */
  calculateDiscount(promoCode: PromoCode, orderAmount: number): number {
    let discountAmount = 0;

    switch (promoCode.type) {
      case 'percentage':
        discountAmount = (orderAmount * promoCode.value) / 100;
        break;
      case 'fixed_amount':
        discountAmount = promoCode.value;
        break;
      case 'free_delivery':
        // This would be handled separately in delivery fee calculation
        discountAmount = 0;
        break;
    }

    // Apply maximum discount limit
    if (promoCode.max_discount && discountAmount > promoCode.max_discount) {
      discountAmount = promoCode.max_discount;
    }

    // Ensure discount doesn't exceed order amount
    if (discountAmount > orderAmount) {
      discountAmount = orderAmount;
    }

    return Math.round(discountAmount * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Track promo code usage
   */
  async trackUsage(promo_code_id: number, user_id: number, order_id: number, discount_amount: number): Promise<any> {
    try {
      const result = await db.query(`
        INSERT INTO promo_code_usage (
          promo_code_id, user_id, order_id, discount_amount, used_at
        ) VALUES ($1, $2, $3, $4, NOW())
        RETURNING *
      `, [promo_code_id, user_id, order_id, discount_amount]);

      logger.info(`Promo code usage tracked`, {
        promo_code_id,
        user_id,
        order_id,
        discount_amount
      });

      return result.rows[0];
    } catch (error) {
      logger.error('Failed to track promo code usage:', error);
      throw new Error(`Failed to track usage: ${error.message}`);
    }
  }

  /**
   * Create new promo code
   */
  async create(promoCodeData: PromoCode): Promise<any> {
    try {
      // Validate promo code data
      this.validatePromoCodeData(promoCodeData);

      // Check if code already exists
      const existingCode = await this.getPromoCodeByCode(promoCodeData.code);
      if (existingCode) {
        throw new ValidationError('Promo code already exists');
      }

      const result = await db.query(`
        INSERT INTO promo_codes (
          code, name, description, type, value, min_order_amount, max_discount,
          usage_limit, user_limit, valid_from, valid_until, is_active,
          applicable_restaurants, applicable_categories, created_by, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), NOW())
        RETURNING *
      `, [
        promoCodeData.code,
        promoCodeData.name,
        promoCodeData.description,
        promoCodeData.type,
        promoCodeData.value,
        promoCodeData.min_order_amount,
        promoCodeData.max_discount,
        promoCodeData.usage_limit,
        promoCodeData.user_limit,
        promoCodeData.valid_from,
        promoCodeData.valid_until,
        promoCodeData.is_active,
        JSON.stringify(promoCodeData.applicable_restaurants),
        JSON.stringify(promoCodeData.applicable_categories),
        promoCodeData.created_by
      ]);

      logger.info(`Promo code created: ${promoCodeData.code}`, {
        promo_code_id: result.rows[0].id,
        created_by: promoCodeData.created_by
      });

      return result.rows[0];
    } catch (error) {
      logger.error(`Failed to create promo code ${promoCodeData.code}:`, error);
      throw new Error(`Failed to create promo code: ${error.message}`);
    }
  }

  /**
   * Update promo code
   */
  async update(id: number, updateData: Partial<PromoCode>): Promise<any> {
    try {
      const fields = Object.keys(updateData);
      const values = Object.values(updateData);
      
      if (fields.length === 0) {
        throw new ValidationError('No fields to update');
      }

      const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
      const query = `
        UPDATE promo_codes 
        SET ${setClause}, updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `;

      const result = await db.query(query, [id, ...values]);

      if (result.rows.length === 0) {
        throw new NotFoundError('Promo code not found');
      }

      logger.info(`Promo code updated: ${id}`, {
        promo_code_id: id,
        updated_fields: fields
      });

      return result.rows[0];
    } catch (error) {
      logger.error(`Failed to update promo code ${id}:`, error);
      throw new Error(`Failed to update promo code: ${error.message}`);
    }
  }

  /**
   * Get promo code by ID
   */
  async getById(id: number): Promise<PromoCode | null> {
    try {
      const result = await db.query(
        'SELECT * FROM promo_codes WHERE id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return null;
      }

      return this.mapPromoCodeFromDb(result.rows[0]);
    } catch (error) {
      logger.error(`Failed to get promo code ${id}:`, error);
      throw new Error(`Failed to get promo code: ${error.message}`);
    }
  }

  /**
   * Get promo code by code
   */
  async getPromoCodeByCode(code: string): Promise<PromoCode | null> {
    try {
      const result = await db.query(
        'SELECT * FROM promo_codes WHERE code = $1',
        [code]
      );

      if (result.rows.length === 0) {
        return null;
      }

      return this.mapPromoCodeFromDb(result.rows[0]);
    } catch (error) {
      logger.error(`Failed to get promo code by code ${code}:`, error);
      throw new Error(`Failed to get promo code: ${error.message}`);
    }
  }

  /**
   * Get all promo codes
   */
  async getAll(options: { page?: number; limit?: number; is_active?: boolean } = {}): Promise<any> {
    const { page = 1, limit = 20, is_active } = options;
    const offset = (page - 1) * limit;

    let whereConditions = [];
    let params: any[] = [];
    let paramCount = 0;

    if (is_active !== undefined) {
      paramCount++;
      whereConditions.push(`is_active = $${paramCount}`);
      params.push(is_active);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countResult = await db.query(`
      SELECT COUNT(*) as total
      FROM promo_codes
      ${whereClause}
    `, params);
    const total = parseInt(countResult.rows[0].total);

    // Get promo codes
    const promoCodesResult = await db.query(`
      SELECT * FROM promo_codes
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...params, limit, offset]);

    const totalPages = Math.ceil(total / limit);

    return {
      promo_codes: promoCodesResult.rows.map(row => this.mapPromoCodeFromDb(row)),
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
   * Get promo code usage statistics
   */
  async getUsageStats(promo_code_id: number): Promise<any> {
    try {
      const [usageResult, revenueResult] = await Promise.all([
        db.query(`
          SELECT 
            COUNT(*) as total_usage,
            COUNT(DISTINCT user_id) as unique_users,
            COALESCE(SUM(discount_amount), 0) as total_discount_given
          FROM promo_code_usage
          WHERE promo_code_id = $1
        `, [promo_code_id]),
        
        db.query(`
          SELECT COALESCE(SUM(o.total_amount), 0) as total_revenue
          FROM promo_code_usage pcu
          JOIN orders o ON pcu.order_id = o.id
          WHERE pcu.promo_code_id = $1 AND o.status = 'completed'
        `, [promo_code_id])
      ]);

      return {
        total_usage: parseInt(usageResult.rows[0].total_usage),
        unique_users: parseInt(usageResult.rows[0].unique_users),
        total_discount_given: parseFloat(usageResult.rows[0].total_discount_given),
        total_revenue: parseFloat(revenueResult.rows[0].total_revenue)
      };
    } catch (error) {
      logger.error(`Failed to get usage stats for promo code ${promo_code_id}:`, error);
      throw new Error(`Failed to get usage stats: ${error.message}`);
    }
  }

  /**
   * Private helper methods
   */
  private validatePromoCodeData(data: PromoCode): void {
    if (!data.code || !data.name || !data.type || !data.value) {
      throw new ValidationError('Missing required fields');
    }

    if (data.value <= 0) {
      throw new ValidationError('Value must be greater than 0');
    }

    if (data.type === 'percentage' && data.value > 100) {
      throw new ValidationError('Percentage value cannot exceed 100');
    }

    if (data.valid_from >= data.valid_until) {
      throw new ValidationError('Valid until date must be after valid from date');
    }
  }

  private mapPromoCodeFromDb(row: any): PromoCode {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      type: row.type,
      value: row.value,
      min_order_amount: row.min_order_amount,
      max_discount: row.max_discount,
      usage_limit: row.usage_limit,
      usage_count: row.usage_count,
      user_limit: row.user_limit,
      valid_from: row.valid_from,
      valid_until: row.valid_until,
      is_active: row.is_active,
      applicable_restaurants: row.applicable_restaurants ? JSON.parse(row.applicable_restaurants) : undefined,
      applicable_categories: row.applicable_categories ? JSON.parse(row.applicable_categories) : undefined,
      created_by: row.created_by
    };
  }

  private async getUserUsageCount(promo_code_id: number, user_id: number): Promise<number> {
    const result = await db.query(`
      SELECT COUNT(*) as usage_count
      FROM promo_code_usage
      WHERE promo_code_id = $1 AND user_id = $2
    `, [promo_code_id, user_id]);

    return parseInt(result.rows[0].usage_count);
  }

  /**
   * Deactivate promo code
   */
  async deactivate(id: number): Promise<any> {
    return await this.update(id, { is_active: false });
  }

  /**
   * Activate promo code
   */
  async activate(id: number): Promise<any> {
    return await this.update(id, { is_active: true });
  }

  /**
   * Delete promo code
   */
  async delete(id: number): Promise<void> {
    try {
      const result = await db.query(
        'DELETE FROM promo_codes WHERE id = $1',
        [id]
      );

      if (result.rowCount === 0) {
        throw new NotFoundError('Promo code not found');
      }

      logger.info(`Promo code deleted: ${id}`);
    } catch (error) {
      logger.error(`Failed to delete promo code ${id}:`, error);
      throw new Error(`Failed to delete promo code: ${error.message}`);
    }
  }
}

export const promoCodeService = new PromoCodeService();
