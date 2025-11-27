export interface PaymentGatewayResponse {
  success: boolean;
  transactionId: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  amount: number;
  currency: string;
  gatewayResponse: any;
  error?: string;
  errorCode?: string;
}

export interface PaymentGatewayRequest {
  amount: number;
  currency: string;
  orderId: string;
  customerEmail: string;
  customerPhone?: string;
  description?: string;
  returnUrl?: string;
  cancelUrl?: string;
  metadata?: Record<string, any>;
}

export interface RefundRequest {
  transactionId: string;
  amount?: number;
  reason?: string;
}

export interface RefundResponse {
  success: boolean;
  refundId: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed';
  error?: string;
  errorCode?: string;
}

export interface IPaymentGateway {
  /**
   * Process a payment
   */
  processPayment(request: PaymentGatewayRequest): Promise<PaymentGatewayResponse>;

  /**
   * Verify a payment status
   */
  verifyPayment(transactionId: string): Promise<PaymentGatewayResponse>;

  /**
   * Refund a payment
   */
  refundPayment(request: RefundRequest): Promise<RefundResponse>;

  /**
   * Get payment details
   */
  getPaymentDetails(transactionId: string): Promise<PaymentGatewayResponse>;

  /**
   * Check if gateway is available
   */
  isAvailable(): Promise<boolean>;

  /**
   * Get supported currencies
   */
  getSupportedCurrencies(): string[];

  /**
   * Get supported payment methods
   */
  getSupportedPaymentMethods(): string[];
}
