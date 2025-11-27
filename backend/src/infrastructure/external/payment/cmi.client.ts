import axios, { AxiosInstance } from 'axios';
import { logger } from '../../monitoring/logger';
import { config } from '../../../config';
import {
  IPaymentGateway,
  PaymentGatewayRequest,
  PaymentGatewayResponse,
  RefundRequest,
  RefundResponse,
} from './IPaymentGateway';

export class CMI implements IPaymentGateway {
  private client: AxiosInstance;
  private readonly baseUrl: string;
  private readonly merchantId: string;
  private readonly apiKey: string;
  private readonly secretKey: string;

  constructor() {
    this.baseUrl = config.payment.cmi.baseUrl;
    this.merchantId = config.payment.cmi.merchantId;
    this.apiKey = config.payment.cmi.apiKey;
    this.secretKey = config.payment.cmi.secretKey;

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
    });

    // Add request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.debug('CMI Payment Request:', {
          url: config.url,
          method: config.method,
          data: config.data,
        });
        return config;
      },
      (error) => {
        logger.error('CMI Payment Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        logger.debug('CMI Payment Response:', {
          status: response.status,
          data: response.data,
        });
        return response;
      },
      (error) => {
        logger.error('CMI Payment Response Error:', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });
        return Promise.reject(error);
      }
    );
  }

  async processPayment(request: PaymentGatewayRequest): Promise<PaymentGatewayResponse> {
    try {
      const paymentData = {
        merchant_id: this.merchantId,
        amount: request.amount,
        currency: request.currency,
        order_id: request.orderId,
        customer_email: request.customerEmail,
        customer_phone: request.customerPhone,
        description: request.description || `Payment for order ${request.orderId}`,
        return_url: request.returnUrl,
        cancel_url: request.cancelUrl,
        metadata: request.metadata,
        timestamp: new Date().toISOString(),
      };

      // Generate signature for security
      const signature = this.generateSignature(paymentData);
      paymentData['signature'] = signature;

      const response = await this.client.post('/payment/create', paymentData);

      if (response.data.success) {
        return {
          success: true,
          transactionId: response.data.transaction_id,
          status: response.data.status,
          amount: request.amount,
          currency: request.currency,
          gatewayResponse: response.data,
        };
      } else {
        return {
          success: false,
          transactionId: '',
          status: 'failed',
          amount: request.amount,
          currency: request.currency,
          gatewayResponse: response.data,
          error: response.data.error_message || 'Payment failed',
          errorCode: response.data.error_code,
        };
      }
    } catch (error) {
      logger.error('CMI Payment Processing Error:', error);
      return {
        success: false,
        transactionId: '',
        status: 'failed',
        amount: request.amount,
        currency: request.currency,
        gatewayResponse: null,
        error: error.message || 'Payment processing failed',
        errorCode: 'CMI_ERROR',
      };
    }
  }

  async verifyPayment(transactionId: string): Promise<PaymentGatewayResponse> {
    try {
      const response = await this.client.get(`/payment/verify/${transactionId}`);

      if (response.data.success) {
        return {
          success: true,
          transactionId: transactionId,
          status: response.data.status,
          amount: response.data.amount,
          currency: response.data.currency,
          gatewayResponse: response.data,
        };
      } else {
        return {
          success: false,
          transactionId: transactionId,
          status: 'failed',
          amount: 0,
          currency: '',
          gatewayResponse: response.data,
          error: response.data.error_message || 'Payment verification failed',
          errorCode: response.data.error_code,
        };
      }
    } catch (error) {
      logger.error('CMI Payment Verification Error:', error);
      return {
        success: false,
        transactionId: transactionId,
        status: 'failed',
        amount: 0,
        currency: '',
        gatewayResponse: null,
        error: error.message || 'Payment verification failed',
        errorCode: 'CMI_ERROR',
      };
    }
  }

  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    try {
      const refundData = {
        transaction_id: request.transactionId,
        amount: request.amount,
        reason: request.reason || 'Refund requested',
        timestamp: new Date().toISOString(),
      };

      // Generate signature for security
      const signature = this.generateSignature(refundData);
      refundData['signature'] = signature;

      const response = await this.client.post('/payment/refund', refundData);

      if (response.data.success) {
        return {
          success: true,
          refundId: response.data.refund_id,
          amount: response.data.amount,
          status: response.data.status,
        };
      } else {
        return {
          success: false,
          refundId: '',
          amount: 0,
          status: 'failed',
          error: response.data.error_message || 'Refund failed',
          errorCode: response.data.error_code,
        };
      }
    } catch (error) {
      logger.error('CMI Refund Error:', error);
      return {
        success: false,
        refundId: '',
        amount: 0,
        status: 'failed',
        error: error.message || 'Refund processing failed',
        errorCode: 'CMI_ERROR',
      };
    }
  }

  async getPaymentDetails(transactionId: string): Promise<PaymentGatewayResponse> {
    try {
      const response = await this.client.get(`/payment/details/${transactionId}`);

      if (response.data.success) {
        return {
          success: true,
          transactionId: transactionId,
          status: response.data.status,
          amount: response.data.amount,
          currency: response.data.currency,
          gatewayResponse: response.data,
        };
      } else {
        return {
          success: false,
          transactionId: transactionId,
          status: 'failed',
          amount: 0,
          currency: '',
          gatewayResponse: response.data,
          error: response.data.error_message || 'Failed to get payment details',
          errorCode: response.data.error_code,
        };
      }
    } catch (error) {
      logger.error('CMI Get Payment Details Error:', error);
      return {
        success: false,
        transactionId: transactionId,
        status: 'failed',
        amount: 0,
        currency: '',
        gatewayResponse: null,
        error: error.message || 'Failed to get payment details',
        errorCode: 'CMI_ERROR',
      };
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await this.client.get('/health');
      return response.status === 200;
    } catch (error) {
      logger.error('CMI Availability Check Error:', error);
      return false;
    }
  }

  getSupportedCurrencies(): string[] {
    return ['MAD', 'USD', 'EUR'];
  }

  getSupportedPaymentMethods(): string[] {
    return ['card', 'bank_transfer', 'wallet'];
  }

  private generateSignature(data: any): string {
    // Implement signature generation based on CMI's requirements
    // This is a simplified example - actual implementation should follow CMI's documentation
    const crypto = require('crypto');
    const sortedKeys = Object.keys(data).sort();
    const signatureString = sortedKeys
      .map(key => `${key}=${data[key]}`)
      .join('&');
    
    return crypto
      .createHmac('sha256', this.secretKey)
      .update(signatureString)
      .digest('hex');
  }
}

export const cmiClient = new CMI();
