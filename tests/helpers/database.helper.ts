import { Pool } from 'pg';
import { testDb } from '../setup';

export class DatabaseHelper {
  /**
   * Execute a raw SQL query
   */
  static async query(sql: string, params: any[] = []): Promise<any> {
    return await testDb.query(sql, params);
  }

  /**
   * Insert test data into a table
   */
  static async insert(table: string, data: Record<string, any>): Promise<any> {
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ');
    
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) RETURNING *`;
    const result = await testDb.query(sql, values);
    return result.rows[0];
  }

  /**
   * Find a record by ID
   */
  static async findById(table: string, id: number): Promise<any> {
    const result = await testDb.query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
    return result.rows[0] || null;
  }

  /**
   * Find records by condition
   */
  static async findBy(table: string, condition: Record<string, any>): Promise<any[]> {
    const conditions = Object.keys(condition).map((key, index) => `${key} = $${index + 1}`);
    const values = Object.values(condition);
    
    const sql = `SELECT * FROM ${table} WHERE ${conditions.join(' AND ')}`;
    const result = await testDb.query(sql, values);
    return result.rows;
  }

  /**
   * Update a record
   */
  static async update(table: string, id: number, data: Record<string, any>): Promise<any> {
    const columns = Object.keys(data);
    const values = Object.values(data);
    const setClause = columns.map((col, index) => `${col} = $${index + 1}`).join(', ');
    
    const sql = `UPDATE ${table} SET ${setClause} WHERE id = $${values.length + 1} RETURNING *`;
    const result = await testDb.query(sql, [...values, id]);
    return result.rows[0];
  }

  /**
   * Delete a record
   */
  static async delete(table: string, id: number): Promise<boolean> {
    const result = await testDb.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    return result.rowCount > 0;
  }

  /**
   * Count records in a table
   */
  static async count(table: string, condition?: Record<string, any>): Promise<number> {
    let sql = `SELECT COUNT(*) FROM ${table}`;
    let values: any[] = [];

    if (condition) {
      const conditions = Object.keys(condition).map((key, index) => `${key} = $${index + 1}`);
      values = Object.values(condition);
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    const result = await testDb.query(sql, values);
    return parseInt(result.rows[0].count);
  }

  /**
   * Truncate a table
   */
  static async truncate(table: string): Promise<void> {
    await testDb.query(`TRUNCATE TABLE ${table} RESTART IDENTITY CASCADE`);
  }

  /**
   * Truncate multiple tables
   */
  static async truncateTables(tables: string[]): Promise<void> {
    const sql = `TRUNCATE TABLE ${tables.join(', ')} RESTART IDENTITY CASCADE`;
    await testDb.query(sql);
  }

  /**
   * Check if a table exists
   */
  static async tableExists(table: string): Promise<boolean> {
    const result = await testDb.query(
      `SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = $1
      )`,
      [table]
    );
    return result.rows[0].exists;
  }

  /**
   * Get table schema
   */
  static async getTableSchema(table: string): Promise<any[]> {
    const result = await testDb.query(
      `SELECT column_name, data_type, is_nullable, column_default
       FROM information_schema.columns
       WHERE table_name = $1 AND table_schema = 'public'
       ORDER BY ordinal_position`,
      [table]
    );
    return result.rows;
  }

  /**
   * Begin a transaction
   */
  static async beginTransaction(): Promise<Pool> {
    const client = await testDb.connect();
    await client.query('BEGIN');
    return client;
  }

  /**
   * Commit a transaction
   */
  static async commitTransaction(client: Pool): Promise<void> {
    await client.query('COMMIT');
    client.release();
  }

  /**
   * Rollback a transaction
   */
  static async rollbackTransaction(client: Pool): Promise<void> {
    await client.query('ROLLBACK');
    client.release();
  }
}
