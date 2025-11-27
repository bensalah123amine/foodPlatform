import { Pool } from 'pg';

export async function up(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create payments table
    await client.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('cash', 'card', 'wallet', 'bank_transfer')),
        amount DECIMAL(10, 2) NOT NULL,
        currency VARCHAR(3) DEFAULT 'MAD',
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded', 'partially_refunded')),
        transaction_id VARCHAR(255),
        gateway_response JSONB,
        failure_reason TEXT,
        refunded_amount DECIMAL(10, 2) DEFAULT 0.00,
        refund_transaction_id VARCHAR(255),
        processed_at TIMESTAMP,
        failed_at TIMESTAMP,
        refunded_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create promo_codes table
    await client.query(`
      CREATE TABLE IF NOT EXISTS promo_codes (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        type VARCHAR(20) NOT NULL CHECK (type IN ('percentage', 'fixed_amount')),
        value DECIMAL(10, 2) NOT NULL,
        min_order_amount DECIMAL(10, 2),
        max_discount_amount DECIMAL(10, 2),
        usage_limit INTEGER,
        per_user_limit INTEGER DEFAULT 1,
        used_count INTEGER DEFAULT 0,
        expires_at TIMESTAMP,
        is_active BOOLEAN DEFAULT true,
        restaurant_id INTEGER REFERENCES restaurants(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        deleted_at TIMESTAMP
      )
    `);

    // Create promo_code_usages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS promo_code_usages (
        id SERIAL PRIMARY KEY,
        promo_code_id INTEGER NOT NULL REFERENCES promo_codes(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        discount_amount DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create loyalty_transactions table
    await client.query(`
      CREATE TABLE IF NOT EXISTS loyalty_transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        points_change INTEGER NOT NULL,
        new_balance INTEGER NOT NULL,
        reason VARCHAR(100) NOT NULL,
        reference_id INTEGER,
        reference_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create analytics_events table
    await client.query(`
      CREATE TABLE IF NOT EXISTS analytics_events (
        id SERIAL PRIMARY KEY,
        event_type VARCHAR(50) NOT NULL,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        restaurant_id INTEGER REFERENCES restaurants(id) ON DELETE SET NULL,
        order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
        item_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
        data JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);

    // Create indexes
    await client.query('CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_payments_transaction_id ON payments(transaction_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_promo_codes_code ON promo_codes(code)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_promo_codes_active ON promo_codes(is_active)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_promo_codes_restaurant_id ON promo_codes(restaurant_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_promo_codes_expires_at ON promo_codes(expires_at)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_promo_codes_deleted ON promo_codes(deleted_at)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_promo_code_usages_promo_code_id ON promo_code_usages(promo_code_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_promo_code_usages_user_id ON promo_code_usages(user_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_promo_code_usages_order_id ON promo_code_usages(order_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_user_id ON loyalty_transactions(user_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_created_at ON loyalty_transactions(created_at)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_analytics_events_event_type ON analytics_events(event_type)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events(user_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_analytics_events_restaurant_id ON analytics_events(restaurant_id)');
    await client.query('CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON analytics_events(created_at)');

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
    await client.query('DROP TABLE IF EXISTS analytics_events');
    await client.query('DROP TABLE IF EXISTS loyalty_transactions');
    await client.query('DROP TABLE IF EXISTS promo_code_usages');
    await client.query('DROP TABLE IF EXISTS promo_codes');
    await client.query('DROP TABLE IF EXISTS payments');

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
