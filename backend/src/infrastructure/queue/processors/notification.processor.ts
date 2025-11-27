import { Job } from 'bull';
import { logger } from '@/infrastructure/monitoring/logger';

export interface NotificationJobData {
  userId: number;
  title: string;
  message: string;
  type: string;
  referenceType?: string;
  referenceId?: number;
}

export const notificationProcessor = async (job: Job<NotificationJobData>): Promise<void> => {
  const { userId, title, message, type, referenceType, referenceId } = job.data;
  
  try {
    logger.info(`Processing notification job ${job.id} for user ${userId}`);
    
    // Store notification in database
    const { db } = await import('@/infrastructure/database/connection');
    
    await db.query(
      `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, title, message, type, referenceType, referenceId]
    );
    
    // Send push notification if user has push tokens
    const pushTokens = await db.query(
      'SELECT token, device_type FROM push_tokens WHERE user_id = $1 AND is_active = true',
      [userId]
    );
    
    if (pushTokens.rows.length > 0) {
      // TODO: Implement push notification sending
      logger.info(`Sending push notification to ${pushTokens.rows.length} devices for user ${userId}`);
    }
    
    logger.info(`Notification job ${job.id} completed successfully`);
  } catch (error) {
    logger.error(`Notification job ${job.id} failed:`, error);
    throw error;
  }
};


