import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';
import { NotFoundError, ValidationError, PaymentError } from '../../shared/errors';

export interface PaymentData {
  order_id: number;
  amount: number;
  payment_method: string;
  payment_gateway: 'stripe' | 'cmi' | 'cash';
  customer_info?: {
    email?: string;
    phone?: string;
    name?: string;
  };
  metadata?: any;
}

export interface PaymentResult {
  success: boolean;
  transaction_id?: string;
  payment_intent_id?: string;
  status: string;
  message: string;
  gateway_response?: any;
}

export interface RefundData {
  transaction_id: string;
  amount: number;
  reason: string;
  refund_type: 'full' | 'partial';
}

export class PaymentService {
  /**
   * Process payment for an order
   */
  async processPayment(paymentData: PaymentData): Promise<PaymentResult> {
    const { order_id, amount, payment_method, payment_gateway, customer_info, metadata } = paymentData;

    // Validate order
    const order = await this.validateOrder(order_id, amount);

    try {
      let result: PaymentResult;

      switch (payment_gateway) {
        case 'stripe':
          result = await this.integrateStripe(paymentData);
          break;
        case 'cmi':
          result = await this.integrateCMI(paymentData);
          break;
        case 'cash':
          result = await this.processCashPayment(paymentData);
          break;
        default:
          throw new ValidationError('Invalid payment gateway');
      }

      // Save payment record
      await this.savePaymentRecord(order_id, paymentData, result);

      // Update order payment status
      await this.updateOrderPaymentStatus(order_id, result.success ? 'paid' : 'failed');

      // Log payment attempt
      logger.info(`Payment processed for order ${order_id}`, {
        order_id,
        amount,
        payment_gateway,
        success: result.success,
        transaction_id: result.transaction_id
      });

      return result;
    } catch (error) {
      logger.error(`Payment processing failed for order ${order_id}:`, error);
      throw new PaymentError(`Payment processing failed: ${error.message}`);
    }
  }

  /**
   * Verify payment status
   */
  async verifyPayment(transaction_id: string): Promise<PaymentResult> {
    try {
      // Get payment record
      const paymentResult = await db.query(
        'SELECT * FROM payments WHERE transaction_id = $1',
        [transaction_id]
      );

      if (paymentResult.rows.length === 0) {
        throw new NotFoundError('Payment not found');
      }

      const payment = paymentResult.rows[0];

      // Verify with payment gateway
      let verificationResult: PaymentResult;

      switch (payment.payment_gateway) {
        case 'stripe':
          verificationResult = await this.verifyStripePayment(transaction_id);
          break;
        case 'cmi':
          verificationResult = await this.verifyCMIPayment(transaction_id);
          break;
        case 'cash':
          verificationResult = { success: true, status: 'verified', message: 'Cash payment verified' };
          break;
        default:
          throw new ValidationError('Invalid payment gateway');
      }

      // Update payment status if changed
      if (verificationResult.success !== payment.is_successful) {
        await db.query(
          'UPDATE payments SET is_successful = $1, status = $2, updated_at = NOW() WHERE transaction_id = $3',
          [verificationResult.success, verificationResult.status, transaction_id]
        );
      }

      return verificationResult;
    } catch (error) {
      logger.error(`Payment verification failed for transaction ${transaction_id}:`, error);
      throw new PaymentError(`Payment verification failed: ${error.message}`);
    }
  }

  /**
   * Refund payment
   */
  async refundPayment(refundData: RefundData): Promise<PaymentResult> {
    const { transaction_id, amount, reason, refund_type } = refundData;

    try {
      // Get payment record
      const paymentResult = await db.query(
        'SELECT * FROM payments WHERE transaction_id = $1',
        [transaction_id]
      );

      if (paymentResult.rows.length === 0) {
        throw new NotFoundError('Payment not found');
      }

      const payment = paymentResult.rows[0];

      if (!payment.is_successful) {
        throw new ValidationError('Cannot refund unsuccessful payment');
      }

      // Process refund with payment gateway
      let refundResult: PaymentResult;

      switch (payment.payment_gateway) {
        case 'stripe':
          refundResult = await this.refundStripePayment(transaction_id, amount, reason);
          break;
        case 'cmi':
          refundResult = await this.refundCMIPayment(transaction_id, amount, reason);
          break;
        case 'cash':
          refundResult = { success: true, status: 'refunded', message: 'Cash refund processed' };
          break;
        default:
          throw new ValidationError('Invalid payment gateway');
      }

      // Save refund record
      await this.saveRefundRecord(payment.order_id, transaction_id, amount, reason, refundResult);

      // Log refund
      logger.info(`Refund processed for transaction ${transaction_id}`, {
        transaction_id,
        amount,
        reason,
        refund_type,
        success: refundResult.success
      });

      return refundResult;
    } catch (error) {
      logger.error(`Refund processing failed for transaction ${transaction_id}:`, error);
      throw new PaymentError(`Refund processing failed: ${error.message}`);
    }
  }

  /**
   * Integrate with Stripe payment gateway
   */
  async integrateStripe(paymentData: PaymentData): Promise<PaymentResult> {
    try {
      // This would integrate with actual Stripe API
      // For now, simulate a successful payment
      
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(paymentData.amount * 100), // Convert to cents
        currency: 'usd',
        payment_method: paymentData.payment_method,
        confirmation_method: 'manual',
        confirm: true,
        metadata: {
          order_id: paymentData.order_id.toString(),
          ...paymentData.metadata
        }
      });

      return {
        success: paymentIntent.status === 'succeeded',
        transaction_id: paymentIntent.id,
        payment_intent_id: paymentIntent.id,
        status: paymentIntent.status,
        message: paymentIntent.status === 'succeeded' ? 'Payment successful' : 'Payment failed',
        gateway_response: paymentIntent
      };
    } catch (error) {
      return {
        success: false,
        status: 'failed',
        message: `Stripe payment failed: ${error.message}`,
        gateway_response: error
      };
    }
  }

  /**
   * Integrate with CMI payment gateway
   */
  async integrateCMI(paymentData: PaymentData): Promise<PaymentResult> {
    try {
      // This would integrate with actual CMI API
      // For now, simulate a successful payment
      
      const cmiConfig = {
        merchantId: process.env.CMI_MERCHANT_ID,
        apiKey: process.env.CMI_API_KEY,
        baseUrl: process.env.CMI_BASE_URL
      };

      // Simulate CMI payment processing
      const transactionId = `cmi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return {
        success: true,
        transaction_id: transactionId,
        status: 'completed',
        message: 'CMI payment successful',
        gateway_response: {
          transaction_id: transactionId,
          status: 'completed',
          amount: paymentData.amount
        }
      };
    } catch (error) {
      return {
        success: false,
        status: 'failed',
        message: `CMI payment failed: ${error.message}`,
        gateway_response: error
      };
    }
  }

  /**
   * Process cash payment
   */
  async processCashPayment(paymentData: PaymentData): Promise<PaymentResult> {
    // Cash payments are always successful
    const transactionId = `cash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return {
      success: true,
      transaction_id: transactionId,
      status: 'pending',
      message: 'Cash payment pending confirmation'
    };
  }

  /**
   * Verify Stripe payment
   */
  private async verifyStripePayment(transaction_id: string): Promise<PaymentResult> {
    try {
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      const paymentIntent = await stripe.paymentIntents.retrieve(transaction_id);

      return {
        success: paymentIntent.status === 'succeeded',
        transaction_id: paymentIntent.id,
        status: paymentIntent.status,
        message: paymentIntent.status === 'succeeded' ? 'Payment verified' : 'Payment not verified',
        gateway_response: paymentIntent
      };
    } catch (error) {
      return {
        success: false,
        status: 'error',
        message: `Verification failed: ${error.message}`,
        gateway_response: error
      };
    }
  }

  /**
   * Verify CMI payment
   */
  private async verifyCMIPayment(transaction_id: string): Promise<PaymentResult> {
    try {
      // This would integrate with actual CMI verification API
      // For now, simulate verification
      
      return {
        success: true,
        transaction_id,
        status: 'verified',
        message: 'CMI payment verified',
        gateway_response: { transaction_id, status: 'verified' }
      };
    } catch (error) {
      return {
        success: false,
        status: 'error',
        message: `CMI verification failed: ${error.message}`,
        gateway_response: error
      };
    }
  }

  /**
   * Refund Stripe payment
   */
  private async refundStripePayment(transaction_id: string, amount: number, reason: string): Promise<PaymentResult> {
    try {
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
      const refund = await stripe.refunds.create({
        payment_intent: transaction_id,
        amount: Math.round(amount * 100), // Convert to cents
        reason: 'requested_by_customer',
        metadata: { reason }
      });

      return {
        success: refund.status === 'succeeded',
        transaction_id: refund.id,
        status: refund.status,
        message: refund.status === 'succeeded' ? 'Refund successful' : 'Refund failed',
        gateway_response: refund
      };
    } catch (error) {
      return {
        success: false,
        status: 'failed',
        message: `Stripe refund failed: ${error.message}`,
        gateway_response: error
      };
    }
  }

  /**
   * Refund CMI payment
   */
  private async refundCMIPayment(transaction_id: string, amount: number, reason: string): Promise<PaymentResult> {
    try {
      // This would integrate with actual CMI refund API
      // For now, simulate refund
      
      const refundId = `refund_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return {
        success: true,
        transaction_id: refundId,
        status: 'refunded',
        message: 'CMI refund successful',
        gateway_response: {
          refund_id: refundId,
          original_transaction_id: transaction_id,
          amount,
          status: 'refunded'
        }
      };
    } catch (error) {
      return {
        success: false,
        status: 'failed',
        message: `CMI refund failed: ${error.message}`,
        gateway_response: error
      };
    }
  }

  /**
   * Private helper methods
   */
  private async validateOrder(order_id: number, amount: number): Promise<any> {
    const result = await db.query(
      'SELECT * FROM orders WHERE id = $1 AND status != $2',
      [order_id, 'cancelled']
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Order not found or cancelled');
    }

    const order = result.rows[0];

    if (Math.abs(order.total_amount - amount) > 0.01) { // Allow small floating point differences
      throw new ValidationError('Payment amount does not match order total');
    }

    return order;
  }

  private async savePaymentRecord(order_id: number, paymentData: PaymentData, result: PaymentResult): Promise<void> {
    await db.query(`
      INSERT INTO payments (
        order_id, transaction_id, amount, payment_method, payment_gateway,
        is_successful, status, gateway_response, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
    `, [
      order_id,
      result.transaction_id,
      paymentData.amount,
      paymentData.payment_method,
      paymentData.payment_gateway,
      result.success,
      result.status,
      JSON.stringify(result.gateway_response)
    ]);
  }

  private async updateOrderPaymentStatus(order_id: number, status: string): Promise<void> {
    await db.query(
      'UPDATE orders SET payment_status = $1, updated_at = NOW() WHERE id = $2',
      [status, order_id]
    );
  }

  private async saveRefundRecord(order_id: number, transaction_id: string, amount: number, reason: string, result: PaymentResult): Promise<void> {
    await db.query(`
      INSERT INTO refunds (
        order_id, original_transaction_id, refund_transaction_id, amount, reason,
        is_successful, status, gateway_response, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
    `, [
      order_id,
      transaction_id,
      result.transaction_id,
      amount,
      reason,
      result.success,
      result.status,
      JSON.stringify(result.gateway_response)
    ]);
  }

  /**
   * Get payment history for an order
   */
  async getPaymentHistory(order_id: number): Promise<any[]> {
    const result = await db.query(
      'SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC',
      [order_id]
    );

    return result.rows;
  }

  /**
   * Get refund history for an order
   */
  async getRefundHistory(order_id: number): Promise<any[]> {
    const result = await db.query(
      'SELECT * FROM refunds WHERE order_id = $1 ORDER BY created_at DESC',
      [order_id]
    );

    return result.rows;
  }
}

export const paymentService = new PaymentService();
