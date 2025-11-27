const express = require('express');
const { Pool } = require('pg');

const app = express();
const port = 3000;

// Database connection
const db = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'food_platform',
  user: 'postgres',
  password: 'password',
});

// Middleware
app.use(express.json());

// Test restaurants endpoint
app.get('/api/v1/restaurants', async (req, res) => {
  try {
    console.log('🔍 [RESTAURANTS] Getting all restaurants with query:', req.query);
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM food_delivery.restaurants r
      WHERE r.deleted_at IS NULL
    `;
    const countResult = await db.query(countQuery);
    const total = parseInt(countResult.rows[0].total);

    // Get restaurants
    const restaurantsQuery = `
      SELECT r.*, rc.name as category_name, rc.icon as category_icon
      FROM food_delivery.restaurants r
      LEFT JOIN food_delivery.restaurant_categories rc ON r.category_id = rc.id
      WHERE r.deleted_at IS NULL
      ORDER BY r.is_featured DESC, r.rating DESC, r.created_at DESC
      LIMIT $1 OFFSET $2
    `;
    
    const restaurantsResult = await db.query(restaurantsQuery, [limit, offset]);

    const restaurants = restaurantsResult.rows.map((row) => ({
      ...row,
      image: row.cover_image || row.logo,
      isOpen: row.is_accepting_orders,
      deliveryTime: `${row.delivery_time_min}-${row.delivery_time_max} min`,
      category: row.category_name || 'Unknown'
    }));

    const totalPages = Math.ceil(total / limit);

    console.log('✅ [RESTAURANTS] Successfully retrieved', restaurants.length, 'restaurants');

    res.json({
      success: true,
      message: 'Restaurants retrieved successfully',
      data: restaurants,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('❌ [RESTAURANTS] Error getting restaurants:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve restaurants',
      error: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(port, () => {
  console.log(`🚀 Test server running on http://localhost:${port}`);
  console.log(`📋 Restaurants endpoint: http://localhost:${port}/api/v1/restaurants`);
});
