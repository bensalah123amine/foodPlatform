import nodemailer from 'nodemailer';
import { config } from '@/config';
import { logger } from '@/infrastructure/monitoring/logger';

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      service: config.email.provider,
      auth: {
        user: config.email.fromEmail,
        pass: config.email.apiKey,
      },
    });
  }

  async sendEmailVerification(email: string, token: string): Promise<void> {
    const verificationUrl = `${config.app.url}/verify-email?token=${token}`;
    
    const mailOptions = {
      from: config.email.fromEmail,
      to: email,
      subject: 'Verify Your Email - Food Platform',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to Food Platform!</h2>
          <p>Please click the button below to verify your email address:</p>
          <a href="${verificationUrl}" style="background-color: #4CAF50; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Verify Email</a>
          <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
          <p>${verificationUrl}</p>
          <p>This link will expire in 24 hours.</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      logger.info(`Email verification sent to ${email}`);
    } catch (error) {
      logger.error('Error sending email verification:', error);
      throw error;
    }
  }

  async sendPasswordResetEmail(email: string, name: string, token: string): Promise<void> {
    const resetUrl = `${config.app.url}/reset-password?token=${token}`;
    
    const mailOptions = {
      from: config.email.fromEmail,
      to: email,
      subject: 'Reset Your Password - Food Platform',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Password Reset Request</h2>
          <p>Hello ${name},</p>
          <p>You requested to reset your password. Please click the button below to reset it:</p>
          <a href="${resetUrl}" style="background-color: #f44336; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Reset Password</a>
          <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
          <p>${resetUrl}</p>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request this password reset, please ignore this email.</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      logger.info(`Password reset email sent to ${email}`);
    } catch (error) {
      logger.error('Error sending password reset email:', error);
      throw error;
    }
  }

  async sendOrderConfirmation(email: string, orderData: any): Promise<void> {
    const mailOptions = {
      from: config.email.fromEmail,
      to: email,
      subject: `Order Confirmation #${orderData.order_number} - Food Platform`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Order Confirmation</h2>
          <p>Thank you for your order!</p>
          <p><strong>Order Number:</strong> ${orderData.order_number}</p>
          <p><strong>Restaurant:</strong> ${orderData.restaurant_name}</p>
          <p><strong>Total:</strong> ${orderData.total}</p>
          <p><strong>Estimated Delivery:</strong> ${orderData.estimated_delivery}</p>
          <p>We'll notify you when your order is ready for delivery.</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      logger.info(`Order confirmation email sent to ${email}`);
    } catch (error) {
      logger.error('Error sending order confirmation email:', error);
      throw error;
    }
  }

  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    const mailOptions = {
      from: config.email.fromEmail,
      to: email,
      subject: 'Welcome to Food Platform!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome to Food Platform!</h2>
          <p>Hello ${name},</p>
          <p>Welcome to Food Platform! We're excited to have you on board.</p>
          <p>You can now:</p>
          <ul>
            <li>Browse restaurants and menus</li>
            <li>Place orders for delivery</li>
            <li>Track your orders in real-time</li>
            <li>Rate and review restaurants</li>
          </ul>
          <p>If you have any questions, feel free to contact our support team.</p>
          <p>Happy ordering!</p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      logger.info(`Welcome email sent to ${email}`);
    } catch (error) {
      logger.error('Error sending welcome email:', error);
      throw error;
    }
  }
}

export const emailService = new EmailService();


