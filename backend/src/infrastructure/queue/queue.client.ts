import Bull, { Job } from 'bull';
import { config } from '@/config';
import { logger } from '@/infrastructure/monitoring/logger';

// Create queue instances
export const emailQueue = new Bull('email queue', {
  redis: {
    host: config.queue.redis.host,
    port: config.queue.redis.port,
    password: config.queue.redis.password,
    db: config.queue.redis.db,
  },
});

export const smsQueue = new Bull('sms queue', {
  redis: {
    host: config.queue.redis.host,
    port: config.queue.redis.port,
    password: config.queue.redis.password,
    db: config.queue.redis.db,
  },
});

export const notificationQueue = new Bull('notification queue', {
  redis: {
    host: config.queue.redis.host,
    port: config.queue.redis.port,
    password: config.queue.redis.password,
    db: config.queue.redis.db,
  },
});

export const analyticsQueue = new Bull('analytics queue', {
  redis: {
    host: config.queue.redis.host,
    port: config.queue.redis.port,
    password: config.queue.redis.password,
    db: config.queue.redis.db,
  },
});

export const imageProcessingQueue = new Bull('image processing queue', {
  redis: {
    host: config.queue.redis.host,
    port: config.queue.redis.port,
    password: config.queue.redis.password,
    db: config.queue.redis.db,
  },
});

// Queue event handlers
emailQueue.on('completed', (job: Job) => {
  logger.info(`Email job ${job.id} completed`);
});

emailQueue.on('failed', (job: Job, err: Error) => {
  logger.error(`Email job ${job.id} failed:`, err);
});

smsQueue.on('completed', (job: Job) => {
  logger.info(`SMS job ${job.id} completed`);
});

smsQueue.on('failed', (job: Job, err: Error) => {
  logger.error(`SMS job ${job.id} failed:`, err);
});

notificationQueue.on('completed', (job: Job) => {
  logger.info(`Notification job ${job.id} completed`);
});

notificationQueue.on('failed', (job: Job, err: Error) => {
  logger.error(`Notification job ${job.id} failed:`, err);
});

// Start queue processors
export async function startQueueProcessor(): Promise<void> {
  try {
    // Import processors (temporarily skip image processing due to storage service issues)
    const { emailProcessor } = await import('./processors/email.processor');
    const { smsProcessor } = await import('./processors/sms.processor');
    const { notificationProcessor } = await import('./processors/notification.processor');
    const { analyticsProcessor } = await import('./processors/analytics.processor');
    // const { imageProcessingProcessor } = await import('./processors/image-processing.processor');

    // Wrap processors with error handling
    const safeEmailProcessor = async (job: Job) => {
      try {
        return await emailProcessor(job);
      } catch (error) {
        logger.error(`Email processor error for job ${job.id}:`, error);
        throw error;
      }
    };

    const safeSmsProcessor = async (job: Job) => {
      try {
        return await smsProcessor(job);
      } catch (error) {
        logger.error(`SMS processor error for job ${job.id}:`, error);
        throw error;
      }
    };

    const safeNotificationProcessor = async (job: Job) => {
      try {
        return await notificationProcessor(job);
      } catch (error) {
        logger.error(`Notification processor error for job ${job.id}:`, error);
        throw error;
      }
    };

    const safeAnalyticsProcessor = async (job: Job) => {
      try {
        return await analyticsProcessor(job);
      } catch (error) {
        logger.error(`Analytics processor error for job ${job.id}:`, error);
        throw error;
      }
    };

    // Start processors with error handling
    emailQueue.process(config.queue.concurrency, safeEmailProcessor);
    smsQueue.process(config.queue.concurrency, safeSmsProcessor);
    notificationQueue.process(config.queue.concurrency, safeNotificationProcessor);
    analyticsQueue.process(config.queue.concurrency, safeAnalyticsProcessor);
    // imageProcessingQueue.process(config.queue.concurrency, imageProcessingProcessor);

    // Add error handlers for queue connection errors
    emailQueue.on('error', (error) => {
      logger.error('Email queue connection error:', error);
    });
    
    smsQueue.on('error', (error) => {
      logger.error('SMS queue connection error:', error);
    });
    
    notificationQueue.on('error', (error) => {
      logger.error('Notification queue connection error:', error);
    });
    
    analyticsQueue.on('error', (error) => {
      logger.error('Analytics queue connection error:', error);
    });

    logger.info('Queue processors started successfully (image processing temporarily disabled)');
  } catch (error) {
    logger.error('Failed to start queue processors:', error);
    // Don't throw - allow server to continue without queues
    logger.warn('Continuing without queue processors');
  }
}

// Graceful shutdown
export async function stopQueueProcessor(): Promise<void> {
  try {
    await Promise.all([
      emailQueue.close(),
      smsQueue.close(),
      notificationQueue.close(),
      analyticsQueue.close(),
      imageProcessingQueue.close(),
    ]);
    
    logger.info('Queue processors stopped successfully');
  } catch (error) {
    logger.error('Error stopping queue processors:', error);
    throw error;
  }
}


