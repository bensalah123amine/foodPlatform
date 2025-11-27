import { orderService } from '../services/order.service';
import { paymentService } from '../services/payment.service';
import { notificationService } from '../services/notification.service';
import { promoCodeService } from '../services/promo-code.service';
import { auditService } from '../services/audit.service';
import { ValidationError, NotFoundError, ConflictError } from '../../shared/errors';
import { logger } from '../../infrastructure/monitoring/logger';

export interface CreateOrderRequest {
  user_id: number;
  restaurant_id: number;
  items: Array<{
    menu_item_id: number;
    quantity: number;
    price: number;
    special_instructions?: string;
  }>;
  delivery_address_id: number;
  payment_method: string;
  promo_code?: string;
  special_instructions?: string;
  ip_address?: string;
  user_agent?: string;
}

export interface CreateOrderResponse {
  order: any;
  payment_required: boolean;
  payment_data?: any;
}

export interface UpdateOrderStatusRequest {
  order_id: number;
  status: string;
  notes?: string;
  updated_by: number;
  ip_address?: string;
  user_agent?: string;
}

export interface CancelOrderRequest {
  order_id: number;
  reason: string;
  cancelled_by: number;
  ip_address?: string;
  user_agent?: string;
}

export class CreateOrderUseCase {
  async execute(request: CreateOrderRequest): Promise<CreateOrderResponse> {
    try {
      const {
        user_id,
        restaurant_id,
        items,
        delivery_address_id,
        payment_method,
        promo_code,
        special_instructions,
        ip_address,
        user_agent
      } = request;

      // Validate input
      if (!items || items.length === 0) {
        throw new ValidationError('Order must contain at least one item');
      }

      if (!delivery_address_id) {
        throw new ValidationError('Delivery address is required');
      }

      if (!payment_method) {
        throw new ValidationError('Payment method is required');
      }

      // Validate promo code if provided
      let promoCodeValidation = null;
      if (promo_code) {
        const orderAmount = items.reduce((total, item) => total + (item.price * item.quantity), 0);
        promoCodeValidation = await promoCodeService.validate(promo_code, user_id, orderAmount, restaurant_id);
        
        if (!promoCodeValidation.is_valid) {
          throw new ValidationError(promoCodeValidation.message);
        }
      }

      // Create order
      const order = await orderService.create({
        user_id,
        restaurant_id,
        items,
        delivery_address_id,
        payment_method,
        promo_code,
        special_instructions
      });

      // Apply promo code if valid
      if (promo_code && promoCodeValidation?.is_valid) {
        await promoCodeService.apply(promo_code, user_id, order.id);
      }

      // Log order creation
      await auditService.log({
        entity_type: 'order',
        entity_id: order.id,
        action: 'create',
        new_values: {
          user_id: order.user_id,
          restaurant_id: order.restaurant_id,
          total_amount: order.total_amount,
          payment_method: order.payment_method,
          promo_code: order.promo_code
        },
        user_id,
        ip_address,
        user_agent,
        metadata: {
          items_count: items.length,
          promo_code_applied: !!promo_code,
          timestamp: new Date()
        }
      });

      // Send order confirmation notification
      await notificationService.sendOrderUpdate(order.id, 'pending');

      logger.info(`Order created: ${order.id}`, {
        order_id: order.id,
        user_id,
        restaurant_id,
        total_amount: order.total_amount,
        ip_address
      });

      return {
        order,
        payment_required: payment_method !== 'cash',
        payment_data: payment_method !== 'cash' ? {
          order_id: order.id,
          amount: order.total_amount,
          payment_method
        } : undefined
      };
    } catch (error) {
      logger.error('Create order use case failed:', error);
      throw error;
    }
  }
}

export class UpdateOrderStatusUseCase {
  async execute(request: UpdateOrderStatusRequest): Promise<any> {
    try {
      const { order_id, status, notes, updated_by, ip_address, user_agent } = request;

      // Validate input
      if (!order_id) {
        throw new ValidationError('Order ID is required');
      }

      if (!status) {
        throw new ValidationError('Status is required');
      }

      if (!updated_by) {
        throw new ValidationError('Updated by user ID is required');
      }

      // Get current order
      const currentOrder = await orderService.trackOrder(order_id);
      if (!currentOrder) {
        throw new NotFoundError('Order not found');
      }

      // Update order status
      const updatedOrder = await orderService.updateStatus(order_id, status, notes, updated_by);

      // Log status update
      await auditService.log({
        entity_type: 'order',
        entity_id: order_id,
        action: 'update',
        old_values: { status: currentOrder.status },
        new_values: { status, notes },
        user_id: updated_by,
        ip_address,
        user_agent,
        metadata: {
          status_change: `${currentOrder.status} -> ${status}`,
          timestamp: new Date()
        }
      });

      // Send notification to customer
      await notificationService.sendOrderUpdate(order_id, status, notes);

      logger.info(`Order status updated: ${order_id}`, {
        order_id,
        old_status: currentOrder.status,
        new_status: status,
        updated_by,
        ip_address
      });

      return updatedOrder;
    } catch (error) {
      logger.error(`Update order status use case failed for order ${request.order_id}:`, error);
      throw error;
    }
  }
}

export class CancelOrderUseCase {
  async execute(request: CancelOrderRequest): Promise<any> {
    try {
      const { order_id, reason, cancelled_by, ip_address, user_agent } = request;

      // Validate input
      if (!order_id) {
        throw new ValidationError('Order ID is required');
      }

      if (!reason) {
        throw new ValidationError('Cancellation reason is required');
      }

      if (!cancelled_by) {
        throw new ValidationError('Cancelled by user ID is required');
      }

      // Get current order
      const currentOrder = await orderService.trackOrder(order_id);
      if (!currentOrder) {
        throw new NotFoundError('Order not found');
      }

      // Check if order can be cancelled
      if (['delivered', 'cancelled'].includes(currentOrder.status)) {
        throw new ConflictError('Order cannot be cancelled');
      }

      // Cancel order
      const cancelledOrder = await orderService.cancel(order_id, reason, cancelled_by);

      // Process refund if payment was made
      if (currentOrder.payment_status === 'paid') {
        try {
          // Get payment details
          const paymentHistory = await paymentService.getPaymentHistory(order_id);
          if (paymentHistory.length > 0) {
            const latestPayment = paymentHistory[0];
            await paymentService.refundPayment({
              transaction_id: latestPayment.transaction_id,
              amount: latestPayment.amount,
              reason: `Order cancellation: ${reason}`,
              refund_type: 'full'
            });
          }
        } catch (refundError) {
          logger.error(`Refund failed for cancelled order ${order_id}:`, refundError);
          // Don't throw error here, order is still cancelled
        }
      }

      // Log cancellation
      await auditService.log({
        entity_type: 'order',
        entity_id: order_id,
        action: 'update',
        old_values: { status: currentOrder.status },
        new_values: { status: 'cancelled', cancellation_reason: reason },
        user_id: cancelled_by,
        ip_address,
        user_agent,
        metadata: {
          cancellation_reason: reason,
          refund_processed: currentOrder.payment_status === 'paid',
          timestamp: new Date()
        }
      });

      // Send cancellation notification
      await notificationService.sendOrderUpdate(order_id, 'cancelled', reason);

      logger.info(`Order cancelled: ${order_id}`, {
        order_id,
        reason,
        cancelled_by,
        ip_address
      });

      return cancelledOrder;
    } catch (error) {
      logger.error(`Cancel order use case failed for order ${request.order_id}:`, error);
      throw error;
    }
  }
}

export class TrackOrderUseCase {
  async execute(order_id: number, user_id: number, ip_address?: string, user_agent?: string): Promise<any> {
    try {
      if (!order_id) {
        throw new ValidationError('Order ID is required');
      }

      // Track order
      const orderDetails = await orderService.trackOrder(order_id);

      // Verify user has access to this order
      if (orderDetails.user_id !== user_id) {
        throw new NotFoundError('Order not found');
      }

      // Log order view
      await auditService.logView('order', order_id, user_id, 'track', ip_address, user_agent);

      logger.info(`Order tracked: ${order_id}`, {
        order_id,
        user_id,
        ip_address
      });

      return orderDetails;
    } catch (error) {
      logger.error(`Track order use case failed for order ${order_id}:`, error);
      throw error;
    }
  }
}

export class GetUserOrdersUseCase {
  async execute(
    user_id: number,
    options: { page?: number; limit?: number; status?: string } = {},
    ip_address?: string,
    user_agent?: string
  ): Promise<any> {
    try {
      if (!user_id) {
        throw new ValidationError('User ID is required');
      }

      // Get user orders
      const orders = await orderService.getUserOrders(user_id, options);

      // Log orders view
      await auditService.logView('order', 0, user_id, 'list', ip_address, user_agent);

      logger.info(`User orders retrieved: ${user_id}`, {
        user_id,
        orders_count: orders.orders.length,
        ip_address
      });

      return orders;
    } catch (error) {
      logger.error(`Get user orders use case failed for user ${user_id}:`, error);
      throw error;
    }
  }
}

export class GetRestaurantOrdersUseCase {
  async execute(
    restaurant_id: number,
    options: { page?: number; limit?: number; status?: string } = {},
    user_id?: number,
    ip_address?: string,
    user_agent?: string
  ): Promise<any> {
    try {
      if (!restaurant_id) {
        throw new ValidationError('Restaurant ID is required');
      }

      // Get restaurant orders
      const orders = await orderService.getRestaurantOrders(restaurant_id, options);

      // Log orders view
      if (user_id) {
        await auditService.logView('order', 0, user_id, 'restaurant_orders', ip_address, user_agent);
      }

      logger.info(`Restaurant orders retrieved: ${restaurant_id}`, {
        restaurant_id,
        orders_count: orders.orders.length,
        user_id,
        ip_address
      });

      return orders;
    } catch (error) {
      logger.error(`Get restaurant orders use case failed for restaurant ${restaurant_id}:`, error);
      throw error;
    }
  }
}
