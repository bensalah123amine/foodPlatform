import Stripe from 'stripe';
import { logger } from '../../monitoring/logger';
import { config } from '../../../config';
import {
  IPaymentGateway,
  PaymentGatewayRequest,
  PaymentGatewayResponse,
  RefundRequest,
  RefundResponse,
} from './IPaymentGateway';

export class StripeClient implements IPaymentGateway {
  private stripe: Stripe;

  constructor() {
    this.stripe = new Stripe(config.payment.stripe.secretKey, {
      apiVersion: '2023-10-16',
    });
  }

  async processPayment(request: PaymentGatewayRequest): Promise<PaymentGatewayResponse> {
    try {
      // Create payment intent
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(request.amount * 100), // Convert to cents
        currency: request.currency.toLowerCase(),
        metadata: {
          order_id: request.orderId,
          customer_email: request.customerEmail,
          customer_phone: request.customerPhone || '',
          description: request.description || `Payment for order ${request.orderId}`,
          ...request.metadata,
        },
        description: request.description || `Payment for order ${request.orderId}`,
        receipt_email: request.customerEmail,
        automatic_payment_methods: {
          enabled: true,
        },
      });

      return {
        success: true,
        transactionId: paymentIntent.id,
        status: this.mapStripeStatus(paymentIntent.status),
        amount: request.amount,
        currency: request.currency,
        gatewayResponse: {
          client_secret: paymentIntent.client_secret,
          status: paymentIntent.status,
          payment_intent: paymentIntent,
        },
      };
    } catch (error) {
      logger.error('Stripe Payment Processing Error:', error);
      return {
        success: false,
        transactionId: '',
        status: 'failed',
        amount: request.amount,
        currency: request.currency,
        gatewayResponse: null,
        error: error.message || 'Payment processing failed',
        errorCode: error.code || 'STRIPE_ERROR',
      };
    }
  }

  async verifyPayment(transactionId: string): Promise<PaymentGatewayResponse> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(transactionId);

      return {
        success: true,
        transactionId: transactionId,
        status: this.mapStripeStatus(paymentIntent.status),
        amount: paymentIntent.amount / 100, // Convert from cents
        currency: paymentIntent.currency.toUpperCase(),
        gatewayResponse: {
          payment_intent: paymentIntent,
        },
      };
    } catch (error) {
      logger.error('Stripe Payment Verification Error:', error);
      return {
        success: false,
        transactionId: transactionId,
        status: 'failed',
        amount: 0,
        currency: '',
        gatewayResponse: null,
        error: error.message || 'Payment verification failed',
        errorCode: error.code || 'STRIPE_ERROR',
      };
    }
  }

  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    try {
      const refundData: Stripe.RefundCreateParams = {
        payment_intent: request.transactionId,
        reason: request.reason ? 'requested_by_customer' : undefined,
      };

      if (request.amount) {
        refundData.amount = Math.round(request.amount * 100); // Convert to cents
      }

      const refund = await this.stripe.refunds.create(refundData);

      return {
        success: true,
        refundId: refund.id,
        amount: refund.amount / 100, // Convert from cents
        status: this.mapStripeRefundStatus(refund.status),
      };
    } catch (error) {
      logger.error('Stripe Refund Error:', error);
      return {
        success: false,
        refundId: '',
        amount: 0,
        status: 'failed',
        error: error.message || 'Refund processing failed',
        errorCode: error.code || 'STRIPE_ERROR',
      };
    }
  }

  async getPaymentDetails(transactionId: string): Promise<PaymentGatewayResponse> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(transactionId);

      return {
        success: true,
        transactionId: transactionId,
        status: this.mapStripeStatus(paymentIntent.status),
        amount: paymentIntent.amount / 100, // Convert from cents
        currency: paymentIntent.currency.toUpperCase(),
        gatewayResponse: {
          payment_intent: paymentIntent,
        },
      };
    } catch (error) {
      logger.error('Stripe Get Payment Details Error:', error);
      return {
        success: false,
        transactionId: transactionId,
        status: 'failed',
        amount: 0,
        currency: '',
        gatewayResponse: null,
        error: error.message || 'Failed to get payment details',
        errorCode: error.code || 'STRIPE_ERROR',
      };
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      // Test Stripe connection by retrieving account info
      await this.stripe.accounts.retrieve();
      return true;
    } catch (error) {
      logger.error('Stripe Availability Check Error:', error);
      return false;
    }
  }

  getSupportedCurrencies(): string[] {
    return [
      'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'SEK', 'NOK', 'DKK',
      'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'HRK', 'RUB', 'TRY', 'BRL', 'MXN',
      'ARS', 'CLP', 'COP', 'PEN', 'UYU', 'VEF', 'ZAR', 'NGN', 'EGP', 'MAD',
      'TND', 'DZD', 'LBP', 'JOD', 'KWD', 'SAR', 'AED', 'QAR', 'BHD', 'OMR',
      'KWD', 'ILS', 'PKR', 'INR', 'LKR', 'BDT', 'NPR', 'MMK', 'THB', 'VND',
      'IDR', 'MYR', 'SGD', 'PHP', 'KRW', 'CNY', 'HKD', 'TWD', 'NZD'
    ];
  }

  getSupportedPaymentMethods(): string[] {
    return ['card', 'bank_transfer', 'wallet', 'klarna', 'afterpay', 'apple_pay', 'google_pay'];
  }

  private mapStripeStatus(status: Stripe.PaymentIntent.Status): 'pending' | 'completed' | 'failed' | 'cancelled' {
    switch (status) {
      case 'requires_payment_method':
      case 'requires_confirmation':
      case 'requires_action':
      case 'processing':
        return 'pending';
      case 'succeeded':
        return 'completed';
      case 'canceled':
        return 'cancelled';
      case 'requires_capture':
      case 'payment_failed':
      default:
        return 'failed';
    }
  }

  private mapStripeRefundStatus(status: Stripe.Refund.Status): 'pending' | 'completed' | 'failed' {
    switch (status) {
      case 'pending':
        return 'pending';
      case 'succeeded':
        return 'completed';
      case 'failed':
      case 'canceled':
      default:
        return 'failed';
    }
  }

  /**
   * Create a payment method
   */
  async createPaymentMethod(cardData: {
    number: string;
    exp_month: number;
    exp_year: number;
    cvc: string;
  }): Promise<Stripe.PaymentMethod> {
    return await this.stripe.paymentMethods.create({
      type: 'card',
      card: cardData,
    });
  }

  /**
   * Create a customer
   */
  async createCustomer(customerData: {
    email: string;
    name?: string;
    phone?: string;
    metadata?: Record<string, string>;
  }): Promise<Stripe.Customer> {
    return await this.stripe.customers.create(customerData);
  }

  /**
   * Get customer by ID
   */
  async getCustomer(customerId: string): Promise<Stripe.Customer> {
    return await this.stripe.customers.retrieve(customerId) as Stripe.Customer;
  }

  /**
   * Update customer
   */
  async updateCustomer(customerId: string, updateData: Stripe.CustomerUpdateParams): Promise<Stripe.Customer> {
    return await this.stripe.customers.update(customerId, updateData);
  }

  /**
   * Delete customer
   */
  async deleteCustomer(customerId: string): Promise<Stripe.DeletedCustomer> {
    return await this.stripe.customers.del(customerId);
  }
}

export const stripeClient = new StripeClient();
