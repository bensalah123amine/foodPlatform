#!/usr/bin/env ts-node

import { config } from 'dotenv';
import { Pool } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';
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

interface Migration {
  version: string;
  name: string;
  up: string;
  down: string;
}

class MigrationRunner {
  private db: Pool;

  constructor(database: Pool) {
    this.db = database;
  }

  async createMigrationsTable(): Promise<void> {
    const client = await this.db.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS migrations (
          id SERIAL PRIMARY KEY,
          version VARCHAR(255) NOT NULL UNIQUE,
          name VARCHAR(255) NOT NULL,
          executed_at TIMESTAMP DEFAULT NOW(),
          execution_time_ms INTEGER
        )
      `);
    } finally {
      client.release();
    }
  }

  async getExecutedMigrations(): Promise<string[]> {
    const client = await this.db.connect();
    try {
      const result = await client.query('SELECT version FROM migrations ORDER BY version');
      return result.rows.map(row => row.version);
    } finally {
      client.release();
    }
  }

  async executeMigration(migration: Migration): Promise<void> {
    const client = await this.db.connect();
    const startTime = Date.now();
    
    try {
      await client.query('BEGIN');
      
      logger.info(`Executing migration: ${migration.version} - ${migration.name}`);
      
      // Execute the migration
      await client.query(migration.up);
      
      // Record the migration
      const executionTime = Date.now() - startTime;
      await client.query(`
        INSERT INTO migrations (version, name, execution_time_ms)
        VALUES ($1, $2, $3)
      `, [migration.version, migration.name, executionTime]);
      
      await client.query('COMMIT');
      
      logger.info(`Migration ${migration.version} completed in ${executionTime}ms`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error(`Migration ${migration.version} failed:`, error);
      throw error;
    } finally {
      client.release();
    }
  }

  async rollbackMigration(migration: Migration): Promise<void> {
    const client = await this.db.connect();
    const startTime = Date.now();
    
    try {
      await client.query('BEGIN');
      
      logger.info(`Rolling back migration: ${migration.version} - ${migration.name}`);
      
      // Execute the rollback
      await client.query(migration.down);
      
      // Remove the migration record
      await client.query('DELETE FROM migrations WHERE version = $1', [migration.version]);
      
      await client.query('COMMIT');
      
      const executionTime = Date.now() - startTime;
      logger.info(`Migration ${migration.version} rolled back in ${executionTime}ms`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error(`Rollback of migration ${migration.version} failed:`, error);
      throw error;
    } finally {
      client.release();
    }
  }

  async migrate(): Promise<void> {
    await this.createMigrationsTable();
    
    const migrations = await this.loadMigrations();
    const executedMigrations = await this.getExecutedMigrations();
    
    const pendingMigrations = migrations.filter(
      migration => !executedMigrations.includes(migration.version)
    );
    
    if (pendingMigrations.length === 0) {
      logger.info('No pending migrations found');
      return;
    }
    
    logger.info(`Found ${pendingMigrations.length} pending migrations`);
    
    for (const migration of pendingMigrations) {
      await this.executeMigration(migration);
    }
    
    logger.info('All migrations completed successfully');
  }

  async rollback(count: number = 1): Promise<void> {
    await this.createMigrationsTable();
    
    const migrations = await this.loadMigrations();
    const executedMigrations = await this.getExecutedMigrations();
    
    const migrationsToRollback = migrations
      .filter(migration => executedMigrations.includes(migration.version))
      .sort((a, b) => b.version.localeCompare(a.version))
      .slice(0, count);
    
    if (migrationsToRollback.length === 0) {
      logger.info('No migrations to rollback');
      return;
    }
    
    logger.info(`Rolling back ${migrationsToRollback.length} migration(s)`);
    
    for (const migration of migrationsToRollback) {
      await this.rollbackMigration(migration);
    }
    
    logger.info('Rollback completed successfully');
  }

  async status(): Promise<void> {
    await this.createMigrationsTable();
    
    const migrations = await this.loadMigrations();
    const executedMigrations = await this.getExecutedMigrations();
    
    logger.info('Migration Status:');
    logger.info('================');
    
    for (const migration of migrations) {
      const status = executedMigrations.includes(migration.version) ? '✓ EXECUTED' : '✗ PENDING';
      logger.info(`${status} ${migration.version} - ${migration.name}`);
    }
  }

  private async loadMigrations(): Promise<Migration[]> {
    const migrationsDir = join(__dirname, '../src/infrastructure/database/migrations');
    const migrations: Migration[] = [];
    
    try {
      // This is a simplified version - in a real implementation,
      // you would scan the migrations directory and load migration files
      const migrationFiles = [
        '001_create_users_table.sql',
        '002_create_restaurants_table.sql',
        '003_create_orders_table.sql',
        '004_create_menu_items_table.sql',
        '005_create_reviews_table.sql',
        '006_create_categories_table.sql',
        '007_create_promo_codes_table.sql'
      ];
      
      for (const file of migrationFiles) {
        try {
          const content = readFileSync(join(migrationsDir, file), 'utf8');
          const version = file.split('_')[0];
          const name = file.replace('.sql', '').replace(`${version}_`, '');
          
          // Split content into up and down sections
          const sections = content.split('-- DOWN');
          const up = sections[0].replace('-- UP', '').trim();
          const down = sections[1] ? sections[1].trim() : '';
          
          migrations.push({
            version,
            name,
            up,
            down
          });
        } catch (error) {
          logger.warn(`Could not load migration file: ${file}`);
        }
      }
    } catch (error) {
      logger.error('Error loading migrations:', error);
    }
    
    return migrations.sort((a, b) => a.version.localeCompare(b.version));
  }
}

async function runMigrations() {
  const runner = new MigrationRunner(db);
  
  try {
    const command = process.argv[2];
    
    switch (command) {
      case 'up':
      case 'migrate':
        await runner.migrate();
        break;
      case 'down':
      case 'rollback':
        const count = parseInt(process.argv[3]) || 1;
        await runner.rollback(count);
        break;
      case 'status':
        await runner.status();
        break;
      default:
        logger.info('Usage: npm run migrate [up|down|status] [count]');
        logger.info('  up/migrate    - Run pending migrations');
        logger.info('  down/rollback - Rollback migrations (optionally specify count)');
        logger.info('  status        - Show migration status');
        break;
    }
  } catch (error) {
    logger.error('Migration process failed:', error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

// Run migrations if this script is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      logger.info('Migration process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Migration process failed:', error);
      process.exit(1);
    });
}

export { MigrationRunner };





