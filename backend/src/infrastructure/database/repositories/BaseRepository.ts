import { Pool } from 'pg';
import { db } from '../connection';

export abstract class BaseRepository<T> {
  protected tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  /**
   * Find a record by ID
   */
  async findById(id: number): Promise<T | null> {
    const result = await db.query(
      `SELECT * FROM ${this.tableName} WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );
    return result.rows[0] || null;
  }

  /**
   * Find all records with pagination and filters
   */
  async findAll(options: {
    page?: number;
    limit?: number;
    where?: string;
    params?: any[];
    orderBy?: string;
    orderDirection?: 'ASC' | 'DESC';
  } = {}): Promise<{ data: T[]; meta: any }> {
    const {
      page = 1,
      limit = 10,
      where = 'deleted_at IS NULL',
      params = [],
      orderBy = 'created_at',
      orderDirection = 'DESC'
    } = options;

    const offset = (page - 1) * limit;

    // Count total records
    const countResult = await db.query(
      `SELECT COUNT(*) FROM ${this.tableName} WHERE ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get records
    const dataResult = await db.query(
      `SELECT * FROM ${this.tableName} 
       WHERE ${where} 
       ORDER BY ${orderBy} ${orderDirection} 
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    const meta = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page < Math.ceil(total / limit),
      hasPrev: page > 1,
    };

    return { data: dataResult.rows, meta };
  }

  /**
   * Create a new record
   */
  async create(data: Partial<T>): Promise<T> {
    const fields = Object.keys(data);
    const values = Object.values(data);
    const placeholders = fields.map((_, index) => `$${index + 1}`).join(', ');

    const result = await db.query(
      `INSERT INTO ${this.tableName} (${fields.join(', ')}, created_at, updated_at) 
       VALUES (${placeholders}, NOW(), NOW()) 
       RETURNING *`,
      values
    );

    return result.rows[0];
  }

  /**
   * Update a record by ID
   */
  async update(id: number, data: Partial<T>): Promise<T> {
    const fields = Object.keys(data);
    const values = Object.values(data);

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
    const result = await db.query(
      `UPDATE ${this.tableName} SET ${setClause}, updated_at = NOW() 
       WHERE id = $1 AND deleted_at IS NULL 
       RETURNING *`,
      [id, ...values]
    );

    if (result.rows.length === 0) {
      throw new Error('Record not found');
    }

    return result.rows[0];
  }

  /**
   * Soft delete a record by ID
   */
  async delete(id: number): Promise<void> {
    const result = await db.query(
      `UPDATE ${this.tableName} SET deleted_at = NOW(), updated_at = NOW() 
       WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );

    if (result.rowCount === 0) {
      throw new Error('Record not found');
    }
  }

  /**
   * Hard delete a record by ID
   */
  async hardDelete(id: number): Promise<void> {
    const result = await db.query(
      `DELETE FROM ${this.tableName} WHERE id = $1`,
      [id]
    );

    if (result.rowCount === 0) {
      throw new Error('Record not found');
    }
  }

  /**
   * Check if a record exists
   */
  async exists(id: number): Promise<boolean> {
    const result = await db.query(
      `SELECT 1 FROM ${this.tableName} WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );
    return result.rows.length > 0;
  }

  /**
   * Count records with optional where clause
   */
  async count(where?: string, params?: any[]): Promise<number> {
    const whereClause = where || 'deleted_at IS NULL';
    const result = await db.query(
      `SELECT COUNT(*) FROM ${this.tableName} WHERE ${whereClause}`,
      params || []
    );
    return parseInt(result.rows[0].count);
  }

  /**
   * Execute a custom query
   */
  async query(text: string, params?: any[]): Promise<any> {
    return await db.query(text, params);
  }

  /**
   * Execute a transaction
   */
  async transaction<T>(callback: (client: Pool) => Promise<T>): Promise<T> {
    return await db.transaction(callback);
  }
}
