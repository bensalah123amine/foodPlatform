import { Request, Response } from 'express';
import { logger } from '@/infrastructure/monitoring/logger';
import { db } from '@/infrastructure/database/connection';

export const ordersController = {
  async create(req: Request, res: Response): Promise<void> {
    
    try {
      console.log('📦 [ORDERS] Creating order with data:', req.body);
      
      const orderData = req.body;
      const userId = req.user?.id || 2; // Get from authenticated user
      
      // Basic validation
      if (!orderData.restaurant_id || !orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
        console.log('❌ [ORDERS] Order creation failed - missing required data');
        res.status(400).json({
          success: false,
          message: 'Restaurant ID and items are required'
        });
        return;
      }

      // Use transaction with error handling
      const order = await db.transaction(async (client) => {
        try {
          // Get restaurant info to calculate total
          const restaurantQuery = await client.query(
            'SELECT delivery_fee, commission_rate FROM food_delivery.restaurants WHERE id = $1',
            [orderData.restaurant_id]
          );
          
          if (restaurantQuery.rows.length === 0) {
            throw new Error('Restaurant not found');
          }
          
          const restaurant = restaurantQuery.rows[0];
          const deliveryFee = parseFloat(restaurant.delivery_fee) || 2.99;

          // Calculate order items total and prepare items with prices
          let subtotal = 0;
          const itemsWithPrices: Array<{
            menu_item_id: number;
            quantity: number;
            price: number;
            special_instructions?: string;
          }> = [];

          for (const item of orderData.items) {
            const menuItemQuery = await client.query(
              'SELECT price FROM food_delivery.menu_items WHERE id = $1',
              [item.menu_item_id]
            );
            
            if (menuItemQuery.rows.length === 0) {
              throw new Error(`Menu item ${item.menu_item_id} not found`);
            }
            
            const itemPrice = parseFloat(menuItemQuery.rows[0].price);
            subtotal += itemPrice * item.quantity;
            
            itemsWithPrices.push({
              menu_item_id: item.menu_item_id,
              quantity: item.quantity,
              price: itemPrice,
              special_instructions: item.special_instructions || undefined
            });
          }

          const tax = subtotal * 0.1; // 10% tax
          const totalAmount = subtotal + deliveryFee + tax;

          // Create order
          const orderQuery = await client.query(
            `INSERT INTO food_delivery.orders (
              customer_id, restaurant_id, status, total, subtotal, delivery_fee, tax,
              delivery_address, payment_method, special_instructions, created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
            RETURNING *`,
            [
              userId,
              orderData.restaurant_id,
              'pending',
              totalAmount,
              subtotal,
              deliveryFee,
              tax,
              orderData.delivery_address,
              orderData.payment_method || 'cash',
              orderData.special_instructions || null
            ]
          );

          const newOrder = orderQuery.rows[0];

          // Create order items using prepared data
          for (const item of itemsWithPrices) {
            await client.query(
              `INSERT INTO food_delivery.order_items (
                order_id, menu_item_id, quantity, price, special_instructions, created_at
              ) VALUES ($1, $2, $3, $4, $5, NOW())`,
              [
                newOrder.id,
                item.menu_item_id,
                item.quantity,
                item.price,
                item.special_instructions || null
              ]
            );
          }

          return newOrder;
        } catch (txError) {
          console.error('❌ [ORDERS] Transaction error:', txError);
          throw txError; // Re-throw to be caught by outer catch
        }
      });

      console.log('✅ [ORDERS] Order created successfully for restaurant:', orderData.restaurant_id);
      
      res.status(201).json({
        success: true,
        message: 'Order created successfully',
        data: order
      });
    } catch (error) {
      console.error('❌ [ORDERS] Error creating order:', error);
      logger.error('Error creating order:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create order',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      // Mock order by ID response - replace with actual order service
      res.json({
        success: true,
        message: 'Order retrieved successfully',
        data: {
          id: parseInt(id),
          restaurant_id: 1,
          user_id: 1,
          items: [
            {
              id: 1,
              name: 'Caesar Salad',
              quantity: 2,
              price: 12.99
            }
          ],
          status: 'confirmed',
          total_amount: 25.98,
          delivery_address: {
            street: '123 Main St',
            city: 'Test City',
            postal_code: '12345'
          },
          payment_method: 'card',
          created_at: new Date().toISOString(),
          estimated_delivery_time: new Date(Date.now() + 30 * 60000).toISOString()
        }
      });
    } catch (error) {
      logger.error('Error getting order:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve order',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getByUser(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.params.userId || req.user?.id || 1;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;
      
      console.log('🔍 [ORDERS] Getting orders for user:', userId);
      
      // Get orders from database
      const query = `
        SELECT o.*, r.name as restaurant_name, r.logo as restaurant_logo
        FROM food_delivery.orders o
        LEFT JOIN food_delivery.restaurants r ON o.restaurant_id = r.id
        WHERE o.customer_id = $1
        ORDER BY o.created_at DESC
        LIMIT $2 OFFSET $3
      `;
      
      const result = await db.query(query, [userId, limit, offset]);
      
      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM food_delivery.orders o
        WHERE o.customer_id = $1
      `;
      const countResult = await db.query(countQuery, [userId]);
      const total = parseInt(countResult.rows[0].total);
      
      console.log('✅ [ORDERS] Retrieved', result.rows.length, 'orders for user', userId);
      
      const orders = result.rows.map((row: any) => ({
        id: row.id,
        order_number: row.order_number,
        restaurant: {
          id: row.restaurant_id,
          name: row.restaurant_name,
          logo: row.restaurant_logo
        },
        status: row.status,
        total: parseFloat(row.total),
        created_at: row.created_at
      }));
      
      res.json({
        success: true,
        message: 'User orders retrieved successfully',
        data: orders,
        meta: {
          page,
          limit,
          total,
          total_pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      logger.error('Error getting user orders:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve user orders',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getByRestaurant(req: Request, res: Response): Promise<void> {
    try {
      const restaurantId = parseInt(req.params.id);
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      
      // Mock restaurant orders response - replace with actual order service
      res.json({
        success: true,
        message: 'Restaurant orders retrieved successfully',
        data: [
          {
            id: 1,
            user_name: 'Test User',
            status: 'preparing',
            total_amount: 25.99,
            created_at: new Date().toISOString()
          }
        ],
        meta: {
          page,
          limit,
          total: 1,
          total_pages: 1
        }
      });
    } catch (error) {
      logger.error('Error getting restaurant orders:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve restaurant orders',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async updateStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      if (!status) {
        res.status(400).json({
          success: false,
          message: 'Status is required'
        });
        return;
      }

      // Mock status update response - replace with actual order service
      res.json({
        success: true,
        message: 'Order status updated successfully',
        data: {
          id: parseInt(id),
          status,
          updated_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error updating order status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update order status',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async cancel(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      
      // Mock order cancellation response - replace with actual order service
      res.json({
        success: true,
        message: 'Order cancelled successfully',
        data: {
          id: parseInt(id),
          status: 'cancelled',
          cancellation_reason: reason || 'User requested cancellation',
          cancelled_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error cancelling order:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to cancel order',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async rate(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { rating, comment } = req.body;
      
      if (!rating || rating < 1 || rating > 5) {
        res.status(400).json({
          success: false,
          message: 'Rating must be between 1 and 5'
        });
        return;
      }

      // Mock order rating response - replace with actual order service
      res.json({
        success: true,
        message: 'Order rated successfully',
        data: {
          order_id: parseInt(id),
          rating,
          comment: comment || null,
          rated_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error rating order:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to rate order',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async track(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      // Mock order tracking response - replace with actual order service
      res.json({
        success: true,
        message: 'Order tracking retrieved successfully',
        data: {
          order_id: parseInt(id),
          status: 'preparing',
          status_history: [
            {
              status: 'pending',
              timestamp: new Date(Date.now() - 10 * 60000).toISOString()
            },
            {
              status: 'confirmed',
              timestamp: new Date(Date.now() - 5 * 60000).toISOString()
            },
            {
              status: 'preparing',
              timestamp: new Date().toISOString()
            }
          ],
          estimated_delivery_time: new Date(Date.now() + 20 * 60000).toISOString(),
          delivery_person: {
            name: 'John Doe',
            phone: '+1234567890'
          }
        }
      });
    } catch (error) {
      logger.error('Error tracking order:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to track order',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Additional missing methods - alias methods
  // Note: These will be defined after the object is created to avoid circular references

  async submitFeedback(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { feedback, rating } = req.body;
      
      // Mock feedback submission response
      res.json({
        success: true,
        message: 'Feedback submitted successfully',
        data: {
          order_id: parseInt(id),
          feedback,
          rating,
          submitted_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error submitting feedback:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to submit feedback',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

};

// Add alias methods after object definition to avoid circular references
// Using type assertion to allow dynamic property assignment
(ordersController as any).createOrder = ordersController.create;
(ordersController as any).updateOrderStatus = ordersController.updateStatus;
(ordersController as any).getOrders = ordersController.getByUser;
(ordersController as any).cancelOrder = ordersController.cancel;
(ordersController as any).rateOrder = ordersController.rate;
(ordersController as any).getUserOrders = (ordersController as any).getOrders;
(ordersController as any).getOrderById = ordersController.getById;
(ordersController as any).trackOrder = ordersController.track;