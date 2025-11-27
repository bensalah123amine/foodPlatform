import Bull from 'bull';

export interface SendNotificationJobData {
  userId: number;
  title: string;
  body: string;
  type: 'order_update' | 'promotion' | 'system' | 'review_response' | 'payment' | 'delivery';
  data?: Record<string, any>;
  channels: Array<'email' | 'sms' | 'push' | 'in_app'>;
  email?: string;
  phone?: string;
  priority?: 'low' | 'normal' | 'high';
  delay?: number;
}

export interface SendNotificationJobOptions {
  attempts?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
  delay?: number;
}

export class SendNotificationJob {
  constructor(private queue: Bull.Queue) {}

  /**
   * Add notification job to queue
   */
  async add(data: SendNotificationJobData, options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    const defaultOptions: SendNotificationJobOptions = {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: 10,
      removeOnFail: 5,
      ...options,
    };

    return await this.queue.add('send-notification', data, defaultOptions);
  }

  /**
   * Add bulk notification job to queue
   */
  async addBulk(notifications: SendNotificationJobData[], options: SendNotificationJobOptions = {}): Promise<Bull.Job[]> {
    const defaultOptions: SendNotificationJobOptions = {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: 10,
      removeOnFail: 5,
      ...options,
    };

    const jobs = notifications.map(notification => ({
      name: 'send-notification',
      data: notification,
      opts: defaultOptions,
    }));

    return await this.queue.addBulk(jobs);
  }

  /**
   * Add delayed notification job
   */
  async addDelayed(data: SendNotificationJobData, delay: number, options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    return await this.add(data, { ...options, delay });
  }

  /**
   * Add priority notification job
   */
  async addPriority(data: SendNotificationJobData, priority: 'low' | 'normal' | 'high', options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    const priorityMap = { low: 1, normal: 5, high: 10 };
    return await this.queue.add('send-notification', data, {
      ...options,
      priority: priorityMap[priority],
    });
  }

  /**
   * Send order update notification
   */
  async sendOrderUpdate(orderId: number, userId: number, status: string, options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      userId,
      title: 'Order Update',
      body: `Your order #${orderId} status has been updated to ${status}`,
      type: 'order_update',
      data: { orderId, status },
      channels: ['push', 'in_app'],
      priority: 'normal',
    }, options);
  }

  /**
   * Send payment notification
   */
  async sendPaymentNotification(userId: number, orderId: number, status: string, amount: number, options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      userId,
      title: 'Payment Update',
      body: `Payment for order #${orderId} (${amount} MAD) has been ${status}`,
      type: 'payment',
      data: { orderId, status, amount },
      channels: ['email', 'push', 'in_app'],
      priority: 'high',
    }, options);
  }

  /**
   * Send promotion notification
   */
  async sendPromotionNotification(userId: number, title: string, message: string, promoCode?: string, options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      userId,
      title,
      body: message,
      type: 'promotion',
      data: { promoCode },
      channels: ['email', 'push', 'in_app'],
      priority: 'low',
    }, options);
  }

  /**
   * Send system notification
   */
  async sendSystemNotification(userId: number, title: string, message: string, options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      userId,
      title,
      body: message,
      type: 'system',
      channels: ['in_app'],
      priority: 'normal',
    }, options);
  }

  /**
   * Send review response notification
   */
  async sendReviewResponseNotification(userId: number, restaurantId: number, restaurantName: string, options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      userId,
      title: 'Restaurant Response',
      body: `${restaurantName} has responded to your review`,
      type: 'review_response',
      data: { restaurantId, restaurantName },
      channels: ['push', 'in_app'],
      priority: 'normal',
    }, options);
  }

  /**
   * Send delivery notification
   */
  async sendDeliveryNotification(userId: number, orderId: number, driverName: string, estimatedTime: string, options: SendNotificationJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      userId,
      title: 'Delivery Update',
      body: `Your order #${orderId} is out for delivery with ${driverName}. Estimated delivery: ${estimatedTime}`,
      type: 'delivery',
      data: { orderId, driverName, estimatedTime },
      channels: ['push', 'in_app'],
      priority: 'high',
    }, options);
  }

  /**
   * Get job by ID
   */
  async getJob(jobId: string): Promise<Bull.Job | null> {
    return await this.queue.getJob(jobId);
  }

  /**
   * Get job status
   */
  async getJobStatus(jobId: string): Promise<string | null> {
    const job = await this.getJob(jobId);
    return job ? await job.getState() : null;
  }

  /**
   * Cancel job
   */
  async cancelJob(jobId: string): Promise<boolean> {
    const job = await this.getJob(jobId);
    if (job) {
      await job.remove();
      return true;
    }
    return false;
  }

  /**
   * Get queue statistics
   */
  async getStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  }> {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.queue.getWaiting(),
      this.queue.getActive(),
      this.queue.getCompleted(),
      this.queue.getFailed(),
      this.queue.getDelayed(),
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    };
  }

  /**
   * Clean completed jobs
   */
  async cleanCompleted(grace: number = 5000): Promise<void> {
    await this.queue.clean(grace, 'completed');
  }

  /**
   * Clean failed jobs
   */
  async cleanFailed(grace: number = 5000): Promise<void> {
    await this.queue.clean(grace, 'failed');
  }

  /**
   * Pause queue
   */
  async pause(): Promise<void> {
    await this.queue.pause();
  }

  /**
   * Resume queue
   */
  async resume(): Promise<void> {
    await this.queue.resume();
  }

  /**
   * Check if queue is paused
   */
  async isPaused(): Promise<boolean> {
    return await this.queue.isPaused();
  }
}
