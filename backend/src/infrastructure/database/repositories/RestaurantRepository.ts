import { BaseRepository } from './BaseRepository';

export interface Restaurant {
  id: number;
  owner_id: number;
  category_id?: number;
  name: string;
  name_ar?: string;
  slug: string;
  description?: string;
  description_ar?: string;
  logo?: string;
  cover_image?: string;
  phone?: string;
  email?: string;
  address?: string;
  city_id: number;
  latitude?: number;
  longitude?: number;
  status: string;
  rating: number;
  total_reviews: number;
  delivery_time_min: number;
  delivery_time_max: number;
  minimum_order: number;
  delivery_fee: number;
  commission_rate: number;
  is_featured: boolean;
  is_accepting_orders: boolean;
  opens_at?: string;
  closes_at?: string;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date;
}

export class RestaurantRepository extends BaseRepository<Restaurant> {
  constructor() {
    super('restaurants');
  }

  /**
   * Find restaurants by category
   */
  async findByCategory(categoryId: number, options: { page?: number; limit?: number } = {}): Promise<{ restaurants: Restaurant[]; meta: any }> {
    const { page = 1, limit = 10 } = options;
    const offset = (page - 1) * limit;

    const countResult = await this.query(
      'SELECT COUNT(*) FROM restaurants WHERE category_id = $1 AND status = $2 AND deleted_at IS NULL',
      [categoryId, 'active']
    );
    const total = parseInt(countResult.rows[0].count);

    const restaurantsResult = await this.query(
      `SELECT * FROM restaurants WHERE category_id = $1 AND status = $2 AND deleted_at IS NULL 
       ORDER BY is_featured DESC, rating DESC LIMIT $3 OFFSET $4`,
      [categoryId, 'active', limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return { restaurants: restaurantsResult.rows, meta };
  }

  /**
   * Find restaurants by city
   */
  async findByCity(cityId: number, options: { page?: number; limit?: number } = {}): Promise<{ restaurants: Restaurant[]; meta: any }> {
    const { page = 1, limit = 10 } = options;
    const offset = (page - 1) * limit;

    const countResult = await this.query(
      'SELECT COUNT(*) FROM restaurants WHERE city_id = $1 AND status = $2 AND deleted_at IS NULL',
      [cityId, 'active']
    );
    const total = parseInt(countResult.rows[0].count);

    const restaurantsResult = await this.query(
      `SELECT * FROM restaurants WHERE city_id = $1 AND status = $2 AND deleted_at IS NULL 
       ORDER BY is_featured DESC, rating DESC LIMIT $3 OFFSET $4`,
      [cityId, 'active', limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return { restaurants: restaurantsResult.rows, meta };
  }

  /**
   * Search restaurants by name or description
   */
  async search(query: string, options: { page?: number; limit?: number; cityId?: number } = {}): Promise<{ restaurants: Restaurant[]; meta: any }> {
    const { page = 1, limit = 10, cityId } = options;
    const offset = (page - 1) * limit;
    const searchTerm = `%${query}%`;

    let whereClause = '(name ILIKE $1 OR description ILIKE $1) AND status = $2 AND deleted_at IS NULL';
    let params: any[] = [searchTerm, 'active'];
    let paramIndex = 3;

    if (cityId) {
      whereClause += ` AND city_id = $${paramIndex}`;
      params.push(cityId);
      paramIndex++;
    }

    const countResult = await this.query(
      `SELECT COUNT(*) FROM restaurants WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const restaurantsResult = await this.query(
      `SELECT * FROM restaurants WHERE ${whereClause} 
       ORDER BY is_featured DESC, rating DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return { restaurants: restaurantsResult.rows, meta };
  }

  /**
   * Find restaurants by owner
   */
  async findByOwner(ownerId: number, options: { page?: number; limit?: number } = {}): Promise<{ restaurants: Restaurant[]; meta: any }> {
    const { page = 1, limit = 10 } = options;
    const offset = (page - 1) * limit;

    const countResult = await this.query(
      'SELECT COUNT(*) FROM restaurants WHERE owner_id = $1 AND deleted_at IS NULL',
      [ownerId]
    );
    const total = parseInt(countResult.rows[0].count);

    const restaurantsResult = await this.query(
      `SELECT * FROM restaurants WHERE owner_id = $1 AND deleted_at IS NULL 
       ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [ownerId, limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return { restaurants: restaurantsResult.rows, meta };
  }

  /**
   * Get featured restaurants
   */
  async getFeatured(options: { page?: number; limit?: number; cityId?: number } = {}): Promise<{ restaurants: Restaurant[]; meta: any }> {
    const { page = 1, limit = 10, cityId } = options;
    const offset = (page - 1) * limit;

    let whereClause = 'is_featured = true AND status = $1 AND deleted_at IS NULL';
    let params: any[] = ['active'];
    let paramIndex = 2;

    if (cityId) {
      whereClause += ` AND city_id = $${paramIndex}`;
      params.push(cityId);
      paramIndex++;
    }

    const countResult = await this.query(
      `SELECT COUNT(*) FROM restaurants WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const restaurantsResult = await this.query(
      `SELECT * FROM restaurants WHERE ${whereClause} 
       ORDER BY rating DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return { restaurants: restaurantsResult.rows, meta };
  }

  /**
   * Update restaurant status
   */
  async updateStatus(id: number, status: string): Promise<Restaurant> {
    const result = await this.query(
      'UPDATE restaurants SET status = $1, updated_at = NOW() WHERE id = $2 AND deleted_at IS NULL RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      throw new Error('Restaurant not found');
    }

    return result.rows[0];
  }

  /**
   * Toggle accepting orders
   */
  async toggleAcceptingOrders(id: number, isAccepting: boolean): Promise<Restaurant> {
    const result = await this.query(
      'UPDATE restaurants SET is_accepting_orders = $1, updated_at = NOW() WHERE id = $2 AND deleted_at IS NULL RETURNING *',
      [isAccepting, id]
    );

    if (result.rows.length === 0) {
      throw new Error('Restaurant not found');
    }

    return result.rows[0];
  }

  /**
   * Update restaurant rating
   */
  async updateRating(id: number, rating: number, totalReviews: number): Promise<void> {
    await this.query(
      'UPDATE restaurants SET rating = $1, total_reviews = $2, updated_at = NOW() WHERE id = $3',
      [rating, totalReviews, id]
    );
  }

  /**
   * Get restaurant statistics
   */
  async getRestaurantStats(id: number): Promise<{
    totalOrders: number;
    totalRevenue: number;
    averageOrderValue: number;
    totalReviews: number;
    averageRating: number;
  }> {
    const statsResult = await this.query(
      `SELECT 
        COUNT(DISTINCT o.id) as total_orders,
        COALESCE(SUM(o.total_amount), 0) as total_revenue,
        COALESCE(AVG(o.total_amount), 0) as average_order_value,
        COUNT(DISTINCT r.id) as total_reviews,
        COALESCE(AVG(r.rating), 0) as average_rating
       FROM restaurants res
       LEFT JOIN orders o ON res.id = o.restaurant_id AND o.status = 'delivered'
       LEFT JOIN reviews r ON res.id = r.restaurant_id AND r.deleted_at IS NULL
       WHERE res.id = $1`,
      [id]
    );

    return {
      totalOrders: parseInt(statsResult.rows[0].total_orders) || 0,
      totalRevenue: parseFloat(statsResult.rows[0].total_revenue) || 0,
      averageOrderValue: parseFloat(statsResult.rows[0].average_order_value) || 0,
      totalReviews: parseInt(statsResult.rows[0].total_reviews) || 0,
      averageRating: parseFloat(statsResult.rows[0].average_rating) || 0,
    };
  }
}
