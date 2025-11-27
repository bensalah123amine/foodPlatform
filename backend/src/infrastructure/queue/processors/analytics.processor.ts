import { Job } from 'bull';
import { logger } from '@/infrastructure/monitoring/logger';

export interface AnalyticsJobData {
  event: string;
  userId?: number;
  data: any;
  timestamp: Date;
}

export const analyticsProcessor = async (job: Job<AnalyticsJobData>): Promise<void> => {
  const { event, userId, data, timestamp } = job.data;
  
  try {
    logger.info(`Processing analytics job ${job.id} for event ${event}`);
    
    // Store analytics data in database
    const { db } = await import('@/infrastructure/database/connection');
    
    await db.query(
      `INSERT INTO analytics_events (event, user_id, data, created_at)
       VALUES ($1, $2, $3, $4)`,
      [event, userId, JSON.stringify(data), timestamp]
    );
    
    // Process specific analytics events
    switch (event) {
      case 'order_placed':
        await processOrderAnalytics(data);
        break;
      case 'restaurant_viewed':
        await processRestaurantViewAnalytics(data);
        break;
      case 'user_registered':
        await processUserRegistrationAnalytics(data);
        break;
      default:
        logger.info(`No specific processing for event: ${event}`);
    }
    
    logger.info(`Analytics job ${job.id} completed successfully`);
  } catch (error) {
    logger.error(`Analytics job ${job.id} failed:`, error);
    throw error;
  }
};

async function processOrderAnalytics(data: any): Promise<void> {
  // Update restaurant order statistics
  const { db } = await import('@/infrastructure/database/connection');
  
  await db.query(
    'UPDATE restaurants SET total_orders = total_orders + 1 WHERE id = $1',
    [data.restaurantId]
  );
  
  // Update menu item order statistics
  for (const item of data.items) {
    await db.query(
      'UPDATE menu_items SET total_orders = total_orders + $1 WHERE id = $2',
      [item.quantity, item.menuItemId]
    );
  }
}

async function processRestaurantViewAnalytics(data: any): Promise<void> {
  // Update restaurant view count
  const { db } = await import('@/infrastructure/database/connection');
  
  await db.query(
    'UPDATE restaurants SET view_count = COALESCE(view_count, 0) + 1 WHERE id = $1',
    [data.restaurantId]
  );
}

async function processUserRegistrationAnalytics(data: any): Promise<void> {
  // Update user registration statistics
  const { db } = await import('@/infrastructure/database/connection');
  
  await db.query(
    'UPDATE analytics_stats SET user_registrations = user_registrations + 1 WHERE date = CURRENT_DATE'
  );
}


