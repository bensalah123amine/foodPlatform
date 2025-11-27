import { Request, Response } from 'express';
import { restaurantService } from '@/core/services/restaurant.service';
import { logger } from '@/infrastructure/monitoring/logger';
import { db } from '@/infrastructure/database/connection';

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('🔥 Unhandled Rejection at:', promise);
  console.error('🔥 Reason:', reason);
});

export const restaurantsController = {
  // Alias for getAll
  async getAllRestaurants(req: Request, res: Response): Promise<void> {
    return restaurantsController.getAll(req, res);
  },

  async getAll(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 [RESTAURANTS] Getting all restaurants with query:', req.query);
      
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const filters = {
        category_id: req.query.category_id ? parseInt(req.query.category_id as string) : undefined,
        city_id: req.query.city_id ? parseInt(req.query.city_id as string) : undefined,
        min_rating: req.query.min_rating ? parseFloat(req.query.min_rating as string) : undefined,
        max_delivery_time: req.query.max_delivery_time ? parseInt(req.query.max_delivery_time as string) : undefined,
        is_featured: req.query.is_featured ? req.query.is_featured === 'true' : undefined,
        status: req.query.status as string
      };

      console.log('📊 [RESTAURANTS] Filters applied:', filters);
      const result = await restaurantService.getAllRestaurants({ page, limit, filters });
      console.log('✅ [RESTAURANTS] Successfully retrieved restaurants:', result.restaurants.length);

      res.json({
        success: true,
        message: 'Restaurants retrieved successfully',
        data: result.restaurants,
        meta: result.meta
      });
    } catch (error) {
      console.error('❌ [RESTAURANTS] Error getting restaurants:', error);
      logger.error('Error getting restaurants:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve restaurants',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Alias for getById
  async getRestaurantById(req: Request, res: Response): Promise<void> {
    return restaurantsController.getById(req, res);
  },

  async getById(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 [RESTAURANTS] Getting restaurant by ID:', req.params.id);
      
      const id = parseInt(req.params.id);
      
      // Validate ID
      if (isNaN(id)) {
        console.log('❌ [RESTAURANTS] Invalid restaurant ID:', req.params.id);
        res.status(400).json({
          success: false,
          message: 'Invalid restaurant ID'
        });
        return;
      }
      
      const restaurant = await restaurantService.getRestaurantById(id);

      if (!restaurant) {
        console.log('❌ [RESTAURANTS] Restaurant not found with ID:', id);
        res.status(404).json({
          success: false,
          message: 'Restaurant not found'
        });
        return;
      }

      console.log('✅ [RESTAURANTS] Successfully retrieved restaurant:', restaurant.name);
      res.json({
        success: true,
        message: 'Restaurant retrieved successfully',
        data: restaurant
      });
    } catch (error) {
      console.error('❌ [RESTAURANTS] Error getting restaurant by ID:', req.params.id, error);
      logger.error('Error getting restaurant:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve restaurant',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getBySlug(req: Request, res: Response): Promise<void> {
    try {
      const { slug } = req.params;
      
      // Mock restaurant by slug response - replace with actual restaurant service
      res.json({
        success: true,
        message: 'Restaurant retrieved successfully',
        data: {
          id: 1,
          slug,
          name: 'Test Restaurant',
          description: 'A great restaurant',
          rating: 4.5,
          delivery_time: '30-45 min',
          is_open: true
        }
      });
    } catch (error) {
      logger.error('Error getting restaurant by slug:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve restaurant',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Alias for search
  async searchRestaurants(req: Request, res: Response): Promise<void> {
    return restaurantsController.search(req, res);
  },

  async search(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 [RESTAURANTS] Searching restaurants with query:', req.query);
      
      const query = req.query.q as string;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const filters = {
        category_id: req.query.category_id ? parseInt(req.query.category_id as string) : undefined,
        city_id: req.query.city_id ? parseInt(req.query.city_id as string) : undefined,
        min_rating: req.query.min_rating ? parseFloat(req.query.min_rating as string) : undefined,
        max_delivery_time: req.query.max_delivery_time ? parseInt(req.query.max_delivery_time as string) : undefined,
        is_featured: req.query.is_featured ? req.query.is_featured === 'true' : undefined,
        status: req.query.status as string
      };

      if (!query) {
        console.log('❌ [RESTAURANTS] Search query is missing');
        res.status(400).json({
          success: false,
          message: 'Search query is required'
        });
        return;
      }

      console.log('📊 [RESTAURANTS] Search filters:', filters);
      const result = await restaurantService.searchRestaurants({ query, page, limit, filters });
      console.log('✅ [RESTAURANTS] Search completed, found:', result.restaurants.length, 'restaurants');

      res.json({
        success: true,
        message: 'Search completed successfully',
        data: result.restaurants,
        meta: result.meta
      });
    } catch (error) {
      console.error('❌ [RESTAURANTS] Error searching restaurants:', error);
      logger.error('Error searching restaurants:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to search restaurants',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Alias for create
  async createRestaurant(req: Request, res: Response): Promise<void> {
    return restaurantsController.create(req, res);
  },

  async create(req: Request, res: Response): Promise<void> {
    try {
      const restaurant = await restaurantService.createRestaurant(req.body);

      res.status(201).json({
        success: true,
        message: 'Restaurant created successfully',
        data: restaurant
      });
    } catch (error) {
      logger.error('Error creating restaurant:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create restaurant',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Alias for update
  async updateRestaurant(req: Request, res: Response): Promise<void> {
    return restaurantsController.update(req, res);
  },

  async update(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const restaurant = await restaurantService.updateRestaurant(id, req.body);

      res.json({
        success: true,
        message: 'Restaurant updated successfully',
        data: restaurant
      });
    } catch (error) {
      logger.error('Error updating restaurant:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update restaurant',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Alias for delete
  async deleteRestaurant(req: Request, res: Response): Promise<void> {
    return restaurantsController.delete(req, res);
  },

  async delete(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      await restaurantService.deleteRestaurant(id);

      res.json({
        success: true,
        message: 'Restaurant deleted successfully'
      });
    } catch (error) {
      logger.error('Error deleting restaurant:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete restaurant',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Alias for toggleStatus
  async toggleRestaurantStatus(req: Request, res: Response): Promise<void> {
    return restaurantsController.toggleStatus(req, res);
  },

  async toggleStatus(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      const restaurant = await restaurantService.toggleRestaurantStatus(id);

      res.json({
        success: true,
        message: 'Restaurant status toggled successfully',
        data: restaurant
      });
    } catch (error) {
      logger.error('Error toggling restaurant status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to toggle restaurant status',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getStats(req: Request, res: Response): Promise<void> {
    try {
      const id = parseInt(req.params.id);
      
      // Mock restaurant stats response - replace with actual analytics service
      res.json({
        success: true,
        message: 'Restaurant stats retrieved successfully',
        data: {
          restaurant_id: id,
          total_orders: 150,
          total_revenue: 5000.00,
          average_rating: 4.5,
          total_reviews: 25,
          orders_today: 8,
          revenue_today: 250.00
        }
      });
    } catch (error) {
      logger.error('Error getting restaurant stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve restaurant stats',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Additional missing methods
  async getFeaturedRestaurants(req: Request, res: Response): Promise<void> {
    try {
      // Mock featured restaurants response
      res.json({
        success: true,
        message: 'Featured restaurants retrieved successfully',
        data: {
          restaurants: [
            {
              id: 1,
              name: 'Featured Restaurant 1',
              rating: 4.8,
              delivery_time: '25-35 min',
              is_featured: true
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Error getting featured restaurants:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve featured restaurants',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getNearbyRestaurants(req: Request, res: Response): Promise<void> {
    try {
      const { latitude, longitude, radius = 5 } = req.query;
      
      // Mock nearby restaurants response
      res.json({
        success: true,
        message: 'Nearby restaurants retrieved successfully',
        data: {
          restaurants: [
            {
              id: 1,
              name: 'Nearby Restaurant 1',
              distance: 0.5,
              rating: 4.5,
              delivery_time: '20-30 min'
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Error getting nearby restaurants:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve nearby restaurants',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getRestaurantMenu(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      // Mock restaurant menu response
      res.json({
        success: true,
        message: 'Restaurant menu retrieved successfully',
        data: {
          restaurant_id: parseInt(id),
          menu: {
            categories: [
              {
                id: 1,
                name: 'Appetizers',
                items: [
                  {
                    id: 1,
                    name: 'Caesar Salad',
                    price: 12.99,
                    description: 'Fresh romaine lettuce with caesar dressing'
                  }
                ]
              }
            ]
          }
        }
      });
    } catch (error) {
      logger.error('Error getting restaurant menu:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve restaurant menu',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getRestaurantReviews(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      // Mock restaurant reviews response
      res.json({
        success: true,
        message: 'Restaurant reviews retrieved successfully',
        data: {
          restaurant_id: parseInt(id),
          reviews: [
            {
              id: 1,
              user_name: 'John Doe',
              rating: 5,
              comment: 'Great food and fast delivery!',
              created_at: new Date().toISOString()
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Error getting restaurant reviews:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve restaurant reviews',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getPendingRestaurants(req: Request, res: Response): Promise<void> {
    try {
      // Mock pending restaurants response
      res.json({
        success: true,
        message: 'Pending restaurants retrieved successfully',
        data: {
          restaurants: [
            {
              id: 1,
              name: 'Pending Restaurant',
              status: 'pending',
              submitted_at: new Date().toISOString()
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Error getting pending restaurants:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve pending restaurants',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async approveRestaurant(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      // Mock restaurant approval response
      res.json({
        success: true,
        message: 'Restaurant approved successfully',
        data: {
          restaurant_id: parseInt(id),
          status: 'approved',
          approved_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error approving restaurant:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to approve restaurant',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async rejectRestaurant(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      
      // Mock restaurant rejection response
      res.json({
        success: true,
        message: 'Restaurant rejected successfully',
        data: {
          restaurant_id: parseInt(id),
          status: 'rejected',
          reason,
          rejected_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error rejecting restaurant:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to reject restaurant',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getCategories(req: Request, res: Response): Promise<void> {
    try {
      console.log('🔍 [RESTAURANTS] Getting categories');
      
      // Query the database for restaurant categories
      const query = `SELECT id, name, name_ar, slug, icon, is_active, sort_order 
                     FROM food_delivery.restaurant_categories 
                     WHERE is_active = true 
                     ORDER BY sort_order ASC`;
      
      const result = await db.query(query);
      
      console.log('✅ [RESTAURANTS] Successfully retrieved categories:', result.rows.length);
      
      res.json({
        success: true,
        message: 'Categories retrieved successfully',
        data: result.rows
      });
    } catch (error) {
      console.error('❌ [RESTAURANTS] Error getting categories:', error);
      logger.error('Error getting categories:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve categories',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
};