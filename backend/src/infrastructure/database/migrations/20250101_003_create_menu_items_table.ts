import { Pool } from 'pg';

export async function up(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create menu_categories table
    await client.query(`
      CREATE TABLE IF NOT EXISTS menu_categories (
        id SERIAL PRIMARY KEY,
        restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        name_ar VARCHAR(100),
        description TEXT,
        description_ar TEXT,
        image TEXT,
        is_active BOOLEAN DEFAULT true,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create menu_items table
    await client.query(`
      CREATE TABLE IF NOT EXISTS menu_items (
        id SERIAL PRIMARY KEY,
        restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
        category_id INTEGER NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        name_ar VARCHAR(255),
        description TEXT,
        description_ar TEXT,
        image TEXT,
        price DECIMAL(10, 2) NOT NULL,
        discount_price DECIMAL(10, 2),
        status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'out_of_stock')),
        preparation_time INTEGER DEFAULT 15,
        calories INTEGER,
        is_vegetarian BOOLEAN DEFAULT false,
        is_spicy BOOLEAN DEFAULT false,
        is_gluten_free BOOLEAN DEFAULT false,
        is_halal BOOLEAN DEFAULT false,
        rating DECIMAL(3, 2) DEFAULT 0.00,
        total_orders INTEGER DEFAULT 0,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        deleted_at TIMESTAMP
      )
    `);

    // Create menu_item_variants table
    await client.query(`
      CREATE TABLE IF NOT EXISTS menu_item_variants (
        id SERIAL PRIMARY KEY,
        menu_item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        name_ar VARCHAR(100),
        price DECIMAL(10, 2) NOT NULL,
        is_default BOOLEAN DEFAULT false,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create menu_item_addons table
    await client.query(`
      CREATE TABLE IF NOT EXISTS menu_item_addons (
        id SERIAL PRIMARY KEY,
        menu_item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        name_ar VARCHAR(100),
        price DECIMAL(10, 2) NOT NULL,
        is_required BOOLEAN DEFAULT false,
        max_selections INTEGER DEFAULT 1,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create menu_item_images table
    await client.query(`
      CREATE TABLE IF NOT EXISTS menu_item_images (
        id SERIAL PRIMARY KEY,
        menu_item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
        image_url TEXT NOT NULL,
        alt_text VARCHAR(255),
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create indexes
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_categories_restaurant_id ON menu_categories(restaurant_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_categories_active ON menu_categories(is_active)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_id ON menu_items(restaurant_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_items_category_id ON menu_items(category_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_items_status ON menu_items(status)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_items_deleted ON menu_items(deleted_at)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_item_variants_menu_item_id ON menu_item_variants(menu_item_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_item_addons_menu_item_id ON menu_item_addons(menu_item_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_menu_item_images_menu_item_id ON menu_item_images(menu_item_id)');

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
    await client.query('DROP TABLE IF EXISTS menu_item_images');
    await client.query('DROP TABLE IF EXISTS menu_item_addons');
    await client.query('DROP TABLE IF EXISTS menu_item_variants');
    await client.query('DROP TABLE IF EXISTS menu_items');
    await client.query('DROP TABLE IF EXISTS menu_categories');

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
