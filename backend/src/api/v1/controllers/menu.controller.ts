import { Request, Response } from 'express';
import { logger } from '@/infrastructure/monitoring/logger';
import { menuService } from '@/core/services/menu.service';

export const menuController = {
  async getRestaurantMenu(req: Request, res: Response): Promise<void> {
    try {
      const restaurantId = parseInt(req.params.id);
      
      if (isNaN(restaurantId)) {
        res.status(400).json({
          success: false,
          message: 'Invalid restaurant ID'
        });
        return;
      }

      console.log('🍽️ [MENU] Getting menu for restaurant:', restaurantId);
      const menu = await menuService.getRestaurantMenu(restaurantId);
      
      console.log('✅ [MENU] Successfully retrieved menu:', menu.length, 'categories');
      
      res.json({
        success: true,
        message: 'Menu retrieved successfully',
        data: {
          restaurant_id: restaurantId,
          categories: menu
        }
      });
    } catch (error) {
      console.error('❌ [MENU] Error getting menu:', error);
      logger.error('Error getting menu:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve menu',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getMenuItem(req: Request, res: Response): Promise<void> {
    try {
      const { restaurantId, itemId } = req.params;
      
      // Mock menu item response - replace with actual menu service
      res.json({
        success: true,
        message: 'Menu item retrieved successfully',
        data: {
          id: parseInt(itemId),
          restaurant_id: parseInt(restaurantId),
          name: 'Caesar Salad',
          description: 'Fresh romaine lettuce with caesar dressing',
          price: 12.99,
          image: 'https://example.com/images/caesar-salad.jpg',
          category: 'Appetizers',
          is_available: true,
          ingredients: ['Romaine lettuce', 'Caesar dressing', 'Parmesan cheese', 'Croutons'],
          allergens: ['Dairy', 'Gluten'],
          nutrition_info: {
            calories: 250,
            protein: 8,
            carbs: 15,
            fat: 18
          }
        }
      });
    } catch (error) {
      logger.error('Error getting menu item:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve menu item',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async createMenuItem(req: Request, res: Response): Promise<void> {
    try {
      const restaurantId = parseInt(req.params.id);
      
      // Mock menu item creation response - replace with actual menu service
      res.status(201).json({
        success: true,
        message: 'Menu item created successfully',
        data: {
          id: Date.now(),
          restaurant_id: restaurantId,
          ...req.body,
          created_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error creating menu item:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create menu item',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async updateMenuItem(req: Request, res: Response): Promise<void> {
    try {
      const { restaurantId, itemId } = req.params;
      
      // Mock menu item update response - replace with actual menu service
      res.json({
        success: true,
        message: 'Menu item updated successfully',
        data: {
          id: parseInt(itemId),
          restaurant_id: parseInt(restaurantId),
          ...req.body,
          updated_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error updating menu item:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update menu item',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async deleteMenuItem(req: Request, res: Response): Promise<void> {
    try {
      const { restaurantId, itemId } = req.params;
      
      // Mock menu item deletion response - replace with actual menu service
      res.json({
        success: true,
        message: 'Menu item deleted successfully',
        data: {
          id: parseInt(itemId),
          restaurant_id: parseInt(restaurantId),
          deleted_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error deleting menu item:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete menu item',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async toggleAvailability(req: Request, res: Response): Promise<void> {
    try {
      const { restaurantId, itemId } = req.params;
      
      // Mock availability toggle response - replace with actual menu service
      res.json({
        success: true,
        message: 'Menu item availability toggled successfully',
        data: {
          id: parseInt(itemId),
          restaurant_id: parseInt(restaurantId),
          is_available: true,
          updated_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error toggling menu item availability:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to toggle menu item availability',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Additional missing methods
  async getMenuItemById(req: Request, res: Response): Promise<void> {
    return menuController.getMenuItem(req, res);
  },

  async getRestaurantCategories(req: Request, res: Response): Promise<void> {
    try {
      const restaurantId = parseInt(req.params.id);
      
      // Mock categories response
      res.json({
        success: true,
        message: 'Restaurant categories retrieved successfully',
        data: {
          restaurant_id: restaurantId,
          categories: [
            {
              id: 1,
              name: 'Appetizers',
              sort_order: 1,
              is_active: true
            },
            {
              id: 2,
              name: 'Main Courses',
              sort_order: 2,
              is_active: true
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Error getting restaurant categories:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve restaurant categories',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async createMenuCategory(req: Request, res: Response): Promise<void> {
    try {
      // Mock category creation response
      res.status(201).json({
        success: true,
        message: 'Menu category created successfully',
        data: {
          id: Date.now(),
          ...req.body,
          created_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error creating menu category:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create menu category',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async updateMenuCategory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      // Mock category update response
      res.json({
        success: true,
        message: 'Menu category updated successfully',
        data: {
          id: parseInt(id),
          ...req.body,
          updated_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error updating menu category:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update menu category',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async deleteMenuCategory(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      
      // Mock category deletion response
      res.json({
        success: true,
        message: 'Menu category deleted successfully',
        data: {
          id: parseInt(id),
          deleted_at: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error deleting menu category:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete menu category',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getAllMenuItems(req: Request, res: Response): Promise<void> {
    try {
      // Mock all menu items response
      res.json({
        success: true,
        message: 'All menu items retrieved successfully',
        data: {
          items: [
            {
              id: 1,
              name: 'Caesar Salad',
              restaurant_name: 'Test Restaurant',
              category_name: 'Appetizers',
              price: 12.99,
              is_available: true
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Error getting all menu items:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve all menu items',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getAllMenuCategories(req: Request, res: Response): Promise<void> {
    try {
      // Mock all categories response
      res.json({
        success: true,
        message: 'All menu categories retrieved successfully',
        data: {
          categories: [
            {
              id: 1,
              name: 'Appetizers',
              restaurant_name: 'Test Restaurant',
              item_count: 5,
              is_active: true
            }
          ]
        }
      });
    } catch (error) {
      logger.error('Error getting all menu categories:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve all menu categories',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
};