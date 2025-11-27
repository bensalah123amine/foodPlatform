import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';
import { emailService } from './email.service';
import { smsService } from './sms.service';
import { NotFoundError, ValidationError } from '../../shared/errors';

export interface NotificationData {
  user_id?: number;
  restaurant_id?: number;
  order_id?: number;
  type: 'order_update' | 'promotion' | 'system' | 'payment' | 'delivery';
  title: string;
  message: string;
  data?: any;
  channels: ('push' | 'email' | 'sms' | 'in_app')[];
  priority?: 'low' | 'medium' | 'high' | 'urgent';
}

export interface PushNotificationData {
  user_id: number;
  title: string;
  body: string;
  data?: any;
  image?: string;
  action_url?: string;
}

export interface EmailNotificationData {
  to: string;
  subject: string;
  template: string;
  data: any;
  attachments?: any[];
}

export interface SMSNotificationData {
  to: string;
  message: string;
  template?: string;
  data?: any;
}

export interface InAppNotificationData {
  user_id: number;
  title: string;
  message: string;
  type: string;
  data?: any;
  action_url?: string;
}

export class NotificationService {
  /**
   * Send notification through multiple channels
   */
  async send(notificationData: NotificationData): Promise<any> {
    const { user_id, restaurant_id, order_id, type, title, message, data, channels, priority = 'medium' } = notificationData;

    try {
      // Save notification to database
      const notification = await this.saveNotification(notificationData);

      const results: any = {};

      // Send through each channel
      for (const channel of channels) {
        try {
          switch (channel) {
            case 'push':
              if (user_id) {
                results.push = await this.sendPush(user_id, title, message, data);
              }
              break;
            case 'email':
              if (user_id) {
                const user = await this.getUserEmail(user_id);
                if (user.email) {
                  results.email = await this.sendEmail(user.email, title, message, type, data);
                }
              }
              break;
            case 'sms':
              if (user_id) {
                const user = await this.getUserPhone(user_id);
                if (user.phone) {
                  results.sms = await this.sendSMS(user.phone, message);
                }
              }
              break;
            case 'in_app':
              if (user_id) {
                results.in_app = await this.sendInApp(user_id, title, message, type, data);
              }
              break;
          }
        } catch (error) {
          logger.error(`Failed to send ${channel} notification:`, error);
          results[channel] = { success: false, error: error.message };
        }
      }

      // Update notification status
      await this.updateNotificationStatus(notification.id, results);

      logger.info(`Notification sent: ${notification.id}`, {
        notification_id: notification.id,
        type,
        channels,
        results
      });

      return {
        notification_id: notification.id,
        results
      };
    } catch (error) {
      logger.error('Failed to send notification:', error);
      throw error;
    }
  }

  /**
   * Send push notification
   */
  async sendPush(user_id: number, title: string, body: string, data?: any): Promise<any> {
    try {
      // Get user's push tokens
      const tokens = await this.getUserPushTokens(user_id);
      
      if (tokens.length === 0) {
        return { success: false, message: 'No push tokens found' };
      }

      // This would integrate with actual push notification service (FCM, APNS, etc.)
      // For now, simulate push notification
      const pushData: PushNotificationData = {
        user_id,
        title,
        body,
        data
      };

      // Simulate sending to push service
      const results = await Promise.all(
        tokens.map(async (token) => {
          // Simulate push notification API call
          return {
            token: token.device_token,
            success: true,
            message_id: `push_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
          };
        })
      );

      // Log push notification
      logger.info(`Push notification sent to user ${user_id}`, {
        user_id,
        title,
        tokens_count: tokens.length,
        results
      });

      return {
        success: true,
        results,
        tokens_sent: tokens.length
      };
    } catch (error) {
      logger.error(`Push notification failed for user ${user_id}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send email notification
   */
  async sendEmail(to: string, subject: string, message: string, type: string, data?: any): Promise<any> {
    try {
      const emailData: EmailNotificationData = {
        to,
        subject,
        template: this.getEmailTemplate(type),
        data: { message, ...data }
      };

      // Use email service to send
      await emailService.sendTemplateEmail(emailData);

      logger.info(`Email notification sent to ${to}`, {
        to,
        subject,
        type
      });

      return { success: true, message: 'Email sent successfully' };
    } catch (error) {
      logger.error(`Email notification failed to ${to}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send SMS notification
   */
  async sendSMS(to: string, message: string): Promise<any> {
    try {
      const smsData: SMSNotificationData = {
        to,
        message
      };

      // Use SMS service to send
      await smsService.sendSMS(smsData);

      logger.info(`SMS notification sent to ${to}`, {
        to,
        message_length: message.length
      });

      return { success: true, message: 'SMS sent successfully' };
    } catch (error) {
      logger.error(`SMS notification failed to ${to}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send in-app notification
   */
  async sendInApp(user_id: number, title: string, message: string, type: string, data?: any): Promise<any> {
    try {
      const inAppData: InAppNotificationData = {
        user_id,
        title,
        message,
        type,
        data
      };

      // Save in-app notification to database
      await db.query(`
        INSERT INTO in_app_notifications (
          user_id, title, message, type, data, is_read, created_at
        ) VALUES ($1, $2, $3, $4, $5, false, NOW())
      `, [user_id, title, message, type, JSON.stringify(data)]);

      logger.info(`In-app notification sent to user ${user_id}`, {
        user_id,
        title,
        type
      });

      return { success: true, message: 'In-app notification saved' };
    } catch (error) {
      logger.error(`In-app notification failed for user ${user_id}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send order update notification
   */
  async sendOrderUpdate(order_id: number, status: string, message?: string): Promise<any> {
    try {
      // Get order details
      const orderResult = await db.query(`
        SELECT o.*, u.id as user_id, u.full_name, u.email, u.phone, r.name as restaurant_name
        FROM orders o
        JOIN users u ON o.user_id = u.id
        JOIN restaurants r ON o.restaurant_id = r.id
        WHERE o.id = $1
      `, [order_id]);

      if (orderResult.rows.length === 0) {
        throw new NotFoundError('Order not found');
      }

      const order = orderResult.rows[0];
      const defaultMessage = this.getOrderStatusMessage(status, order.restaurant_name);

      const notificationData: NotificationData = {
        user_id: order.user_id,
        order_id: order.id,
        type: 'order_update',
        title: `Order Update - ${order.restaurant_name}`,
        message: message || defaultMessage,
        data: {
          order_id: order.id,
          status,
          restaurant_name: order.restaurant_name,
          total_amount: order.total_amount
        },
        channels: ['push', 'in_app'],
        priority: 'high'
      };

      return await this.send(notificationData);
    } catch (error) {
      logger.error(`Order update notification failed for order ${order_id}:`, error);
      throw error;
    }
  }

  /**
   * Send promotion notification
   */
  async sendPromotion(user_ids: number[], promotion: any): Promise<any> {
    try {
      const results = [];

      for (const user_id of user_ids) {
        const notificationData: NotificationData = {
          user_id,
          type: 'promotion',
          title: promotion.title,
          message: promotion.message,
          data: {
            promotion_id: promotion.id,
            discount_percentage: promotion.discount_percentage,
            valid_until: promotion.valid_until
          },
          channels: ['push', 'email', 'in_app'],
          priority: 'medium'
        };

        const result = await this.send(notificationData);
        results.push(result);
      }

      logger.info(`Promotion notification sent to ${user_ids.length} users`, {
        promotion_id: promotion.id,
        users_count: user_ids.length
      });

      return results;
    } catch (error) {
      logger.error('Promotion notification failed:', error);
      throw error;
    }
  }

  /**
   * Get user notifications
   */
  async getUserNotifications(user_id: number, options: { page?: number; limit?: number; unread_only?: boolean } = {}): Promise<any> {
    const { page = 1, limit = 20, unread_only = false } = options;
    const offset = (page - 1) * limit;

    let whereConditions = ['user_id = $1'];
    let params: any[] = [user_id];
    let paramCount = 1;

    if (unread_only) {
      paramCount++;
      whereConditions.push(`is_read = $${paramCount}`);
      params.push(false);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(`
      SELECT COUNT(*) as total
      FROM in_app_notifications
      WHERE ${whereClause}
    `, params);
    const total = parseInt(countResult.rows[0].total);

    // Get notifications
    const notificationsResult = await db.query(`
      SELECT * FROM in_app_notifications
      WHERE ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...params, limit, offset]);

    const totalPages = Math.ceil(total / limit);

    return {
      notifications: notificationsResult.rows,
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
   * Mark notification as read
   */
  async markAsRead(notification_id: number, user_id: number): Promise<void> {
    const result = await db.query(
      'UPDATE in_app_notifications SET is_read = true, read_at = NOW() WHERE id = $1 AND user_id = $2',
      [notification_id, user_id]
    );

    if (result.rowCount === 0) {
      throw new NotFoundError('Notification not found');
    }
  }

  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(user_id: number): Promise<void> {
    await db.query(
      'UPDATE in_app_notifications SET is_read = true, read_at = NOW() WHERE user_id = $1 AND is_read = false',
      [user_id]
    );
  }

  /**
   * Private helper methods
   */
  private async saveNotification(notificationData: NotificationData): Promise<any> {
    const result = await db.query(`
      INSERT INTO notifications (
        user_id, restaurant_id, order_id, type, title, message, data, 
        channels, priority, status, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', NOW())
      RETURNING *
    `, [
      notificationData.user_id,
      notificationData.restaurant_id,
      notificationData.order_id,
      notificationData.type,
      notificationData.title,
      notificationData.message,
      JSON.stringify(notificationData.data),
      JSON.stringify(notificationData.channels),
      notificationData.priority
    ]);

    return result.rows[0];
  }

  private async updateNotificationStatus(notification_id: number, results: any): Promise<void> {
    const status = Object.values(results).some((result: any) => result.success) ? 'sent' : 'failed';
    
    await db.query(
      'UPDATE notifications SET status = $1, results = $2, updated_at = NOW() WHERE id = $3',
      [status, JSON.stringify(results), notification_id]
    );
  }

  private async getUserEmail(user_id: number): Promise<any> {
    const result = await db.query(
      'SELECT email FROM users WHERE id = $1',
      [user_id]
    );

    return result.rows[0] || {};
  }

  private async getUserPhone(user_id: number): Promise<any> {
    const result = await db.query(
      'SELECT phone FROM users WHERE id = $1',
      [user_id]
    );

    return result.rows[0] || {};
  }

  private async getUserPushTokens(user_id: number): Promise<any[]> {
    const result = await db.query(
      'SELECT device_token, platform FROM user_push_tokens WHERE user_id = $1 AND is_active = true',
      [user_id]
    );

    return result.rows;
  }

  private getEmailTemplate(type: string): string {
    const templates: { [key: string]: string } = {
      'order_update': 'order-update',
      'promotion': 'promotion',
      'system': 'system',
      'payment': 'payment',
      'delivery': 'delivery'
    };

    return templates[type] || 'default';
  }

  private getOrderStatusMessage(status: string, restaurantName: string): string {
    const messages: { [key: string]: string } = {
      'pending': `Your order from ${restaurantName} has been received and is being processed.`,
      'confirmed': `Your order from ${restaurantName} has been confirmed and is being prepared.`,
      'preparing': `Your order from ${restaurantName} is being prepared.`,
      'ready': `Your order from ${restaurantName} is ready for pickup.`,
      'out_for_delivery': `Your order from ${restaurantName} is out for delivery.`,
      'delivered': `Your order from ${restaurantName} has been delivered. Enjoy your meal!`,
      'cancelled': `Your order from ${restaurantName} has been cancelled.`
    };

    return messages[status] || `Your order from ${restaurantName} status has been updated to ${status}.`;
  }
}

export const notificationService = new NotificationService();
