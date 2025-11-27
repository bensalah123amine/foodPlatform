import { Pool } from 'pg';

export async function up(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create restaurant_categories table
    await client.query(`
      CREATE TABLE IF NOT EXISTS restaurant_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        name_ar VARCHAR(100),
        description TEXT,
        description_ar TEXT,
        icon VARCHAR(100),
        color VARCHAR(7),
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create restaurants table
    await client.query(`
      CREATE TABLE IF NOT EXISTS restaurants (
        id SERIAL PRIMARY KEY,
        owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category_id INTEGER REFERENCES restaurant_categories(id),
        name VARCHAR(255) NOT NULL,
        name_ar VARCHAR(255),
        slug VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        description_ar TEXT,
        logo TEXT,
        cover_image TEXT,
        phone VARCHAR(20),
        email VARCHAR(255),
        address TEXT,
        city_id INTEGER NOT NULL,
        latitude DECIMAL(10, 8),
        longitude DECIMAL(11, 8),
        status VARCHAR(20) DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'active', 'suspended', 'rejected')),
        rating DECIMAL(3, 2) DEFAULT 0.00,
        total_reviews INTEGER DEFAULT 0,
        delivery_time_min INTEGER DEFAULT 30,
        delivery_time_max INTEGER DEFAULT 60,
        minimum_order DECIMAL(10, 2) DEFAULT 0.00,
        delivery_fee DECIMAL(10, 2) DEFAULT 0.00,
        commission_rate DECIMAL(5, 2) DEFAULT 10.00,
        is_featured BOOLEAN DEFAULT false,
        is_accepting_orders BOOLEAN DEFAULT true,
        opens_at TIME,
        closes_at TIME,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        deleted_at TIMESTAMP
      )
    `);

    // Create restaurant_documents table
    await client.query(`
      CREATE TABLE IF NOT EXISTS restaurant_documents (
        id SERIAL PRIMARY KEY,
        restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
        document_type VARCHAR(50) NOT NULL CHECK (document_type IN ('license', 'permit', 'insurance', 'tax_certificate', 'other')),
        document_url TEXT NOT NULL,
        document_name VARCHAR(255) NOT NULL,
        is_verified BOOLEAN DEFAULT false,
        verified_at TIMESTAMP,
        verified_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create restaurant_delivery_areas table
    await client.query(`
      CREATE TABLE IF NOT EXISTS restaurant_delivery_areas (
        id SERIAL PRIMARY KEY,
        restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
        city_id INTEGER NOT NULL,
        delivery_fee DECIMAL(10, 2) DEFAULT 0.00,
        minimum_order DECIMAL(10, 2) DEFAULT 0.00,
        delivery_time_min INTEGER DEFAULT 30,
        delivery_time_max INTEGER DEFAULT 60,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create indexes
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurants_owner_id ON restaurants(owner_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurants_category_id ON restaurants(category_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurants_status ON restaurants(status)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurants_city_id ON restaurants(city_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurants_featured ON restaurants(is_featured)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurants_accepting_orders ON restaurants(is_accepting_orders)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurants_deleted ON restaurants(deleted_at)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurant_documents_restaurant_id ON restaurant_documents(restaurant_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_restaurant_delivery_areas_restaurant_id ON restaurant_delivery_areas(restaurant_id)');

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function down(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Drop tables in reverse order
    await client.query('DROP TABLE IF EXISTS restaurant_delivery_areas');
    await client.query('DROP TABLE IF EXISTS restaurant_documents');
    await client.query('DROP TABLE IF EXISTS restaurants');
    await client.query('DROP TABLE IF EXISTS restaurant_categories');

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
