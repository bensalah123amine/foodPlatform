import twilio from 'twilio';
import { config } from '@/config';
import { logger } from '@/infrastructure/monitoring/logger';

class SMSService {
  private client?: twilio.Twilio;

  constructor() {
    if (config.sms.apiKey && config.sms.apiSecret) {
      this.client = twilio(config.sms.apiKey, config.sms.apiSecret);
    }
  }

  async sendOTP(phone: string, otp: string): Promise<void> {
    if (!this.client) {
      logger.warn('SMS service not configured, skipping OTP send');
      return;
    }

    const message = `Your Food Platform verification code is: ${otp}. This code will expire in 5 minutes.`;

    try {
      await this.client.messages.create({
        body: message,
        from: config.sms.fromNumber,
        to: phone,
      });
      
      logger.info(`OTP sent to ${phone}`);
    } catch (error) {
      logger.error('Error sending OTP SMS:', error);
      throw error;
    }
  }

  async sendPasswordResetSMS(phone: string, token: string): Promise<void> {
    if (!this.client) {
      logger.warn('SMS service not configured, skipping password reset SMS');
      return;
    }

    const message = `Your Food Platform password reset code is: ${token}. This code will expire in 1 hour.`;

    try {
      await this.client.messages.create({
        body: message,
        from: config.sms.fromNumber,
        to: phone,
      });
      
      logger.info(`Password reset SMS sent to ${phone}`);
    } catch (error) {
      logger.error('Error sending password reset SMS:', error);
      throw error;
    }
  }

  async sendOrderUpdateSMS(phone: string, orderNumber: string, status: string): Promise<void> {
    if (!this.client) {
      logger.warn('SMS service not configured, skipping order update SMS');
      return;
    }

    const statusMessages: Record<string, string> = {
      confirmed: 'Your order has been confirmed and is being prepared.',
      preparing: 'Your order is being prepared.',
      ready: 'Your order is ready for pickup.',
      picked_up: 'Your order has been picked up and is on the way.',
      delivered: 'Your order has been delivered. Enjoy your meal!',
      cancelled: 'Your order has been cancelled.',
    };

    const message = `Order #${orderNumber}: ${statusMessages[status] || 'Status updated.'}`;

    try {
      await this.client.messages.create({
        body: message,
        from: config.sms.fromNumber,
        to: phone,
      });
      
      logger.info(`Order update SMS sent to ${phone}`);
    } catch (error) {
      logger.error('Error sending order update SMS:', error);
      throw error;
    }
  }

  async sendPromotionSMS(phone: string, message: string): Promise<void> {
    if (!this.client) {
      logger.warn('SMS service not configured, skipping promotion SMS');
      return;
    }

    try {
      await this.client.messages.create({
        body: message,
        from: config.sms.fromNumber,
        to: phone,
      });
      
      logger.info(`Promotion SMS sent to ${phone}`);
    } catch (error) {
      logger.error('Error sending promotion SMS:', error);
      throw error;
    }
  }
}

export const smsService = new SMSService();


