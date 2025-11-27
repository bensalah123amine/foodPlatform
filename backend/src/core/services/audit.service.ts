import { db } from '../../infrastructure/database/connection';
import { logger } from '../../infrastructure/monitoring/logger';
import { NotFoundError, ValidationError } from '../../shared/errors';

export interface AuditLog {
  id?: number;
  entity_type: string;
  entity_id: number;
  action: 'create' | 'update' | 'delete' | 'login' | 'logout' | 'view' | 'export';
  old_values?: any;
  new_values?: any;
  user_id?: number;
  ip_address?: string;
  user_agent?: string;
  metadata?: any;
  created_at?: Date;
}

export interface AuditHistory {
  logs: AuditLog[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ChangeTracking {
  field: string;
  old_value: any;
  new_value: any;
}

export class AuditService {
  /**
   * Log audit event
   */
  async log(auditData: AuditLog): Promise<any> {
    try {
      const {
        entity_type,
        entity_id,
        action,
        old_values,
        new_values,
        user_id,
        ip_address,
        user_agent,
        metadata
      } = auditData;

      const result = await db.query(`
        INSERT INTO audit_logs (
          entity_type, entity_id, action, old_values, new_values,
          user_id, ip_address, user_agent, metadata, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
        RETURNING *
      `, [
        entity_type,
        entity_id,
        action,
        JSON.stringify(old_values),
        JSON.stringify(new_values),
        user_id,
        ip_address,
        user_agent,
        JSON.stringify(metadata)
      ]);

      logger.info(`Audit log created`, {
        audit_id: result.rows[0].id,
        entity_type,
        entity_id,
        action,
        user_id
      });

      return result.rows[0];
    } catch (error) {
      logger.error('Failed to create audit log:', error);
      throw new Error(`Failed to create audit log: ${error.message}`);
    }
  }

  /**
   * Track changes between old and new values
   */
  async trackChange(
    entity_type: string,
    entity_id: number,
    action: 'create' | 'update' | 'delete',
    oldValues: any,
    newValues: any,
    userId?: number,
    ipAddress?: string,
    userAgent?: string,
    metadata?: any
  ): Promise<any> {
    try {
      // Calculate changes for update actions
      let changes: ChangeTracking[] = [];
      if (action === 'update' && oldValues && newValues) {
        changes = this.calculateChanges(oldValues, newValues);
      }

      const auditData: AuditLog = {
        entity_type,
        entity_id,
        action,
        old_values: oldValues,
        new_values: newValues,
        user_id: userId,
        ip_address: ipAddress,
        user_agent: userAgent,
        metadata: {
          ...metadata,
          changes: changes.length > 0 ? changes : undefined
        }
      };

      return await this.log(auditData);
    } catch (error) {
      logger.error(`Failed to track change for ${entity_type} ${entity_id}:`, error);
      throw new Error(`Failed to track change: ${error.message}`);
    }
  }

  /**
   * Get audit history for an entity
   */
  async getHistory(
    entity_type: string,
    entity_id: number,
    options: { page?: number; limit?: number; action?: string; user_id?: number } = {}
  ): Promise<AuditHistory> {
    try {
      const { page = 1, limit = 20, action, user_id } = options;
      const offset = (page - 1) * limit;

      let whereConditions = ['entity_type = $1', 'entity_id = $2'];
      let params: any[] = [entity_type, entity_id];
      let paramCount = 2;

      if (action) {
        paramCount++;
        whereConditions.push(`action = $${paramCount}`);
        params.push(action);
      }

      if (user_id) {
        paramCount++;
        whereConditions.push(`user_id = $${paramCount}`);
        params.push(user_id);
      }

      const whereClause = whereConditions.join(' AND ');

      // Get total count
      const countResult = await db.query(`
        SELECT COUNT(*) as total
        FROM audit_logs
        WHERE ${whereClause}
      `, params);
      const total = parseInt(countResult.rows[0].total);

      // Get audit logs
      const logsResult = await db.query(`
        SELECT al.*, u.full_name as user_name, u.email as user_email
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE ${whereClause}
        ORDER BY al.created_at DESC
        LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
      `, [...params, limit, offset]);

      const totalPages = Math.ceil(total / limit);

      return {
        logs: logsResult.rows.map(row => this.mapAuditLogFromDb(row)),
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      logger.error(`Failed to get audit history for ${entity_type} ${entity_id}:`, error);
      throw new Error(`Failed to get audit history: ${error.message}`);
    }
  }

  /**
   * Get audit logs by user
   */
  async getUserAuditLogs(
    user_id: number,
    options: { page?: number; limit?: number; action?: string; entity_type?: string } = {}
  ): Promise<AuditHistory> {
    try {
      const { page = 1, limit = 20, action, entity_type } = options;
      const offset = (page - 1) * limit;

      let whereConditions = ['user_id = $1'];
      let params: any[] = [user_id];
      let paramCount = 1;

      if (action) {
        paramCount++;
        whereConditions.push(`action = $${paramCount}`);
        params.push(action);
      }

      if (entity_type) {
        paramCount++;
        whereConditions.push(`entity_type = $${paramCount}`);
        params.push(entity_type);
      }

      const whereClause = whereConditions.join(' AND ');

      // Get total count
      const countResult = await db.query(`
        SELECT COUNT(*) as total
        FROM audit_logs
        WHERE ${whereClause}
      `, params);
      const total = parseInt(countResult.rows[0].total);

      // Get audit logs
      const logsResult = await db.query(`
        SELECT al.*, u.full_name as user_name, u.email as user_email
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE ${whereClause}
        ORDER BY al.created_at DESC
        LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
      `, [...params, limit, offset]);

      const totalPages = Math.ceil(total / limit);

      return {
        logs: logsResult.rows.map(row => this.mapAuditLogFromDb(row)),
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      logger.error(`Failed to get audit logs for user ${user_id}:`, error);
      throw new Error(`Failed to get user audit logs: ${error.message}`);
    }
  }

  /**
   * Get audit statistics
   */
  async getAuditStats(options: { start_date?: Date; end_date?: Date } = {}): Promise<any> {
    try {
      const { start_date, end_date } = options;
      
      let whereConditions = [];
      let params: any[] = [];
      let paramCount = 0;

      if (start_date) {
        paramCount++;
        whereConditions.push(`created_at >= $${paramCount}`);
        params.push(start_date);
      }

      if (end_date) {
        paramCount++;
        whereConditions.push(`created_at <= $${paramCount}`);
        params.push(end_date);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const [totalResult, actionStatsResult, entityStatsResult, userStatsResult] = await Promise.all([
        db.query(`
          SELECT COUNT(*) as total_logs
          FROM audit_logs
          ${whereClause}
        `, params),
        
        db.query(`
          SELECT action, COUNT(*) as count
          FROM audit_logs
          ${whereClause}
          GROUP BY action
          ORDER BY count DESC
        `, params),
        
        db.query(`
          SELECT entity_type, COUNT(*) as count
          FROM audit_logs
          ${whereClause}
          GROUP BY entity_type
          ORDER BY count DESC
        `, params),
        
        db.query(`
          SELECT u.full_name, u.email, COUNT(al.id) as log_count
          FROM audit_logs al
          JOIN users u ON al.user_id = u.id
          ${whereClause}
          GROUP BY u.id, u.full_name, u.email
          ORDER BY log_count DESC
          LIMIT 10
        `, params)
      ]);

      return {
        total_logs: parseInt(totalResult.rows[0].total_logs),
        action_stats: actionStatsResult.rows,
        entity_stats: entityStatsResult.rows,
        top_users: userStatsResult.rows
      };
    } catch (error) {
      logger.error('Failed to get audit statistics:', error);
      throw new Error(`Failed to get audit statistics: ${error.message}`);
    }
  }

  /**
   * Log user login
   */
  async logLogin(user_id: number, ip_address?: string, user_agent?: string, metadata?: any): Promise<any> {
    return await this.log({
      entity_type: 'user',
      entity_id: user_id,
      action: 'login',
      user_id,
      ip_address,
      user_agent,
      metadata
    });
  }

  /**
   * Log user logout
   */
  async logLogout(user_id: number, ip_address?: string, user_agent?: string): Promise<any> {
    return await this.log({
      entity_type: 'user',
      entity_id: user_id,
      action: 'logout',
      user_id,
      ip_address,
      user_agent
    });
  }

  /**
   * Log data export
   */
  async logExport(
    entity_type: string,
    user_id: number,
    export_type: string,
    record_count: number,
    ip_address?: string,
    user_agent?: string
  ): Promise<any> {
    return await this.log({
      entity_type,
      entity_id: 0, // No specific entity for exports
      action: 'export',
      user_id,
      ip_address,
      user_agent,
      metadata: {
        export_type,
        record_count
      }
    });
  }

  /**
   * Log data view
   */
  async logView(
    entity_type: string,
    entity_id: number,
    user_id: number,
    view_type: string,
    ip_address?: string,
    user_agent?: string
  ): Promise<any> {
    return await this.log({
      entity_type,
      entity_id,
      action: 'view',
      user_id,
      ip_address,
      user_agent,
      metadata: {
        view_type
      }
    });
  }

  /**
   * Private helper methods
   */
  private calculateChanges(oldValues: any, newValues: any): ChangeTracking[] {
    const changes: ChangeTracking[] = [];
    
    // Compare each field
    for (const key in newValues) {
      if (oldValues.hasOwnProperty(key) && oldValues[key] !== newValues[key]) {
        changes.push({
          field: key,
          old_value: oldValues[key],
          new_value: newValues[key]
        });
      }
    }

    return changes;
  }

  private mapAuditLogFromDb(row: any): AuditLog {
    return {
      id: row.id,
      entity_type: row.entity_type,
      entity_id: row.entity_id,
      action: row.action,
      old_values: row.old_values ? JSON.parse(row.old_values) : undefined,
      new_values: row.new_values ? JSON.parse(row.new_values) : undefined,
      user_id: row.user_id,
      ip_address: row.ip_address,
      user_agent: row.user_agent,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
      created_at: row.created_at
    };
  }

  /**
   * Clean up old audit logs
   */
  async cleanupOldLogs(retentionDays: number = 365): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const result = await db.query(
        'DELETE FROM audit_logs WHERE created_at < $1',
        [cutoffDate]
      );

      const deletedCount = result.rowCount || 0;
      
      logger.info(`Cleaned up ${deletedCount} old audit logs`, {
        retention_days: retentionDays,
        cutoff_date: cutoffDate
      });

      return deletedCount;
    } catch (error) {
      logger.error('Failed to cleanup old audit logs:', error);
      throw new Error(`Failed to cleanup old logs: ${error.message}`);
    }
  }

  /**
   * Get audit log by ID
   */
  async getById(id: number): Promise<AuditLog | null> {
    try {
      const result = await db.query(`
        SELECT al.*, u.full_name as user_name, u.email as user_email
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE al.id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return null;
      }

      return this.mapAuditLogFromDb(result.rows[0]);
    } catch (error) {
      logger.error(`Failed to get audit log ${id}:`, error);
      throw new Error(`Failed to get audit log: ${error.message}`);
    }
  }

  /**
   * Search audit logs
   */
  async search(
    searchTerm: string,
    options: { page?: number; limit?: number; entity_type?: string; action?: string } = {}
  ): Promise<AuditHistory> {
    try {
      const { page = 1, limit = 20, entity_type, action } = options;
      const offset = (page - 1) * limit;

      let whereConditions = [
        `(al.entity_type ILIKE $1 OR al.action ILIKE $1 OR al.ip_address ILIKE $1 OR u.full_name ILIKE $1 OR u.email ILIKE $1)`
      ];
      let params: any[] = [`%${searchTerm}%`];
      let paramCount = 1;

      if (entity_type) {
        paramCount++;
        whereConditions.push(`al.entity_type = $${paramCount}`);
        params.push(entity_type);
      }

      if (action) {
        paramCount++;
        whereConditions.push(`al.action = $${paramCount}`);
        params.push(action);
      }

      const whereClause = whereConditions.join(' AND ');

      // Get total count
      const countResult = await db.query(`
        SELECT COUNT(*) as total
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE ${whereClause}
      `, params);
      const total = parseInt(countResult.rows[0].total);

      // Get audit logs
      const logsResult = await db.query(`
        SELECT al.*, u.full_name as user_name, u.email as user_email
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE ${whereClause}
        ORDER BY al.created_at DESC
        LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
      `, [...params, limit, offset]);

      const totalPages = Math.ceil(total / limit);

      return {
        logs: logsResult.rows.map(row => this.mapAuditLogFromDb(row)),
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      logger.error(`Failed to search audit logs:`, error);
      throw new Error(`Failed to search audit logs: ${error.message}`);
    }
  }
}

export const auditService = new AuditService();
