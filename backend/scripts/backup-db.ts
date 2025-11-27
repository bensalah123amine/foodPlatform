#!/usr/bin/env ts-node

import { config } from 'dotenv';
import { Pool } from 'pg';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';
import { logger } from '../src/infrastructure/monitoring/logger';

// Load environment variables
config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'food_platform',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
};

const db = new Pool(dbConfig);

interface BackupOptions {
  format: 'sql' | 'custom' | 'tar' | 'directory';
  compression?: boolean;
  includeData?: boolean;
  includeSchema?: boolean;
  tables?: string[];
  excludeTables?: string[];
  outputPath?: string;
}

class DatabaseBackup {
  private db: Pool;

  constructor(database: Pool) {
    this.db = database;
  }

  async createBackup(options: BackupOptions = {}): Promise<string> {
    const {
      format = 'sql',
      compression = true,
      includeData = true,
      includeSchema = true,
      tables = [],
      excludeTables = [],
      outputPath
    } = options;

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const defaultFileName = `backup_${dbConfig.database}_${timestamp}`;
    const fileName = outputPath || defaultFileName;

    logger.info(`Creating database backup: ${fileName}`);

    // Ensure backup directory exists
    const backupDir = join(__dirname, '../backups');
    mkdirSync(backupDir, { recursive: true });

    const fullPath = join(backupDir, fileName);

    try {
      let pgDumpCommand = this.buildPgDumpCommand({
        format,
        compression,
        includeData,
        includeSchema,
        tables,
        excludeTables,
        outputPath: fullPath
      });

      logger.info(`Executing: ${pgDumpCommand}`);
      execSync(pgDumpCommand, { stdio: 'inherit' });

      logger.info(`Backup created successfully: ${fullPath}`);
      return fullPath;

    } catch (error) {
      logger.error('Backup creation failed:', error);
      throw error;
    }
  }

  private buildPgDumpCommand(options: BackupOptions & { outputPath: string }): string {
    const {
      format,
      compression,
      includeData,
      includeSchema,
      tables,
      excludeTables,
      outputPath
    } = options;

    let command = `pg_dump`;

    // Database connection parameters
    command += ` -h ${dbConfig.host}`;
    command += ` -p ${dbConfig.port}`;
    command += ` -U ${dbConfig.user}`;
    command += ` -d ${dbConfig.database}`;

    // Format options
    switch (format) {
      case 'custom':
        command += ' -Fc';
        break;
      case 'tar':
        command += ' -Ft';
        break;
      case 'directory':
        command += ' -Fd';
        break;
      case 'sql':
      default:
        command += ' -f';
        break;
    }

    // Compression
    if (compression && format === 'sql') {
      command += ' -Z 9';
    }

    // Schema and data options
    if (!includeSchema) {
      command += ' --data-only';
    } else if (!includeData) {
      command += ' --schema-only';
    }

    // Table inclusion/exclusion
    if (tables.length > 0) {
      tables.forEach(table => {
        command += ` -t ${table}`;
      });
    }

    if (excludeTables.length > 0) {
      excludeTables.forEach(table => {
        command += ` -T ${table}`;
      });
    }

    // Additional options
    command += ' --no-password';
    command += ' --verbose';

    // Output file
    if (format === 'directory') {
      command += ` ${outputPath}`;
    } else {
      command += ` ${outputPath}.${this.getFileExtension(format, compression)}`;
    }

    return command;
  }

  private getFileExtension(format: string, compression: boolean): string {
    switch (format) {
      case 'custom':
        return 'dump';
      case 'tar':
        return 'tar';
      case 'directory':
        return '';
      case 'sql':
      default:
        return compression ? 'sql.gz' : 'sql';
    }
  }

  async createTableBackup(tableName: string): Promise<string> {
    logger.info(`Creating backup for table: ${tableName}`);

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `backup_${dbConfig.database}_${tableName}_${timestamp}`;

    return await this.createBackup({
      format: 'sql',
      tables: [tableName],
      outputPath: fileName
    });
  }

  async createSchemaBackup(): Promise<string> {
    logger.info('Creating schema-only backup');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `backup_${dbConfig.database}_schema_${timestamp}`;

    return await this.createBackup({
      format: 'sql',
      includeData: false,
      includeSchema: true,
      outputPath: fileName
    });
  }

  async createDataBackup(): Promise<string> {
    logger.info('Creating data-only backup');

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `backup_${dbConfig.database}_data_${timestamp}`;

    return await this.createBackup({
      format: 'sql',
      includeData: true,
      includeSchema: false,
      outputPath: fileName
    });
  }

  async listBackups(): Promise<string[]> {
    const backupDir = join(__dirname, '../backups');
    
    try {
      const fs = require('fs');
      const files = fs.readdirSync(backupDir);
      return files.filter((file: string) => 
        file.startsWith('backup_') && 
        (file.endsWith('.sql') || file.endsWith('.sql.gz') || file.endsWith('.dump') || file.endsWith('.tar'))
      );
    } catch (error) {
      logger.warn('Could not list backup files:', error);
      return [];
    }
  }

  async getBackupInfo(backupPath: string): Promise<any> {
    const fs = require('fs');
    const path = require('path');
    
    try {
      const stats = fs.statSync(backupPath);
      const fileName = path.basename(backupPath);
      
      return {
        fileName,
        size: stats.size,
        sizeFormatted: this.formatFileSize(stats.size),
        created: stats.birthtime,
        modified: stats.mtime,
        path: backupPath
      };
    } catch (error) {
      logger.error('Could not get backup info:', error);
      return null;
    }
  }

  private formatFileSize(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  async cleanupOldBackups(daysToKeep: number = 30): Promise<void> {
    logger.info(`Cleaning up backups older than ${daysToKeep} days`);

    const backupDir = join(__dirname, '../backups');
    const fs = require('fs');
    const path = require('path');

    try {
      const files = fs.readdirSync(backupDir);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      let deletedCount = 0;
      let totalSizeFreed = 0;

      for (const file of files) {
        if (file.startsWith('backup_')) {
          const filePath = join(backupDir, file);
          const stats = fs.statSync(filePath);
          
          if (stats.mtime < cutoffDate) {
            totalSizeFreed += stats.size;
            fs.unlinkSync(filePath);
            deletedCount++;
            logger.info(`Deleted old backup: ${file}`);
          }
        }
      }

      logger.info(`Cleanup completed: ${deletedCount} files deleted, ${this.formatFileSize(totalSizeFreed)} freed`);
    } catch (error) {
      logger.error('Backup cleanup failed:', error);
    }
  }
}

async function runBackup() {
  const backup = new DatabaseBackup(db);
  
  try {
    const command = process.argv[2];
    const options = process.argv.slice(3);

    switch (command) {
      case 'full':
        const fullBackupPath = await backup.createBackup({
          format: 'sql',
          compression: true,
          includeData: true,
          includeSchema: true
        });
        logger.info(`Full backup created: ${fullBackupPath}`);
        break;

      case 'schema':
        const schemaBackupPath = await backup.createSchemaBackup();
        logger.info(`Schema backup created: ${schemaBackupPath}`);
        break;

      case 'data':
        const dataBackupPath = await backup.createDataBackup();
        logger.info(`Data backup created: ${dataBackupPath}`);
        break;

      case 'table':
        if (options.length === 0) {
          logger.error('Table name required for table backup');
          process.exit(1);
        }
        const tableBackupPath = await backup.createTableBackup(options[0]);
        logger.info(`Table backup created: ${tableBackupPath}`);
        break;

      case 'list':
        const backups = await backup.listBackups();
        logger.info('Available backups:');
        for (const backupFile of backups) {
          const info = await backup.getBackupInfo(join(__dirname, '../backups', backupFile));
          if (info) {
            logger.info(`- ${info.fileName} (${info.sizeFormatted}, ${info.created})`);
          }
        }
        break;

      case 'cleanup':
        const days = options.length > 0 ? parseInt(options[0]) : 30;
        await backup.cleanupOldBackups(days);
        break;

      default:
        logger.info('Usage: npm run backup [command] [options]');
        logger.info('Commands:');
        logger.info('  full                    - Create full database backup');
        logger.info('  schema                  - Create schema-only backup');
        logger.info('  data                    - Create data-only backup');
        logger.info('  table <table_name>      - Create backup of specific table');
        logger.info('  list                    - List available backups');
        logger.info('  cleanup [days]          - Clean up old backups (default: 30 days)');
        break;
    }
  } catch (error) {
    logger.error('Backup process failed:', error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

// Run backup if this script is executed directly
if (require.main === module) {
  runBackup()
    .then(() => {
      logger.info('Backup process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Backup process failed:', error);
      process.exit(1);
    });
}

export { DatabaseBackup };





