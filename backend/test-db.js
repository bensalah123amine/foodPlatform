const { Pool } = require('pg');

const dbConfig = {
  host: 'localhost',
  port: 5432,
  database: 'food_platform',
  user: 'postgres',
  password: 'password',
};

const db = new Pool(dbConfig);

async function testConnection() {
  try {
    console.log('Testing database connection...');
    const result = await db.query('SELECT COUNT(*) as count FROM food_delivery.restaurants');
    console.log('✅ Database connected successfully');
    console.log('Restaurants count:', result.rows[0].count);
    
    // Test the restaurants query
    const restaurantsResult = await db.query(`
      SELECT r.*, rc.name as category_name, rc.icon as category_icon
      FROM food_delivery.restaurants r
      LEFT JOIN food_delivery.restaurant_categories rc ON r.category_id = rc.id
      WHERE r.deleted_at IS NULL
      ORDER BY r.is_featured DESC, r.rating DESC, r.created_at DESC
      LIMIT 10 OFFSET 0
    `);
    
    console.log('✅ Restaurants query successful');
    console.log('Found restaurants:', restaurantsResult.rows.length);
    
  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await db.end();
  }
}

testConnection();
