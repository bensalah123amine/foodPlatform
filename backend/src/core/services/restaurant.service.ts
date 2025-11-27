import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';
import { Restaurant } from '../../shared/types';

export interface RestaurantFilters {
  category_id?: number;
  city_id?: number;
  min_rating?: number;
  max_delivery_time?: number;
  is_featured?: boolean;
  status?: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  filters?: RestaurantFilters;
}

export interface SearchOptions extends PaginationOptions {
  query: string;
}

export interface NearbyOptions {
  latitude: number;
  longitude: number;
  radius: number;
  limit: number;
}

export const restaurantService = {
  async getAllRestaurants(options: PaginationOptions): Promise<{ restaurants: any[]; meta: any }> {
    try {
      console.log('🏪 [RESTAURANT_SERVICE] Getting all restaurants with options:', options);
      
      const { page, limit, filters = {} } = options;
      const offset = (page - 1) * limit;

      let whereConditions = ['r.deleted_at IS NULL'];
      let queryParams: any[] = [];
      let paramCount = 0;

      // Build where conditions
      if (filters.category_id) {
        paramCount++;
        whereConditions.push(`r.category_id = $${paramCount}`);
        queryParams.push(filters.category_id);
      }

      if (filters.city_id) {
        paramCount++;
        whereConditions.push(`r.city_id = $${paramCount}`);
        queryParams.push(filters.city_id);
      }

      if (filters.min_rating) {
        paramCount++;
        whereConditions.push(`r.rating >= $${paramCount}`);
        queryParams.push(filters.min_rating);
      }

      if (filters.max_delivery_time) {
        paramCount++;
        whereConditions.push(`r.delivery_time_max <= $${paramCount}`);
        queryParams.push(filters.max_delivery_time);
      }

      if (filters.is_featured !== undefined) {
        paramCount++;
        whereConditions.push(`r.is_featured = $${paramCount}`);
        queryParams.push(filters.is_featured);
      }

      if (filters.status) {
        paramCount++;
        whereConditions.push(`r.status = $${paramCount}`);
        queryParams.push(filters.status);
      }

      const whereClause = whereConditions.join(' AND ');

      // Debug: Check what restaurants exist in the database
      const debugQuery = `SELECT * FROM food_delivery.restaurants LIMIT 5`;
      console.log('🔍 [RESTAURANT_SERVICE] Debug - checking all restaurants:', debugQuery);
      const debugResult = await db.query(debugQuery);
      console.log('🔍 [RESTAURANT_SERVICE] Debug - found restaurants:', debugResult.rows.length);
      if (debugResult.rows.length > 0) {
        console.log('🔍 [RESTAURANT_SERVICE] Debug - sample restaurant:', debugResult.rows[0]);
      }

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM food_delivery.restaurants r
        WHERE ${whereClause}
      `;
      console.log('📊 [RESTAURANT_SERVICE] Executing count query:', countQuery);
      console.log('📊 [RESTAURANT_SERVICE] Count query params:', queryParams);
      const countResult = await db.query(countQuery, queryParams);
      const total = parseInt(countResult.rows[0].total);

      // Get restaurants
      const restaurantsQuery = `
        SELECT r.*, rc.name as category_name, rc.icon as category_icon
        FROM food_delivery.restaurants r
        LEFT JOIN food_delivery.restaurant_categories rc ON r.category_id = rc.id
        WHERE ${whereClause}
        ORDER BY r.is_featured DESC, r.rating DESC, r.created_at DESC
        LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
      `;
      
      queryParams.push(limit, offset);
      console.log('📊 [RESTAURANT_SERVICE] Executing restaurants query:', restaurantsQuery);
      console.log('📊 [RESTAURANT_SERVICE] Executing restaurants query with params:', queryParams);
      const restaurantsResult = await db.query(restaurantsQuery, queryParams);
      console.log('📊 [RESTAURANT_SERVICE] Raw query result:', restaurantsResult.rows);

      const restaurants = restaurantsResult.rows.map((row: any) => ({
        ...row,
        image: row.cover_image || row.logo,
        isOpen: row.is_accepting_orders,
        deliveryTime: `${row.delivery_time_min}-${row.delivery_time_max} min`,
        category: row.category_name || 'Unknown'
      }));

      const totalPages = Math.ceil(total / limit);

      console.log('✅ [RESTAURANT_SERVICE] Successfully retrieved', restaurants.length, 'restaurants');
      return {
        restaurants,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      console.error('❌ [RESTAURANT_SERVICE] Error getting all restaurants:', error);
      logger.error('Error getting all restaurants:', error);
      throw error;
    }
  },

  async searchRestaurants(options: SearchOptions): Promise<{ restaurants: any[]; meta: any }> {
    try {
      console.log('🔍 [RESTAURANT_SERVICE] Searching restaurants with query:', options.query);
      
      const { query, page, limit, filters = {} } = options;
      const offset = (page - 1) * limit;

      let whereConditions = ['r.deleted_at IS NULL'];
      let queryParams: any[] = [];
      let paramCount = 0;

      // Add search condition
      paramCount++;
      whereConditions.push(`(r.name ILIKE $${paramCount} OR r.description ILIKE $${paramCount})`);
      queryParams.push(`%${query}%`);

      // Build additional where conditions
      if (filters.category_id) {
        paramCount++;
        whereConditions.push(`r.category_id = $${paramCount}`);
        queryParams.push(filters.category_id);
      }

      if (filters.city_id) {
        paramCount++;
        whereConditions.push(`r.city_id = $${paramCount}`);
        queryParams.push(filters.city_id);
      }

      if (filters.min_rating) {
        paramCount++;
        whereConditions.push(`r.rating >= $${paramCount}`);
        queryParams.push(filters.min_rating);
      }

      if (filters.max_delivery_time) {
        paramCount++;
        whereConditions.push(`r.delivery_time_max <= $${paramCount}`);
        queryParams.push(filters.max_delivery_time);
      }

      if (filters.is_featured !== undefined) {
        paramCount++;
        whereConditions.push(`r.is_featured = $${paramCount}`);
        queryParams.push(filters.is_featured);
      }

      if (filters.status) {
        paramCount++;
        whereConditions.push(`r.status = $${paramCount}`);
        queryParams.push(filters.status);
      }

      const whereClause = whereConditions.join(' AND ');

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM food_delivery.restaurants r
        WHERE ${whereClause}
      `;
      console.log('📊 [RESTAURANT_SERVICE] Executing search count query:', countQuery);
      const countResult = await db.query(countQuery, queryParams);
      const total = parseInt(countResult.rows[0].total);

      // Get restaurants
      const restaurantsQuery = `
        SELECT r.*, rc.name as category_name, rc.icon as category_icon
        FROM food_delivery.restaurants r
        LEFT JOIN food_delivery.restaurant_categories rc ON r.category_id = rc.id
        WHERE ${whereClause}
        ORDER BY r.is_featured DESC, r.rating DESC, r.created_at DESC
        LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
      `;
      
      queryParams.push(limit, offset);
      console.log('📊 [RESTAURANT_SERVICE] Executing search restaurants query with params:', queryParams);
      const restaurantsResult = await db.query(restaurantsQuery, queryParams);

      const restaurants = restaurantsResult.rows.map((row: any) => ({
        ...row,
        image: row.cover_image || row.logo,
        isOpen: row.is_accepting_orders,
        deliveryTime: `${row.delivery_time_min}-${row.delivery_time_max} min`,
        category: row.category_name || 'Unknown'
      }));

      const totalPages = Math.ceil(total / limit);

      console.log('✅ [RESTAURANT_SERVICE] Search completed, found', restaurants.length, 'restaurants');
      return {
        restaurants,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      console.error('❌ [RESTAURANT_SERVICE] Error searching restaurants:', error);
      logger.error('Error searching restaurants:', error);
      throw error;
    }
  },

  async getRestaurantById(id: number): Promise<any> {
    try {
      const query = `
        SELECT r.*, rc.name as category_name, rc.icon as category_icon
        FROM food_delivery.restaurants r
        LEFT JOIN food_delivery.restaurant_categories rc ON r.category_id = rc.id
        WHERE r.id = $1 AND r.deleted_at IS NULL
      `;
      
      const result = await db.query(query, [id]);
      
      if (result.rows.length === 0) {
        return null;
      }

      const restaurant = result.rows[0];
      return {
        ...restaurant,
        image: restaurant.cover_image || restaurant.logo,
        isOpen: restaurant.is_accepting_orders,
        deliveryTime: `${restaurant.delivery_time_min}-${restaurant.delivery_time_max} min`,
        category: restaurant.category_name || 'Unknown'
      };
    } catch (error) {
      logger.error('Error getting restaurant by ID:', error);
      throw error;
    }
  },

  async createRestaurant(data: any): Promise<any> {
    try {
      const query = `
        INSERT INTO food_delivery.restaurants (
          owner_id, category_id, name, slug, description, logo, cover_image,
          phone, email, address, city_id, latitude, longitude, status,
          delivery_time_min, delivery_time_max, minimum_order, delivery_fee,
          commission_rate, is_featured, is_accepting_orders, opens_at, closes_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
          $15, $16, $17, $18, $19, $20, $21, $22, $23
        ) RETURNING *
      `;
      
      const values = [
        data.owner_id, data.category_id, data.name, data.slug, data.description,
        data.logo, data.cover_image, data.phone, data.email, data.address,
        data.city_id, data.latitude, data.longitude, data.status || 'pending_approval',
        data.delivery_time_min || 30, data.delivery_time_max || 45,
        data.minimum_order || 0, data.delivery_fee || 0, data.commission_rate || 15,
        data.is_featured || false, data.is_accepting_orders || true,
        data.opens_at, data.closes_at
      ];
      
      const result = await db.query(query, values);
      return result.rows[0];
    } catch (error) {
      logger.error('Error creating restaurant:', error);
      throw error;
    }
  },

  async updateRestaurant(id: number, data: any): Promise<any> {
    try {
      const fields: string[] = [];
      const values: any[] = [];
      let paramCount = 0;

      Object.keys(data).forEach(key => {
        if (data[key] !== undefined) {
          paramCount++;
          fields.push(`${key} = $${paramCount}`);
          values.push(data[key]);
        }
      });

      if (fields.length === 0) {
        throw new Error('No fields to update');
      }

      paramCount++;
      values.push(id);

      const query = `
        UPDATE food_delivery.restaurants 
        SET ${fields.join(', ')}, updated_at = NOW()
        WHERE id = $${paramCount} AND deleted_at IS NULL
        RETURNING *
      `;
      
      const result = await db.query(query, values);
      
      if (result.rows.length === 0) {
        throw new Error('Restaurant not found');
      }

      return result.rows[0];
    } catch (error) {
      logger.error('Error updating restaurant:', error);
      throw error;
    }
  },

  async deleteRestaurant(id: number): Promise<void> {
    try {
      const query = `
        UPDATE food_delivery.restaurants 
        SET deleted_at = NOW(), updated_at = NOW()
        WHERE id = $1 AND deleted_at IS NULL
      `;
      
      const result = await db.query(query, [id]);
      
      if (result.rowCount === 0) {
        throw new Error('Restaurant not found');
      }
    } catch (error) {
      logger.error('Error deleting restaurant:', error);
      throw error;
    }
  },

  async toggleRestaurantStatus(id: number): Promise<any> {
    try {
      const query = `
        UPDATE food_delivery.restaurants 
        SET is_accepting_orders = NOT is_accepting_orders, updated_at = NOW()
        WHERE id = $1 AND deleted_at IS NULL
        RETURNING *
      `;
      
      const result = await db.query(query, [id]);
      
      if (result.rows.length === 0) {
        throw new Error('Restaurant not found');
      }

      return result.rows[0];
    } catch (error) {
      logger.error('Error toggling restaurant status:', error);
      throw error;
    }
  }
};
