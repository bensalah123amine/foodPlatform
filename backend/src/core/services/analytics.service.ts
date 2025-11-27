import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';
import { NotFoundError, ValidationError } from '../../shared/errors';

export interface EventData {
  user_id?: number;
  restaurant_id?: number;
  order_id?: number;
  event_type: string;
  event_name: string;
  properties: any;
  timestamp?: Date;
}

export interface AnalyticsReport {
  period: string;
  metrics: {
    total_orders: number;
    total_revenue: number;
    total_users: number;
    total_restaurants: number;
    average_order_value: number;
    conversion_rate: number;
  };
  trends: {
    orders_growth: number;
    revenue_growth: number;
    user_growth: number;
  };
  breakdown: any;
}

export interface Statistics {
  orders: {
    total: number;
    completed: number;
    cancelled: number;
    pending: number;
  };
  revenue: {
    total: number;
    this_month: number;
    last_month: number;
  };
  users: {
    total: number;
    active: number;
    new_this_month: number;
  };
  restaurants: {
    total: number;
    active: number;
    pending_approval: number;
  };
}

export class AnalyticsService {
  /**
   * Track custom event
   */
  async trackEvent(eventData: EventData): Promise<void> {
    try {
      const { user_id, restaurant_id, order_id, event_type, event_name, properties, timestamp = new Date() } = eventData;

      await db.query(`
        INSERT INTO analytics_events (
          user_id, restaurant_id, order_id, event_type, event_name, 
          properties, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [user_id, restaurant_id, order_id, event_type, event_name, JSON.stringify(properties), timestamp]);

      logger.info(`Event tracked: ${event_name}`, {
        event_type,
        event_name,
        user_id,
        restaurant_id,
        order_id
      });
    } catch (error) {
      logger.error('Failed to track event:', error);
      throw new Error(`Failed to track event: ${error.message}`);
    }
  }

  /**
   * Track order events
   */
  async trackOrderEvent(order_id: number, event_name: string, properties: any = {}): Promise<void> {
    await this.trackEvent({
      order_id,
      event_type: 'order',
      event_name,
      properties: {
        ...properties,
        order_id
      }
    });
  }

  /**
   * Track user events
   */
  async trackUserEvent(user_id: number, event_name: string, properties: any = {}): Promise<void> {
    await this.trackEvent({
      user_id,
      event_type: 'user',
      event_name,
      properties: {
        ...properties,
        user_id
      }
    });
  }

  /**
   * Track restaurant events
   */
  async trackRestaurantEvent(restaurant_id: number, event_name: string, properties: any = {}): Promise<void> {
    await this.trackEvent({
      restaurant_id,
      event_type: 'restaurant',
      event_name,
      properties: {
        ...properties,
        restaurant_id
      }
    });
  }

  /**
   * Generate analytics report
   */
  async generateReport(period: 'daily' | 'weekly' | 'monthly' | 'yearly', startDate?: Date, endDate?: Date): Promise<AnalyticsReport> {
    try {
      const { start, end } = this.getDateRange(period, startDate, endDate);
      
      // Get basic metrics
      const metrics = await this.getMetrics(start, end);
      
      // Get trends
      const trends = await this.getTrends(period, start, end);
      
      // Get breakdown data
      const breakdown = await this.getBreakdown(start, end);

      return {
        period,
        metrics,
        trends,
        breakdown
      };
    } catch (error) {
      logger.error('Failed to generate analytics report:', error);
      throw new Error(`Failed to generate report: ${error.message}`);
    }
  }

  /**
   * Get platform statistics
   */
  async getStatistics(): Promise<Statistics> {
    try {
      const [ordersStats, revenueStats, usersStats, restaurantsStats] = await Promise.all([
        this.getOrdersStatistics(),
        this.getRevenueStatistics(),
        this.getUsersStatistics(),
        this.getRestaurantsStatistics()
      ]);

      return {
        orders: ordersStats,
        revenue: revenueStats,
        users: usersStats,
        restaurants: restaurantsStats
      };
    } catch (error) {
      logger.error('Failed to get statistics:', error);
      throw new Error(`Failed to get statistics: ${error.message}`);
    }
  }

  /**
   * Get user analytics
   */
  async getUserAnalytics(user_id: number, period: 'week' | 'month' | 'year' = 'month'): Promise<any> {
    try {
      const { start, end } = this.getDateRange(period);
      
      const [orderStats, favoriteStats, reviewStats] = await Promise.all([
        this.getUserOrderStats(user_id, start, end),
        this.getUserFavoriteStats(user_id),
        this.getUserReviewStats(user_id, start, end)
      ]);

      return {
        period,
        orders: orderStats,
        favorites: favoriteStats,
        reviews: reviewStats
      };
    } catch (error) {
      logger.error(`Failed to get user analytics for user ${user_id}:`, error);
      throw new Error(`Failed to get user analytics: ${error.message}`);
    }
  }

  /**
   * Get restaurant analytics
   */
  async getRestaurantAnalytics(restaurant_id: number, period: 'week' | 'month' | 'year' = 'month'): Promise<any> {
    try {
      const { start, end } = this.getDateRange(period);
      
      const [orderStats, revenueStats, menuStats, reviewStats] = await Promise.all([
        this.getRestaurantOrderStats(restaurant_id, start, end),
        this.getRestaurantRevenueStats(restaurant_id, start, end),
        this.getRestaurantMenuStats(restaurant_id),
        this.getRestaurantReviewStats(restaurant_id, start, end)
      ]);

      return {
        period,
        orders: orderStats,
        revenue: revenueStats,
        menu: menuStats,
        reviews: reviewStats
      };
    } catch (error) {
      logger.error(`Failed to get restaurant analytics for restaurant ${restaurant_id}:`, error);
      throw new Error(`Failed to get restaurant analytics: ${error.message}`);
    }
  }

  /**
   * Get popular menu items
   */
  async getPopularMenuItems(restaurant_id?: number, limit: number = 10): Promise<any[]> {
    try {
      let query = `
        SELECT mi.*, COUNT(oi.id) as order_count, SUM(oi.quantity) as total_quantity
        FROM menu_items mi
        LEFT JOIN order_items oi ON mi.id = oi.menu_item_id
        LEFT JOIN orders o ON oi.order_id = o.id
        WHERE mi.deleted_at IS NULL AND o.status = 'completed'
      `;
      
      const params: any[] = [];
      let paramCount = 0;

      if (restaurant_id) {
        paramCount++;
        query += ` AND mi.restaurant_id = $${paramCount}`;
        params.push(restaurant_id);
      }

      query += `
        GROUP BY mi.id
        ORDER BY total_quantity DESC, order_count DESC
        LIMIT $${paramCount + 1}
      `;
      params.push(limit);

      const result = await db.query(query, params);
      return result.rows;
    } catch (error) {
      logger.error('Failed to get popular menu items:', error);
      throw new Error(`Failed to get popular menu items: ${error.message}`);
    }
  }

  /**
   * Get conversion funnel
   */
  async getConversionFunnel(startDate: Date, endDate: Date): Promise<any> {
    try {
      const result = await db.query(`
        SELECT 
          COUNT(CASE WHEN event_name = 'page_view' THEN 1 END) as page_views,
          COUNT(CASE WHEN event_name = 'add_to_cart' THEN 1 END) as add_to_cart,
          COUNT(CASE WHEN event_name = 'checkout_start' THEN 1 END) as checkout_start,
          COUNT(CASE WHEN event_name = 'order_completed' THEN 1 END) as order_completed
        FROM analytics_events
        WHERE created_at BETWEEN $1 AND $2
          AND event_type = 'user'
      `, [startDate, endDate]);

      const funnel = result.rows[0];
      
      return {
        page_views: parseInt(funnel.page_views),
        add_to_cart: parseInt(funnel.add_to_cart),
        checkout_start: parseInt(funnel.checkout_start),
        order_completed: parseInt(funnel.order_completed),
        conversion_rates: {
          view_to_cart: funnel.page_views > 0 ? (funnel.add_to_cart / funnel.page_views * 100).toFixed(2) : 0,
          cart_to_checkout: funnel.add_to_cart > 0 ? (funnel.checkout_start / funnel.add_to_cart * 100).toFixed(2) : 0,
          checkout_to_order: funnel.checkout_start > 0 ? (funnel.order_completed / funnel.checkout_start * 100).toFixed(2) : 0
        }
      };
    } catch (error) {
      logger.error('Failed to get conversion funnel:', error);
      throw new Error(`Failed to get conversion funnel: ${error.message}`);
    }
  }

  /**
   * Private helper methods
   */
  private getDateRange(period: string, startDate?: Date, endDate?: Date): { start: Date; end: Date } {
    const now = new Date();
    let start: Date;
    let end: Date = endDate || now;

    if (startDate) {
      start = startDate;
    } else {
      start = new Date();
      switch (period) {
        case 'daily':
          start.setDate(start.getDate() - 1);
          break;
        case 'weekly':
          start.setDate(start.getDate() - 7);
          break;
        case 'monthly':
          start.setMonth(start.getMonth() - 1);
          break;
        case 'yearly':
          start.setFullYear(start.getFullYear() - 1);
          break;
        default:
          start.setMonth(start.getMonth() - 1);
      }
    }

    return { start, end };
  }

  private async getMetrics(start: Date, end: Date): Promise<any> {
    const [ordersResult, revenueResult, usersResult, restaurantsResult] = await Promise.all([
      db.query(`
        SELECT COUNT(*) as total_orders, 
               COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders
        FROM orders 
        WHERE created_at BETWEEN $1 AND $2
      `, [start, end]),
      
      db.query(`
        SELECT COALESCE(SUM(total_amount), 0) as total_revenue
        FROM orders 
        WHERE created_at BETWEEN $1 AND $2 AND status = 'completed'
      `, [start, end]),
      
      db.query(`
        SELECT COUNT(*) as total_users,
               COUNT(CASE WHEN created_at BETWEEN $1 AND $2 THEN 1 END) as new_users
        FROM users 
        WHERE deleted_at IS NULL
      `, [start, end]),
      
      db.query(`
        SELECT COUNT(*) as total_restaurants,
               COUNT(CASE WHEN status = 'active' THEN 1 END) as active_restaurants
        FROM restaurants 
        WHERE deleted_at IS NULL
      `)
    ]);

    const orders = ordersResult.rows[0];
    const revenue = revenueResult.rows[0];
    const users = usersResult.rows[0];
    const restaurants = restaurantsResult.rows[0];

    return {
      total_orders: parseInt(orders.total_orders),
      total_revenue: parseFloat(revenue.total_revenue),
      total_users: parseInt(users.total_users),
      total_restaurants: parseInt(restaurants.total_restaurants),
      average_order_value: orders.total_orders > 0 ? parseFloat(revenue.total_revenue) / parseInt(orders.total_orders) : 0,
      conversion_rate: 0 // This would be calculated based on specific business logic
    };
  }

  private async getTrends(period: string, start: Date, end: Date): Promise<any> {
    // This would compare current period with previous period
    // For now, return mock data
    return {
      orders_growth: 15.5,
      revenue_growth: 22.3,
      user_growth: 8.7
    };
  }

  private async getBreakdown(start: Date, end: Date): Promise<any> {
    // Get breakdown by various dimensions
    const [ordersByStatus, ordersByHour, ordersByDay] = await Promise.all([
      db.query(`
        SELECT status, COUNT(*) as count
        FROM orders 
        WHERE created_at BETWEEN $1 AND $2
        GROUP BY status
      `, [start, end]),
      
      db.query(`
        SELECT EXTRACT(HOUR FROM created_at) as hour, COUNT(*) as count
        FROM orders 
        WHERE created_at BETWEEN $1 AND $2
        GROUP BY EXTRACT(HOUR FROM created_at)
        ORDER BY hour
      `, [start, end]),
      
      db.query(`
        SELECT EXTRACT(DOW FROM created_at) as day_of_week, COUNT(*) as count
        FROM orders 
        WHERE created_at BETWEEN $1 AND $2
        GROUP BY EXTRACT(DOW FROM created_at)
        ORDER BY day_of_week
      `, [start, end])
    ]);

    return {
      orders_by_status: ordersByStatus.rows,
      orders_by_hour: ordersByHour.rows,
      orders_by_day: ordersByDay.rows
    };
  }

  private async getOrdersStatistics(): Promise<any> {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending
      FROM orders
    `);

    const stats = result.rows[0];
    return {
      total: parseInt(stats.total),
      completed: parseInt(stats.completed),
      cancelled: parseInt(stats.cancelled),
      pending: parseInt(stats.pending)
    };
  }

  private async getRevenueStatistics(): Promise<any> {
    const [totalResult, thisMonthResult, lastMonthResult] = await Promise.all([
      db.query(`
        SELECT COALESCE(SUM(total_amount), 0) as total
        FROM orders 
        WHERE status = 'completed'
      `),
      
      db.query(`
        SELECT COALESCE(SUM(total_amount), 0) as total
        FROM orders 
        WHERE status = 'completed' 
          AND created_at >= DATE_TRUNC('month', CURRENT_DATE)
      `),
      
      db.query(`
        SELECT COALESCE(SUM(total_amount), 0) as total
        FROM orders 
        WHERE status = 'completed' 
          AND created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
          AND created_at < DATE_TRUNC('month', CURRENT_DATE)
      `)
    ]);

    return {
      total: parseFloat(totalResult.rows[0].total),
      this_month: parseFloat(thisMonthResult.rows[0].total),
      last_month: parseFloat(lastMonthResult.rows[0].total)
    };
  }

  private async getUsersStatistics(): Promise<any> {
    const [totalResult, activeResult, newThisMonthResult] = await Promise.all([
      db.query(`
        SELECT COUNT(*) as total
        FROM users 
        WHERE deleted_at IS NULL
      `),
      
      db.query(`
        SELECT COUNT(*) as active
        FROM users 
        WHERE deleted_at IS NULL AND is_active = true
      `),
      
      db.query(`
        SELECT COUNT(*) as new_this_month
        FROM users 
        WHERE deleted_at IS NULL 
          AND created_at >= DATE_TRUNC('month', CURRENT_DATE)
      `)
    ]);

    return {
      total: parseInt(totalResult.rows[0].total),
      active: parseInt(activeResult.rows[0].active),
      new_this_month: parseInt(newThisMonthResult.rows[0].new_this_month)
    };
  }

  private async getRestaurantsStatistics(): Promise<any> {
    const [totalResult, activeResult, pendingResult] = await Promise.all([
      db.query(`
        SELECT COUNT(*) as total
        FROM restaurants 
        WHERE deleted_at IS NULL
      `),
      
      db.query(`
        SELECT COUNT(*) as active
        FROM restaurants 
        WHERE deleted_at IS NULL AND status = 'active'
      `),
      
      db.query(`
        SELECT COUNT(*) as pending_approval
        FROM restaurants 
        WHERE deleted_at IS NULL AND status = 'pending_approval'
      `)
    ]);

    return {
      total: parseInt(totalResult.rows[0].total),
      active: parseInt(activeResult.rows[0].active),
      pending_approval: parseInt(pendingResult.rows[0].pending_approval)
    };
  }

  private async getUserOrderStats(user_id: number, start: Date, end: Date): Promise<any> {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount END), 0) as total_spent
      FROM orders 
      WHERE user_id = $1 AND created_at BETWEEN $2 AND $3
    `, [user_id, start, end]);

    return result.rows[0];
  }

  private async getUserFavoriteStats(user_id: number): Promise<any> {
    const result = await db.query(`
      SELECT COUNT(*) as favorites_count
      FROM user_favorites 
      WHERE user_id = $1
    `, [user_id]);

    return result.rows[0];
  }

  private async getUserReviewStats(user_id: number, start: Date, end: Date): Promise<any> {
    const result = await db.query(`
      SELECT COUNT(*) as reviews_count
      FROM reviews 
      WHERE user_id = $1 AND created_at BETWEEN $2 AND $3 AND deleted_at IS NULL
    `, [user_id, start, end]);

    return result.rows[0];
  }

  private async getRestaurantOrderStats(restaurant_id: number, start: Date, end: Date): Promise<any> {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders
      FROM orders 
      WHERE restaurant_id = $1 AND created_at BETWEEN $2 AND $3
    `, [restaurant_id, start, end]);

    return result.rows[0];
  }

  private async getRestaurantRevenueStats(restaurant_id: number, start: Date, end: Date): Promise<any> {
    const result = await db.query(`
      SELECT 
        COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount END), 0) as total_revenue,
        COALESCE(AVG(CASE WHEN status = 'completed' THEN total_amount END), 0) as average_order_value
      FROM orders 
      WHERE restaurant_id = $1 AND created_at BETWEEN $2 AND $3
    `, [restaurant_id, start, end]);

    return result.rows[0];
  }

  private async getRestaurantMenuStats(restaurant_id: number): Promise<any> {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total_items,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_items
      FROM menu_items 
      WHERE restaurant_id = $1 AND deleted_at IS NULL
    `, [restaurant_id]);

    return result.rows[0];
  }

  private async getRestaurantReviewStats(restaurant_id: number, start: Date, end: Date): Promise<any> {
    const result = await db.query(`
      SELECT 
        COUNT(*) as total_reviews,
        COALESCE(AVG(rating), 0) as average_rating
      FROM reviews 
      WHERE restaurant_id = $1 AND created_at BETWEEN $2 AND $3 AND deleted_at IS NULL
    `, [restaurant_id, start, end]);

    return result.rows[0];
  }
}

export const analyticsService = new AnalyticsService();
