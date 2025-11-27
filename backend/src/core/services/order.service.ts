import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';
import { NotFoundError, ValidationError, ConflictError } from '../../shared/errors';

export interface OrderItem {
  menu_item_id: number;
  quantity: number;
  price: number;
  special_instructions?: string;
}

export interface CreateOrderData {
  user_id: number;
  restaurant_id: number;
  items: OrderItem[];
  delivery_address_id: number;
  payment_method: string;
  promo_code?: string;
  special_instructions?: string;
}

export interface OrderStatus {
  id: number;
  status: string;
  updated_at: Date;
  notes?: string;
}

export class OrderService {
  /**
   * Create a new order
   */
  async create(orderData: CreateOrderData): Promise<any> {
    const { user_id, restaurant_id, items, delivery_address_id, payment_method, promo_code, special_instructions } = orderData;

    // Validate restaurant exists and is accepting orders
    const restaurant = await this.validateRestaurant(restaurant_id);
    
    // Validate menu items
    await this.validateMenuItems(restaurant_id, items);
    
    // Calculate order totals
    const totals = await this.calculateTotal(restaurant_id, items, promo_code);
    
    // Get delivery address
    const deliveryAddress = await this.getDeliveryAddress(delivery_address_id, user_id);

    // Start transaction
    const client = await db.getClient();
    await client.query('BEGIN');

    try {
      // Create order
      const orderResult = await client.query(`
        INSERT INTO orders (
          user_id, restaurant_id, delivery_address_id, 
          subtotal, tax_amount, delivery_fee, discount_amount, 
          total_amount, payment_method, promo_code, 
          special_instructions, status, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending', NOW(), NOW())
        RETURNING *
      `, [
        user_id, restaurant_id, delivery_address_id,
        totals.subtotal, totals.tax_amount, totals.delivery_fee,
        totals.discount_amount, totals.total_amount, payment_method,
        promo_code, special_instructions
      ]);

      const order = orderResult.rows[0];

      // Create order items
      for (const item of items) {
        await client.query(`
          INSERT INTO order_items (
            order_id, menu_item_id, quantity, price, special_instructions, created_at
          ) VALUES ($1, $2, $3, $4, $5, NOW())
        `, [order.id, item.menu_item_id, item.quantity, item.price, item.special_instructions]);
      }

      // Create initial order status
      await client.query(`
        INSERT INTO order_status_history (
          order_id, status, notes, created_at
        ) VALUES ($1, 'pending', 'Order created', NOW())
      `, [order.id]);

      await client.query('COMMIT');

      // Log order creation
      logger.info(`Order created: ${order.id}`, {
        order_id: order.id,
        user_id,
        restaurant_id,
        total_amount: totals.total_amount
      });

      return order;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Calculate order total including taxes, delivery fees, and discounts
   */
  async calculateTotal(restaurant_id: number, items: OrderItem[], promo_code?: string): Promise<any> {
    let subtotal = 0;
    
    // Calculate subtotal
    for (const item of items) {
      subtotal += item.price * item.quantity;
    }

    // Get restaurant delivery fee
    const restaurantResult = await db.query(
      'SELECT delivery_fee, commission_rate FROM restaurants WHERE id = $1',
      [restaurant_id]
    );
    
    if (restaurantResult.rows.length === 0) {
      throw new NotFoundError('Restaurant not found');
    }

    const restaurant = restaurantResult.rows[0];
    const delivery_fee = restaurant.delivery_fee || 0;
    
    // Calculate tax (assuming 10% tax rate)
    const tax_rate = 0.10;
    const tax_amount = subtotal * tax_rate;
    
    // Calculate discount if promo code provided
    let discount_amount = 0;
    if (promo_code) {
      discount_amount = await this.calculateDiscount(promo_code, subtotal);
    }
    
    const total_amount = subtotal + tax_amount + delivery_fee - discount_amount;

    return {
      subtotal,
      tax_amount,
      delivery_fee,
      discount_amount,
      total_amount
    };
  }

  /**
   * Calculate commission for restaurant
   */
  async calculateCommission(order_id: number): Promise<number> {
    const orderResult = await db.query(`
      SELECT o.subtotal, r.commission_rate 
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      WHERE o.id = $1
    `, [order_id]);

    if (orderResult.rows.length === 0) {
      throw new NotFoundError('Order not found');
    }

    const { subtotal, commission_rate } = orderResult.rows[0];
    return subtotal * (commission_rate / 100);
  }

  /**
   * Update order status
   */
  async updateStatus(order_id: number, status: string, notes?: string, updated_by?: number): Promise<any> {
    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      throw new ValidationError('Invalid order status');
    }

    // Get current order
    const orderResult = await db.query(
      'SELECT * FROM orders WHERE id = $1',
      [order_id]
    );

    if (orderResult.rows.length === 0) {
      throw new NotFoundError('Order not found');
    }

    const order = orderResult.rows[0];

    // Check if status change is valid
    if (!this.isValidStatusTransition(order.status, status)) {
      throw new ValidationError(`Cannot change status from ${order.status} to ${status}`);
    }

    // Update order status
    const updateResult = await db.query(`
      UPDATE orders 
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `, [status, order_id]);

    // Add status history
    await db.query(`
      INSERT INTO order_status_history (
        order_id, status, notes, updated_by, created_at
      ) VALUES ($1, $2, $3, $4, NOW())
    `, [order_id, status, notes, updated_by]);

    // Log status update
    logger.info(`Order status updated: ${order_id}`, {
      order_id,
      old_status: order.status,
      new_status: status,
      updated_by
    });

    return updateResult.rows[0];
  }

  /**
   * Cancel order
   */
  async cancel(order_id: number, reason: string, cancelled_by: number): Promise<any> {
    const orderResult = await db.query(
      'SELECT * FROM orders WHERE id = $1',
      [order_id]
    );

    if (orderResult.rows.length === 0) {
      throw new NotFoundError('Order not found');
    }

    const order = orderResult.rows[0];

    // Check if order can be cancelled
    if (['delivered', 'cancelled'].includes(order.status)) {
      throw new ConflictError('Order cannot be cancelled');
    }

    // Update order status to cancelled
    const updateResult = await db.query(`
      UPDATE orders 
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `, [order_id]);

    // Add cancellation to status history
    await db.query(`
      INSERT INTO order_status_history (
        order_id, status, notes, updated_by, created_at
      ) VALUES ($1, 'cancelled', $2, $3, NOW())
    `, [order_id, reason, cancelled_by]);

    // Log cancellation
    logger.info(`Order cancelled: ${order_id}`, {
      order_id,
      reason,
      cancelled_by
    });

    return updateResult.rows[0];
  }

  /**
   * Track order status
   */
  async trackOrder(order_id: number): Promise<any> {
    const orderResult = await db.query(`
      SELECT o.*, r.name as restaurant_name, r.phone as restaurant_phone,
             ua.address_line1, ua.address_line2, ua.city_id, ua.postal_code
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      JOIN user_addresses ua ON o.delivery_address_id = ua.id
      WHERE o.id = $1
    `, [order_id]);

    if (orderResult.rows.length === 0) {
      throw new NotFoundError('Order not found');
    }

    const order = orderResult.rows[0];

    // Get order items
    const itemsResult = await db.query(`
      SELECT oi.*, mi.name, mi.image
      FROM order_items oi
      JOIN menu_items mi ON oi.menu_item_id = mi.id
      WHERE oi.order_id = $1
    `, [order_id]);

    // Get status history
    const statusHistoryResult = await db.query(`
      SELECT osh.*, u.full_name as updated_by_name
      FROM order_status_history osh
      LEFT JOIN users u ON osh.updated_by = u.id
      WHERE osh.order_id = $1
      ORDER BY osh.created_at ASC
    `, [order_id]);

    return {
      ...order,
      items: itemsResult.rows,
      status_history: statusHistoryResult.rows
    };
  }

  /**
   * Get user orders
   */
  async getUserOrders(user_id: number, options: { page?: number; limit?: number; status?: string } = {}): Promise<any> {
    const { page = 1, limit = 10, status } = options;
    const offset = (page - 1) * limit;

    let whereConditions = ['o.user_id = $1'];
    let params: any[] = [user_id];
    let paramCount = 1;

    if (status) {
      paramCount++;
      whereConditions.push(`o.status = $${paramCount}`);
      params.push(status);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(`
      SELECT COUNT(*) as total
      FROM orders o
      WHERE ${whereClause}
    `, params);
    const total = parseInt(countResult.rows[0].total);

    // Get orders
    const ordersResult = await db.query(`
      SELECT o.*, r.name as restaurant_name, r.logo as restaurant_logo
      FROM orders o
      JOIN restaurants r ON o.restaurant_id = r.id
      WHERE ${whereClause}
      ORDER BY o.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...params, limit, offset]);

    const totalPages = Math.ceil(total / limit);

    return {
      orders: ordersResult.rows,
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
   * Get restaurant orders
   */
  async getRestaurantOrders(restaurant_id: number, options: { page?: number; limit?: number; status?: string } = {}): Promise<any> {
    const { page = 1, limit = 10, status } = options;
    const offset = (page - 1) * limit;

    let whereConditions = ['o.restaurant_id = $1'];
    let params: any[] = [restaurant_id];
    let paramCount = 1;

    if (status) {
      paramCount++;
      whereConditions.push(`o.status = $${paramCount}`);
      params.push(status);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(`
      SELECT COUNT(*) as total
      FROM orders o
      WHERE ${whereClause}
    `, params);
    const total = parseInt(countResult.rows[0].total);

    // Get orders
    const ordersResult = await db.query(`
      SELECT o.*, u.full_name as customer_name, u.phone as customer_phone
      FROM orders o
      JOIN users u ON o.user_id = u.id
      WHERE ${whereClause}
      ORDER BY o.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...params, limit, offset]);

    const totalPages = Math.ceil(total / limit);

    return {
      orders: ordersResult.rows,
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
   * Private helper methods
   */
  private async validateRestaurant(restaurant_id: number): Promise<any> {
    const result = await db.query(
      'SELECT * FROM restaurants WHERE id = $1 AND is_accepting_orders = true AND status = $2',
      [restaurant_id, 'active']
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Restaurant not found or not accepting orders');
    }

    return result.rows[0];
  }

  private async validateMenuItems(restaurant_id: number, items: OrderItem[]): Promise<void> {
    for (const item of items) {
      const result = await db.query(
        'SELECT * FROM menu_items WHERE id = $1 AND restaurant_id = $2 AND status = $3',
        [item.menu_item_id, restaurant_id, 'active']
      );

      if (result.rows.length === 0) {
        throw new NotFoundError(`Menu item ${item.menu_item_id} not found or not available`);
      }
    }
  }

  private async getDeliveryAddress(address_id: number, user_id: number): Promise<any> {
    const result = await db.query(
      'SELECT * FROM user_addresses WHERE id = $1 AND user_id = $2',
      [address_id, user_id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Delivery address not found');
    }

    return result.rows[0];
  }

  private async calculateDiscount(promo_code: string, subtotal: number): Promise<number> {
    // This would integrate with promo code service
    // For now, return 0
    return 0;
  }

  private isValidStatusTransition(currentStatus: string, newStatus: string): boolean {
    const validTransitions: { [key: string]: string[] } = {
      'pending': ['confirmed', 'cancelled'],
      'confirmed': ['preparing', 'cancelled'],
      'preparing': ['ready', 'cancelled'],
      'ready': ['out_for_delivery', 'cancelled'],
      'out_for_delivery': ['delivered'],
      'delivered': [],
      'cancelled': []
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }
}

export const orderService = new OrderService();
