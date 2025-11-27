import { Pool } from 'pg';
import { testDb } from '../../setup';

describe('Database Connection Tests', () => {
  let client: Pool;

  beforeAll(async () => {
    client = testDb;
  });

  afterAll(async () => {
    // Connection cleanup is handled in setup.ts
  });

  describe('Database Connection', () => {
    it('should connect to test database successfully', async () => {
      const result = await client.query('SELECT NOW() as current_time');
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].current_time).toBeInstanceOf(Date);
    });

    it('should execute simple query', async () => {
      const result = await client.query('SELECT 1 as test_value');
      expect(result.rows[0].test_value).toBe(1);
    });

    it('should handle parameterized queries', async () => {
      const result = await client.query('SELECT $1 as param_value', ['test_param']);
      expect(result.rows[0].param_value).toBe('test_param');
    });

    it('should handle multiple parameters', async () => {
      const result = await client.query(
        'SELECT $1 as first, $2 as second, $3 as third',
        ['first', 2, true]
      );
      expect(result.rows[0].first).toBe('first');
      expect(result.rows[0].second).toBe(2);
      expect(result.rows[0].third).toBe(true);
    });
  });

  describe('Database Transactions', () => {
    it('should handle successful transaction', async () => {
      const client = await testDb.getClient();
      await client.query('BEGIN');

      try {
        await client.query('CREATE TEMP TABLE test_transaction (id SERIAL PRIMARY KEY, name TEXT)');
        await client.query('INSERT INTO test_transaction (name) VALUES ($1)', ['test']);
        const result = await client.query('SELECT * FROM test_transaction');
        
        expect(result.rows).toHaveLength(1);
        expect(result.rows[0].name).toBe('test');
        
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    });

    it('should handle failed transaction with rollback', async () => {
      const client = await testDb.getClient();
      await client.query('BEGIN');

      try {
        await client.query('CREATE TEMP TABLE test_rollback (id SERIAL PRIMARY KEY, name TEXT)');
        await client.query('INSERT INTO test_rollback (name) VALUES ($1)', ['test']);
        
        // Force an error
        await client.query('INSERT INTO test_rollback (name) VALUES ($1)', [null]); // This should fail if name is NOT NULL
        
        await client.query('COMMIT');
        fail('Transaction should have failed');
      } catch (error) {
        await client.query('ROLLBACK');
        // Verify rollback worked
        const result = await client.query('SELECT * FROM test_rollback');
        expect(result.rows).toHaveLength(0);
      } finally {
        client.release();
      }
    });
  });

  describe('Database Schema', () => {
    it('should have users table', async () => {
      const result = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'users'
        )
      `);
      expect(result.rows[0].exists).toBe(true);
    });

    it('should have restaurants table', async () => {
      const result = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'restaurants'
        )
      `);
      expect(result.rows[0].exists).toBe(true);
    });

    it('should have orders table', async () => {
      const result = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'orders'
        )
      `);
      expect(result.rows[0].exists).toBe(true);
    });

    it('should have proper foreign key constraints', async () => {
      const result = await client.query(`
        SELECT 
          tc.constraint_name,
          tc.table_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        ORDER BY tc.table_name, tc.constraint_name
      `);

      expect(result.rows.length).toBeGreaterThan(0);
      
      // Check for specific foreign keys
      const foreignKeys = result.rows.map(row => ({
        table: row.table_name,
        column: row.column_name,
        references: `${row.foreign_table_name}.${row.foreign_column_name}`
      }));

      expect(foreignKeys).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            table: 'orders',
            column: 'user_id',
            references: 'users.id'
          }),
          expect.objectContaining({
            table: 'orders',
            column: 'restaurant_id',
            references: 'restaurants.id'
          })
        ])
      );
    });
  });

  describe('Database Indexes', () => {
    it('should have proper indexes on users table', async () => {
      const result = await client.query(`
        SELECT indexname, indexdef
        FROM pg_indexes
        WHERE tablename = 'users'
        AND schemaname = 'public'
      `);

      const indexNames = result.rows.map(row => row.indexname);
      
      expect(indexNames).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/users_email/),
          expect.stringMatching(/users_phone/)
        ])
      );
    });

    it('should have proper indexes on orders table', async () => {
      const result = await client.query(`
        SELECT indexname, indexdef
        FROM pg_indexes
        WHERE tablename = 'orders'
        AND schemaname = 'public'
      `);

      const indexNames = result.rows.map(row => row.indexname);
      
      expect(indexNames).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/orders_user_id/),
          expect.stringMatching(/orders_restaurant_id/),
          expect.stringMatching(/orders_status/)
        ])
      );
    });
  });

  describe('Database Performance', () => {
    it('should execute queries within reasonable time', async () => {
      const startTime = Date.now();
      
      await client.query('SELECT COUNT(*) FROM users');
      
      const endTime = Date.now();
      const executionTime = endTime - startTime;
      
      expect(executionTime).toBeLessThan(1000); // Should complete within 1 second
    });

    it('should handle concurrent queries', async () => {
      const queries = Array(10).fill(null).map((_, index) => 
        client.query('SELECT $1 as query_id, NOW() as timestamp', [index])
      );

      const results = await Promise.all(queries);
      
      expect(results).toHaveLength(10);
      results.forEach((result, index) => {
        expect(result.rows[0].query_id).toBe(index);
        expect(result.rows[0].timestamp).toBeInstanceOf(Date);
      });
    });
  });

  describe('Database Data Integrity', () => {
    beforeEach(async () => {
      // Clean up test data
      await client.query('DELETE FROM order_items');
      await client.query('DELETE FROM orders');
      await client.query('DELETE FROM users');
    });

    it('should enforce unique constraints', async () => {
      // Insert first user
      await client.query(`
        INSERT INTO users (email, phone, password_hash, full_name, country_code, city_id, date_of_birth)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, ['test@example.com', '+1234567890', 'hashed_password', 'Test User', 'US', 1, '1990-01-01']);

      // Try to insert user with same email
      await expect(
        client.query(`
          INSERT INTO users (email, phone, password_hash, full_name, country_code, city_id, date_of_birth)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, ['test@example.com', '+1234567891', 'hashed_password', 'Another User', 'US', 1, '1990-01-01'])
      ).rejects.toThrow();
    });

    it('should enforce foreign key constraints', async () => {
      // Try to create order with non-existing user
      await expect(
        client.query(`
          INSERT INTO orders (user_id, restaurant_id, order_number, status, total_amount, subtotal, tax_amount, delivery_fee, payment_status, payment_method, delivery_address_id)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        `, [999, 1, 'ORD-001', 'pending', 25.99, 22.00, 1.99, 2.00, 'pending', 'credit_card', 1])
      ).rejects.toThrow();
    });

    it('should enforce check constraints', async () => {
      // Try to insert user with invalid role
      await expect(
        client.query(`
          INSERT INTO users (email, phone, password_hash, full_name, role, country_code, city_id, date_of_birth)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, ['test@example.com', '+1234567890', 'hashed_password', 'Test User', 'invalid_role', 'US', 1, '1990-01-01'])
      ).rejects.toThrow();
    });
  });

  describe('Database Backup and Restore', () => {
    it('should be able to export table structure', async () => {
      const result = await client.query(`
        SELECT 
          table_name,
          column_name,
          data_type,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE table_schema = 'public'
        ORDER BY table_name, ordinal_position
      `);

      expect(result.rows.length).toBeGreaterThan(0);
      
      // Check that we have expected tables
      const tableNames = [...new Set(result.rows.map(row => row.table_name))];
      expect(tableNames).toEqual(
        expect.arrayContaining(['users', 'restaurants', 'orders', 'categories'])
      );
    });

    it('should be able to count records in all tables', async () => {
      const tables = ['users', 'restaurants', 'orders', 'categories', 'menu_items'];
      
      for (const table of tables) {
        const result = await client.query(`SELECT COUNT(*) FROM ${table}`);
        expect(result.rows[0].count).toBeDefined();
        expect(parseInt(result.rows[0].count)).toBeGreaterThanOrEqual(0);
      }
    });
  });
});





