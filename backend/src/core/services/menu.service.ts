import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';

export interface MenuFilters {
  restaurant_id?: number;
  category_id?: number;
  status?: string;
  is_active?: boolean;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  filters?: MenuFilters;
}

export const menuService = {
  async getRestaurantMenu(restaurantId: number) {
    // Get menu categories
    const categoriesQuery = `
      SELECT * FROM food_delivery.menu_categories 
      WHERE restaurant_id = $1 AND is_active = true
      ORDER BY sort_order ASC
    `;
    const categoriesResult = await db.query(categoriesQuery, [restaurantId]);
    
    // Get menu items for each category
    const menu = await Promise.all(
      categoriesResult.rows.map(async (category: any) => {
        const itemsQuery = `
          SELECT * FROM food_delivery.menu_items 
          WHERE restaurant_id = $1 AND category_id = $2 AND deleted_at IS NULL
          ORDER BY created_at ASC
        `;
        const itemsResult = await db.query(itemsQuery, [restaurantId, category.id]);
        
        return {
          ...category,
          items: itemsResult.rows
        };
      })
    );
    
    return menu;
  },

  async getMenuItemById(id: number) {
    const query = `
      SELECT mi.*, mc.name as category_name
      FROM menu_items mi
      LEFT JOIN menu_categories mc ON mi.category_id = mc.id
      WHERE mi.id = $1 AND mi.deleted_at IS NULL
    `;
    
    const result = await db.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return result.rows[0];
  },

  async getRestaurantCategories(restaurantId: number) {
    const query = `
      SELECT * FROM menu_categories 
      WHERE restaurant_id = $1 AND is_active = true
      ORDER BY sort_order ASC
    `;
    
    const result = await db.query(query, [restaurantId]);
    return result.rows;
  },

  async verifyRestaurantOwnership(restaurantId: number, userId: number) {
    const query = `
      SELECT id FROM restaurants 
      WHERE id = $1 AND owner_id = $2 AND deleted_at IS NULL
    `;
    
    const result = await db.query(query, [restaurantId, userId]);
    return result.rows.length > 0;
  },

  async createMenuCategory(data: any) {
    const query = `
      INSERT INTO menu_categories (
        restaurant_id, name, name_ar, sort_order, is_active, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      RETURNING *
    `;
    
    const values = [
      data.restaurant_id, data.name, data.name_ar, 
      data.sort_order || 1, data.is_active !== false
    ];
    
    const result = await db.query(query, values);
    return result.rows[0];
  },

  async updateMenuCategory(id: number, data: any) {
    const fields = [];
    const values = [];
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
    fields.push(`updated_at = $${paramCount}`);
    values.push(new Date());
    
    paramCount++;
    values.push(id);

    const query = `
      UPDATE menu_categories 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;
    
    const result = await db.query(query, values);
    return result.rows[0];
  },

  async deleteMenuCategory(id: number) {
    const query = `DELETE FROM menu_categories WHERE id = $1`;
    await db.query(query, [id]);
  },

  async getMenuCategoryById(id: number) {
    const query = `SELECT * FROM menu_categories WHERE id = $1`;
    const result = await db.query(query, [id]);
    return result.rows[0] || null;
  },

  async createMenuItem(data: any) {
    const query = `
      INSERT INTO menu_items (
        restaurant_id, category_id, name, name_ar, description, description_ar,
        image, price, discount_price, status, preparation_time, calories,
        is_vegetarian, is_spicy, rating, total_orders, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW()
      ) RETURNING *
    `;
    
    const values = [
      data.restaurant_id, data.category_id, data.name, data.name_ar,
      data.description, data.description_ar, data.image, data.price,
      data.discount_price, data.status || 'active', data.preparation_time,
      data.calories, data.is_vegetarian || false, data.is_spicy || false,
      data.rating || 0, data.total_orders || 0
    ];
    
    const result = await db.query(query, values);
    return result.rows[0];
  },

  async updateMenuItem(id: number, data: any) {
    const fields = [];
    const values = [];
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
    fields.push(`updated_at = $${paramCount}`);
    values.push(new Date());
    
    paramCount++;
    values.push(id);

    const query = `
      UPDATE menu_items 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount} AND deleted_at IS NULL
      RETURNING *
    `;
    
    const result = await db.query(query, values);
    return result.rows[0];
  },

  async deleteMenuItem(id: number) {
    const query = `
      UPDATE menu_items 
      SET deleted_at = NOW(), updated_at = NOW()
      WHERE id = $1 AND deleted_at IS NULL
    `;
    
    await db.query(query, [id]);
  },

  async getAllMenuItems(options: PaginationOptions) {
    const { page, limit, filters = {} } = options;
    const offset = (page - 1) * limit;

    let whereConditions = ['mi.deleted_at IS NULL'];
    let queryParams: any[] = [];
    let paramCount = 0;

    // Build where conditions
    if (filters.restaurant_id) {
      paramCount++;
      whereConditions.push(`mi.restaurant_id = $${paramCount}`);
      queryParams.push(filters.restaurant_id);
    }

    if (filters.category_id) {
      paramCount++;
      whereConditions.push(`mi.category_id = $${paramCount}`);
      queryParams.push(filters.category_id);
    }

    if (filters.status) {
      paramCount++;
      whereConditions.push(`mi.status = $${paramCount}`);
      queryParams.push(filters.status);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM menu_items mi
      WHERE ${whereClause}
    `;
    const countResult = await db.query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].total);

    // Get menu items
    const itemsQuery = `
      SELECT mi.*, mc.name as category_name, r.name as restaurant_name
      FROM menu_items mi
      LEFT JOIN menu_categories mc ON mi.category_id = mc.id
      LEFT JOIN restaurants r ON mi.restaurant_id = r.id
      WHERE ${whereClause}
      ORDER BY mi.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    queryParams.push(limit, offset);
    const itemsResult = await db.query(itemsQuery, queryParams);

    const totalPages = Math.ceil(total / limit);

    return {
      items: itemsResult.rows,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };
  },

  async getAllMenuCategories(options: PaginationOptions) {
    const { page, limit, filters = {} } = options;
    const offset = (page - 1) * limit;

    let whereConditions = [];
    let queryParams: any[] = [];
    let paramCount = 0;

    // Build where conditions
    if (filters.restaurant_id) {
      paramCount++;
      whereConditions.push(`restaurant_id = $${paramCount}`);
      queryParams.push(filters.restaurant_id);
    }

    if (filters.is_active !== undefined) {
      paramCount++;
      whereConditions.push(`is_active = $${paramCount}`);
      queryParams.push(filters.is_active);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM menu_categories
      ${whereClause}
    `;
    const countResult = await db.query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].total);

    // Get categories
    const categoriesQuery = `
      SELECT mc.*, r.name as restaurant_name
      FROM menu_categories mc
      LEFT JOIN restaurants r ON mc.restaurant_id = r.id
      ${whereClause}
      ORDER BY mc.sort_order ASC, mc.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    queryParams.push(limit, offset);
    const categoriesResult = await db.query(categoriesQuery, queryParams);

    const totalPages = Math.ceil(total / limit);

    return {
      categories: categoriesResult.rows,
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
};
