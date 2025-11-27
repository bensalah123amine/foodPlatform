#!/usr/bin/env ts-node

import { config } from 'dotenv';
import { Pool } from 'pg';
import { readFileSync, existsSync } from 'fs';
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

interface RestoreOptions {
  backupPath: string;
  createDatabase?: boolean;
  dropExisting?: boolean;
  schemaOnly?: boolean;
  dataOnly?: boolean;
  tables?: string[];
  excludeTables?: string[];
  verbose?: boolean;
}

class DatabaseRestore {
  private db: Pool;

  constructor(database: Pool) {
    this.db = database;
  }

  async restoreBackup(options: RestoreOptions): Promise<void> {
    const {
      backupPath,
      createDatabase = false,
      dropExisting = false,
      schemaOnly = false,
      dataOnly = false,
      tables = [],
      excludeTables = [],
      verbose = true
    } = options;

    if (!existsSync(backupPath)) {
      throw new Error(`Backup file not found: ${backupPath}`);
    }

    logger.info(`Restoring database from: ${backupPath}`);

    try {
      if (dropExisting) {
        await this.dropDatabase();
      }

      if (createDatabase) {
        await this.createDatabase();
      }

      const restoreCommand = this.buildRestoreCommand({
        backupPath,
        schemaOnly,
        dataOnly,
        tables,
        excludeTables,
        verbose
      });

      logger.info(`Executing: ${restoreCommand}`);
      execSync(restoreCommand, { stdio: 'inherit' });

      logger.info('Database restore completed successfully');

    } catch (error) {
      logger.error('Database restore failed:', error);
      throw error;
    }
  }

  private async dropDatabase(): Promise<void> {
    logger.info('Dropping existing database...');

    const client = await this.db.connect();
    try {
      // Terminate existing connections
      await client.query(`
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE datname = $1 AND pid <> pg_backend_pid()
      `, [dbConfig.database]);

      // Drop database
      await client.query(`DROP DATABASE IF EXISTS ${dbConfig.database}`);
      logger.info('Database dropped successfully');
    } finally {
      client.release();
    }
  }

  private async createDatabase(): Promise<void> {
    logger.info('Creating new database...');

    const client = await this.db.connect();
    try {
      await client.query(`CREATE DATABASE ${dbConfig.database}`);
      logger.info('Database created successfully');
    } finally {
      client.release();
    }
  }

  private buildRestoreCommand(options: {
    backupPath: string;
    schemaOnly: boolean;
    dataOnly: boolean;
    tables: string[];
    excludeTables: string[];
    verbose: boolean;
  }): string {
    const {
      backupPath,
      schemaOnly,
      dataOnly,
      tables,
      excludeTables,
      verbose
    } = options;

    let command = '';

    // Determine if it's a custom format backup
    if (backupPath.endsWith('.dump')) {
      command = `pg_restore`;
      
      // Database connection parameters
      command += ` -h ${dbConfig.host}`;
      command += ` -p ${dbConfig.port}`;
      command += ` -U ${dbConfig.user}`;
      command += ` -d ${dbConfig.database}`;

      // Format options
      command += ' -Fc';

      // Schema and data options
      if (schemaOnly) {
        command += ' --schema-only';
      } else if (dataOnly) {
        command += ' --data-only';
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
      command += ' --clean';
      command += ' --if-exists';

      if (verbose) {
        command += ' --verbose';
      }

      command += ` ${backupPath}`;

    } else {
      // SQL format backup
      command = `psql`;
      
      // Database connection parameters
      command += ` -h ${dbConfig.host}`;
      command += ` -p ${dbConfig.port}`;
      command += ` -U ${dbConfig.user}`;
      command += ` -d ${dbConfig.database}`;

      // Additional options
      command += ' --no-password';

      if (verbose) {
        command += ' --echo-all';
      }

      // Handle compressed files
      if (backupPath.endsWith('.gz')) {
        command = `gunzip -c ${backupPath} | ${command}`;
      } else {
        command += ` -f ${backupPath}`;
      }
    }

    return command;
  }

  async restoreFromFile(backupPath: string, options: Partial<RestoreOptions> = {}): Promise<void> {
    await this.restoreBackup({
      backupPath,
      ...options
    });
  }

  async restoreSchema(backupPath: string): Promise<void> {
    await this.restoreBackup({
      backupPath,
      schemaOnly: true
    });
  }

  async restoreData(backupPath: string): Promise<void> {
    await this.restoreBackup({
      backupPath,
      dataOnly: true
    });
  }

  async restoreTable(backupPath: string, tableName: string): Promise<void> {
    await this.restoreBackup({
      backupPath,
      tables: [tableName]
    });
  }

  async validateBackup(backupPath: string): Promise<boolean> {
    if (!existsSync(backupPath)) {
      logger.error(`Backup file not found: ${backupPath}`);
      return false;
    }

    try {
      if (backupPath.endsWith('.dump')) {
        // Validate custom format backup
        const command = `pg_restore --list ${backupPath}`;
        execSync(command, { stdio: 'pipe' });
        logger.info('Custom format backup is valid');
        return true;
      } else {
        // Validate SQL format backup
        const content = readFileSync(backupPath, 'utf8');
        if (content.includes('PostgreSQL database dump') || content.includes('CREATE TABLE')) {
          logger.info('SQL format backup is valid');
          return true;
        } else {
          logger.error('Invalid SQL backup format');
          return false;
        }
      }
    } catch (error) {
      logger.error('Backup validation failed:', error);
      return false;
    }
  }

  async getBackupInfo(backupPath: string): Promise<any> {
    if (!existsSync(backupPath)) {
      throw new Error(`Backup file not found: ${backupPath}`);
    }

    const fs = require('fs');
    const stats = fs.statSync(backupPath);
    const fileName = require('path').basename(backupPath);

    let info: any = {
      fileName,
      size: stats.size,
      sizeFormatted: this.formatFileSize(stats.size),
      created: stats.birthtime,
      modified: stats.mtime,
      path: backupPath,
      format: this.getBackupFormat(backupPath)
    };

    // Try to get additional info for custom format backups
    if (backupPath.endsWith('.dump')) {
      try {
        const command = `pg_restore --list ${backupPath}`;
        const output = execSync(command, { encoding: 'utf8' });
        
        const lines = output.split('\n');
        const tables = lines.filter(line => line.includes('TABLE DATA')).length;
        const schemas = lines.filter(line => line.includes('SCHEMA')).length;
        
        info.tables = tables;
        info.schemas = schemas;
      } catch (error) {
        logger.warn('Could not extract detailed backup info:', error);
      }
    }

    return info;
  }

  private getBackupFormat(backupPath: string): string {
    if (backupPath.endsWith('.dump')) {
      return 'custom';
    } else if (backupPath.endsWith('.tar')) {
      return 'tar';
    } else if (backupPath.endsWith('.sql.gz')) {
      return 'sql (compressed)';
    } else if (backupPath.endsWith('.sql')) {
      return 'sql';
    } else {
      return 'unknown';
    }
  }

  private formatFileSize(bytes: number): string {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  }

  async testConnection(): Promise<boolean> {
    try {
      const client = await this.db.connect();
      await client.query('SELECT 1');
      client.release();
      logger.info('Database connection successful');
      return true;
    } catch (error) {
      logger.error('Database connection failed:', error);
      return false;
    }
  }
}

async function runRestore() {
  const restore = new DatabaseRestore(db);
  
  try {
    const command = process.argv[2];
    const backupPath = process.argv[3];
    const options = process.argv.slice(4);

    if (!backupPath) {
      logger.error('Backup path is required');
      process.exit(1);
    }

    switch (command) {
      case 'full':
        await restore.restoreFromFile(backupPath, {
          dropExisting: options.includes('--drop'),
          createDatabase: options.includes('--create')
        });
        break;

      case 'schema':
        await restore.restoreSchema(backupPath);
        break;

      case 'data':
        await restore.restoreData(backupPath);
        break;

      case 'table':
        const tableName = options[0];
        if (!tableName) {
          logger.error('Table name required for table restore');
          process.exit(1);
        }
        await restore.restoreTable(backupPath, tableName);
        break;

      case 'validate':
        const isValid = await restore.validateBackup(backupPath);
        if (isValid) {
          logger.info('Backup is valid');
        } else {
          logger.error('Backup is invalid');
          process.exit(1);
        }
        break;

      case 'info':
        const info = await restore.getBackupInfo(backupPath);
        logger.info('Backup Information:');
        logger.info(`File: ${info.fileName}`);
        logger.info(`Size: ${info.sizeFormatted}`);
        logger.info(`Format: ${info.format}`);
        logger.info(`Created: ${info.created}`);
        if (info.tables) {
          logger.info(`Tables: ${info.tables}`);
        }
        if (info.schemas) {
          logger.info(`Schemas: ${info.schemas}`);
        }
        break;

      case 'test':
        const connected = await restore.testConnection();
        if (!connected) {
          process.exit(1);
        }
        break;

      default:
        logger.info('Usage: npm run restore [command] <backup_path> [options]');
        logger.info('Commands:');
        logger.info('  full <path> [--drop] [--create]  - Restore full database');
        logger.info('  schema <path>                     - Restore schema only');
        logger.info('  data <path>                       - Restore data only');
        logger.info('  table <path> <table_name>         - Restore specific table');
        logger.info('  validate <path>                   - Validate backup file');
        logger.info('  info <path>                       - Show backup information');
        logger.info('  test                              - Test database connection');
        logger.info('');
        logger.info('Options:');
        logger.info('  --drop     Drop existing database before restore');
        logger.info('  --create   Create database if it doesn\'t exist');
        break;
    }
  } catch (error) {
    logger.error('Restore process failed:', error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

// Run restore if this script is executed directly
if (require.main === module) {
  runRestore()
    .then(() => {
      logger.info('Restore process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Restore process failed:', error);
      process.exit(1);
    });
}

export { DatabaseRestore };





