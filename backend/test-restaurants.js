const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'food_delivery',
  user: 'postgres',
  password: 'password'
});

async function testRestaurants() {
  try {
    console.log('🔍 Testing database connection...');
    
    // Test 1: Check if restaurants exist
    const allRestaurants = await pool.query('SELECT * FROM food_delivery.restaurants LIMIT 5');
    console.log('📊 All restaurants:', allRestaurants.rows.length);
    if (allRestaurants.rows.length > 0) {
      console.log('📊 Sample restaurant:', allRestaurants.rows[0]);
    }
    
    // Test 2: Check with deleted_at filter
    const activeRestaurants = await pool.query('SELECT * FROM food_delivery.restaurants WHERE deleted_at IS NULL LIMIT 5');
    console.log('📊 Active restaurants (deleted_at IS NULL):', activeRestaurants.rows.length);
    
    // Test 3: Check the exact query from the service
    const serviceQuery = `
      SELECT r.*, rc.name as category_name, rc.icon as category_icon
      FROM food_delivery.restaurants r
      LEFT JOIN food_delivery.restaurant_categories rc ON r.category_id = rc.id
      WHERE r.deleted_at IS NULL
      ORDER BY r.is_featured DESC, r.rating DESC, r.created_at DESC
      LIMIT $1 OFFSET $2
    `;
    const serviceResult = await pool.query(serviceQuery, [10, 0]);
    console.log('📊 Service query result:', serviceResult.rows.length);
    if (serviceResult.rows.length > 0) {
      console.log('📊 Service query sample:', serviceResult.rows[0]);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

testRestaurants();





