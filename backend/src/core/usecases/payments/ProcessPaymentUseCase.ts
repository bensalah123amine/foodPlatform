import { paymentService } from '../services/payment.service';
import { orderService } from '../services/order.service';
import { notificationService } from '../services/notification.service';
import { auditService } from '../services/audit.service';
import { ValidationError, NotFoundError, PaymentError } from '../../shared/errors';
import { logger } from '../../infrastructure/monitoring/logger';

export interface ProcessPaymentRequest {
  order_id: number;
  payment_method: string;
  payment_gateway: 'stripe' | 'cmi' | 'cash';
  customer_info?: {
    email?: string;
    phone?: string;
    name?: string;
  };
  metadata?: any;
  user_id?: number;
  ip_address?: string;
  user_agent?: string;
}

export interface ProcessPaymentResponse {
  success: boolean;
  transaction_id?: string;
  payment_intent_id?: string;
  status: string;
  message: string;
  gateway_response?: any;
}

export interface VerifyPaymentRequest {
  transaction_id: string;
  user_id?: number;
  ip_address?: string;
  user_agent?: string;
}

export interface RefundPaymentRequest {
  transaction_id: string;
  amount: number;
  reason: string;
  refund_type: 'full' | 'partial';
  user_id?: number;
  ip_address?: string;
  user_agent?: string;
}

export class ProcessPaymentUseCase {
  async execute(request: ProcessPaymentRequest): Promise<ProcessPaymentResponse> {
    try {
      const {
        order_id,
        payment_method,
        payment_gateway,
        customer_info,
        metadata,
        user_id,
        ip_address,
        user_agent
      } = request;

      // Validate input
      if (!order_id) {
        throw new ValidationError('Order ID is required');
      }

      if (!payment_method) {
        throw new ValidationError('Payment method is required');
      }

      if (!payment_gateway) {
        throw new ValidationError('Payment gateway is required');
      }

      // Get order details
      const order = await orderService.trackOrder(order_id);
      if (!order) {
        throw new NotFoundError('Order not found');
      }

      // Check if order is already paid
      if (order.payment_status === 'paid') {
        throw new PaymentError('Order is already paid');
      }

      // Check if order can be paid
      if (['cancelled', 'delivered'].includes(order.status)) {
        throw new PaymentError('Order cannot be paid');
      }

      // Process payment
      const paymentData = {
        order_id,
        amount: order.total_amount,
        payment_method,
        payment_gateway,
        customer_info,
        metadata
      };

      const paymentResult = await paymentService.processPayment(paymentData);

      // Log payment attempt
      await auditService.log({
        entity_type: 'payment',
        entity_id: order_id,
        action: paymentResult.success ? 'create' : 'create',
        new_values: {
          order_id,
          amount: order.total_amount,
          payment_method,
          payment_gateway,
          transaction_id: paymentResult.transaction_id,
          status: paymentResult.status
        },
        user_id,
        ip_address,
        user_agent,
        metadata: {
          payment_success: paymentResult.success,
          gateway_response: paymentResult.gateway_response,
          timestamp: new Date()
        }
      });

      // Send payment notification
      if (paymentResult.success) {
        await notificationService.sendOrderUpdate(order_id, 'confirmed', 'Payment successful');
      } else {
        await notificationService.sendOrderUpdate(order_id, 'payment_failed', 'Payment failed');
      }

      logger.info(`Payment processed for order ${order_id}`, {
        order_id,
        amount: order.total_amount,
        payment_gateway,
        success: paymentResult.success,
        transaction_id: paymentResult.transaction_id,
        user_id,
        ip_address
      });

      return paymentResult;
    } catch (error) {
      logger.error(`Process payment use case failed for order ${request.order_id}:`, error);
      throw error;
    }
  }
}

export class VerifyPaymentUseCase {
  async execute(request: VerifyPaymentRequest): Promise<any> {
    try {
      const { transaction_id, user_id, ip_address, user_agent } = request;

      // Validate input
      if (!transaction_id) {
        throw new ValidationError('Transaction ID is required');
      }

      // Verify payment
      const verificationResult = await paymentService.verifyPayment(transaction_id);

      // Log payment verification
      await auditService.log({
        entity_type: 'payment',
        entity_id: 0, // We don't have order_id here
        action: 'view',
        user_id,
        ip_address,
        user_agent,
        metadata: {
          transaction_id,
          verification_success: verificationResult.success,
          status: verificationResult.status,
          timestamp: new Date()
        }
      });

      logger.info(`Payment verified: ${transaction_id}`, {
        transaction_id,
        success: verificationResult.success,
        status: verificationResult.status,
        user_id,
        ip_address
      });

      return verificationResult;
    } catch (error) {
      logger.error(`Verify payment use case failed for transaction ${request.transaction_id}:`, error);
      throw error;
    }
  }
}

export class RefundPaymentUseCase {
  async execute(request: RefundPaymentRequest): Promise<any> {
    try {
      const { transaction_id, amount, reason, refund_type, user_id, ip_address, user_agent } = request;

      // Validate input
      if (!transaction_id) {
        throw new ValidationError('Transaction ID is required');
      }

      if (!amount || amount <= 0) {
        throw new ValidationError('Refund amount must be greater than 0');
      }

      if (!reason) {
        throw new ValidationError('Refund reason is required');
      }

      if (!refund_type) {
        throw new ValidationError('Refund type is required');
      }

      // Process refund
      const refundData = {
        transaction_id,
        amount,
        reason,
        refund_type
      };

      const refundResult = await paymentService.refundPayment(refundData);

      // Log refund
      await auditService.log({
        entity_type: 'payment',
        entity_id: 0, // We don't have order_id here
        action: 'update',
        new_values: {
          transaction_id,
          refund_amount: amount,
          refund_reason: reason,
          refund_type,
          status: refundResult.status
        },
        user_id,
        ip_address,
        user_agent,
        metadata: {
          refund_success: refundResult.success,
          gateway_response: refundResult.gateway_response,
          timestamp: new Date()
        }
      });

      logger.info(`Payment refunded: ${transaction_id}`, {
        transaction_id,
        amount,
        reason,
        refund_type,
        success: refundResult.success,
        user_id,
        ip_address
      });

      return refundResult;
    } catch (error) {
      logger.error(`Refund payment use case failed for transaction ${request.transaction_id}:`, error);
      throw error;
    }
  }
}

export class GetPaymentHistoryUseCase {
  async execute(
    order_id: number,
    user_id?: number,
    ip_address?: string,
    user_agent?: string
  ): Promise<any[]> {
    try {
      if (!order_id) {
        throw new ValidationError('Order ID is required');
      }

      // Get order details to verify access
      const order = await orderService.trackOrder(order_id);
      if (!order) {
        throw new NotFoundError('Order not found');
      }

      // Check if user has access to this order
      if (user_id && order.user_id !== user_id) {
        throw new NotFoundError('Order not found');
      }

      // Get payment history
      const paymentHistory = await paymentService.getPaymentHistory(order_id);

      // Log payment history view
      if (user_id) {
        await auditService.logView('payment', order_id, user_id, 'history', ip_address, user_agent);
      }

      logger.info(`Payment history retrieved for order ${order_id}`, {
        order_id,
        payments_count: paymentHistory.length,
        user_id,
        ip_address
      });

      return paymentHistory;
    } catch (error) {
      logger.error(`Get payment history use case failed for order ${order_id}:`, error);
      throw error;
    }
  }
}

export class GetRefundHistoryUseCase {
  async execute(
    order_id: number,
    user_id?: number,
    ip_address?: string,
    user_agent?: string
  ): Promise<any[]> {
    try {
      if (!order_id) {
        throw new ValidationError('Order ID is required');
      }

      // Get order details to verify access
      const order = await orderService.trackOrder(order_id);
      if (!order) {
        throw new NotFoundError('Order not found');
      }

      // Check if user has access to this order
      if (user_id && order.user_id !== user_id) {
        throw new NotFoundError('Order not found');
      }

      // Get refund history
      const refundHistory = await paymentService.getRefundHistory(order_id);

      // Log refund history view
      if (user_id) {
        await auditService.logView('payment', order_id, user_id, 'refund_history', ip_address, user_agent);
      }

      logger.info(`Refund history retrieved for order ${order_id}`, {
        order_id,
        refunds_count: refundHistory.length,
        user_id,
        ip_address
      });

      return refundHistory;
    } catch (error) {
      logger.error(`Get refund history use case failed for order ${order_id}:`, error);
      throw error;
    }
  }
}
