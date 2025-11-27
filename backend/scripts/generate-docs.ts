#!/usr/bin/env ts-node

import { config } from 'dotenv';
import { Pool } from 'pg';
import { writeFileSync, mkdirSync } from 'fs';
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

interface TableInfo {
  tableName: string;
  columns: ColumnInfo[];
  indexes: IndexInfo[];
  constraints: ConstraintInfo[];
  rowCount: number;
}

interface ColumnInfo {
  columnName: string;
  dataType: string;
  isNullable: boolean;
  columnDefault: string | null;
  characterMaximumLength: number | null;
}

interface IndexInfo {
  indexName: string;
  indexDefinition: string;
  isUnique: boolean;
}

interface ConstraintInfo {
  constraintName: string;
  constraintType: string;
  columnName: string;
  foreignTableName?: string;
  foreignColumnName?: string;
}

class DatabaseDocumentationGenerator {
  private db: Pool;

  constructor(database: Pool) {
    this.db = database;
  }

  async generateDocumentation(): Promise<void> {
    logger.info('Generating database documentation...');

    const tables = await this.getTableList();
    const tableInfos: TableInfo[] = [];

    for (const table of tables) {
      const tableInfo = await this.getTableInfo(table);
      tableInfos.push(tableInfo);
    }

    const documentation = this.generateMarkdownDocumentation(tableInfos);
    
    // Ensure docs directory exists
    const docsDir = join(__dirname, '../docs');
    mkdirSync(docsDir, { recursive: true });
    
    const outputPath = join(docsDir, 'database-schema.md');
    writeFileSync(outputPath, documentation);
    
    logger.info(`Database documentation generated: ${outputPath}`);
  }

  private async getTableList(): Promise<string[]> {
    const client = await this.db.connect();
    try {
      const result = await client.query(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `);
      return result.rows.map(row => row.table_name);
    } finally {
      client.release();
    }
  }

  private async getTableInfo(tableName: string): Promise<TableInfo> {
    const client = await this.db.connect();
    try {
      // Get columns
      const columnsResult = await client.query(`
        SELECT 
          column_name,
          data_type,
          is_nullable,
          column_default,
          character_maximum_length
        FROM information_schema.columns
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position
      `, [tableName]);

      const columns: ColumnInfo[] = columnsResult.rows.map(row => ({
        columnName: row.column_name,
        dataType: row.data_type,
        isNullable: row.is_nullable === 'YES',
        columnDefault: row.column_default,
        characterMaximumLength: row.character_maximum_length
      }));

      // Get indexes
      const indexesResult = await client.query(`
        SELECT 
          indexname,
          indexdef,
          indisunique
        FROM pg_indexes
        JOIN pg_index ON pg_indexes.indexname = pg_class.relname
        JOIN pg_class ON pg_class.oid = pg_index.indexrelid
        WHERE pg_indexes.tablename = $1
        AND pg_indexes.schemaname = 'public'
        ORDER BY indexname
      `, [tableName]);

      const indexes: IndexInfo[] = indexesResult.rows.map(row => ({
        indexName: row.indexname,
        indexDefinition: row.indexdef,
        isUnique: row.indisunique
      }));

      // Get constraints
      const constraintsResult = await client.query(`
        SELECT 
          tc.constraint_name,
          tc.constraint_type,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        LEFT JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.table_name = $1
        AND tc.table_schema = 'public'
        ORDER BY tc.constraint_name
      `, [tableName]);

      const constraints: ConstraintInfo[] = constraintsResult.rows.map(row => ({
        constraintName: row.constraint_name,
        constraintType: row.constraint_type,
        columnName: row.column_name,
        foreignTableName: row.foreign_table_name,
        foreignColumnName: row.foreign_column_name
      }));

      // Get row count
      const countResult = await client.query(`SELECT COUNT(*) FROM ${tableName}`);
      const rowCount = parseInt(countResult.rows[0].count);

      return {
        tableName,
        columns,
        indexes,
        constraints,
        rowCount
      };
    } finally {
      client.release();
    }
  }

  private generateMarkdownDocumentation(tableInfos: TableInfo[]): string {
    const timestamp = new Date().toISOString();
    
    let documentation = `# Database Schema Documentation

Generated on: ${timestamp}

## Overview

This document provides a comprehensive overview of the Food Platform database schema, including table structures, relationships, indexes, and constraints.

## Tables Summary

| Table Name | Columns | Indexes | Constraints | Row Count |
|------------|---------|---------|-------------|-----------|
`;

    for (const table of tableInfos) {
      documentation += `| ${table.tableName} | ${table.columns.length} | ${table.indexes.length} | ${table.constraints.length} | ${table.rowCount.toLocaleString()} |\n`;
    }

    documentation += `\n## Detailed Table Information\n\n`;

    for (const table of tableInfos) {
      documentation += this.generateTableDocumentation(table);
    }

    documentation += this.generateRelationshipsDocumentation(tableInfos);
    documentation += this.generateIndexesDocumentation(tableInfos);

    return documentation;
  }

  private generateTableDocumentation(table: TableInfo): string {
    let doc = `### ${table.tableName}\n\n`;
    doc += `**Description:** ${this.getTableDescription(table.tableName)}\n\n`;
    doc += `**Row Count:** ${table.rowCount.toLocaleString()}\n\n`;

    // Columns
    doc += `#### Columns\n\n`;
    doc += `| Column Name | Data Type | Nullable | Default | Max Length | Description |\n`;
    doc += `|-------------|-----------|----------|---------|------------|-------------|\n`;

    for (const column of table.columns) {
      const description = this.getColumnDescription(table.tableName, column.columnName);
      const maxLength = column.characterMaximumLength ? column.characterMaximumLength.toString() : '-';
      const defaultValue = column.columnDefault || '-';
      
      doc += `| ${column.columnName} | ${column.dataType} | ${column.isNullable ? 'Yes' : 'No'} | ${defaultValue} | ${maxLength} | ${description} |\n`;
    }

    doc += `\n`;

    // Constraints
    if (table.constraints.length > 0) {
      doc += `#### Constraints\n\n`;
      doc += `| Constraint Name | Type | Column | Foreign Table | Foreign Column |\n`;
      doc += `|-----------------|------|--------|---------------|---------------|\n`;

      for (const constraint of table.constraints) {
        const foreignTable = constraint.foreignTableName || '-';
        const foreignColumn = constraint.foreignColumnName || '-';
        
        doc += `| ${constraint.constraintName} | ${constraint.constraintType} | ${constraint.columnName} | ${foreignTable} | ${foreignColumn} |\n`;
      }

      doc += `\n`;
    }

    // Indexes
    if (table.indexes.length > 0) {
      doc += `#### Indexes\n\n`;
      doc += `| Index Name | Unique | Definition |\n`;
      doc += `|------------|--------|------------|\n`;

      for (const index of table.indexes) {
        doc += `| ${index.indexName} | ${index.isUnique ? 'Yes' : 'No'} | \`${index.indexDefinition}\` |\n`;
      }

      doc += `\n`;
    }

    return doc;
  }

  private generateRelationshipsDocumentation(tableInfos: TableInfo[]): string {
    let doc = `## Table Relationships\n\n`;
    doc += `This section shows the foreign key relationships between tables.\n\n`;

    const relationships: { [key: string]: string[] } = {};

    for (const table of tableInfos) {
      const foreignKeys = table.constraints.filter(c => c.constraintType === 'FOREIGN KEY');
      if (foreignKeys.length > 0) {
        relationships[table.tableName] = foreignKeys.map(fk => 
          `${fk.columnName} → ${fk.foreignTableName}.${fk.foreignColumnName}`
        );
      }
    }

    for (const [tableName, fks] of Object.entries(relationships)) {
      doc += `### ${tableName}\n`;
      for (const fk of fks) {
        doc += `- ${fk}\n`;
      }
      doc += `\n`;
    }

    return doc;
  }

  private generateIndexesDocumentation(tableInfos: TableInfo[]): string {
    let doc = `## Indexes Summary\n\n`;
    doc += `This section provides an overview of all database indexes.\n\n`;

    for (const table of tableInfos) {
      if (table.indexes.length > 0) {
        doc += `### ${table.tableName}\n\n`;
        doc += `| Index Name | Type | Columns |\n`;
        doc += `|------------|------|----------|\n`;

        for (const index of table.indexes) {
          const columns = this.extractIndexColumns(index.indexDefinition);
          const type = index.isUnique ? 'UNIQUE' : 'INDEX';
          
          doc += `| ${index.indexName} | ${type} | ${columns.join(', ')} |\n`;
        }

        doc += `\n`;
      }
    }

    return doc;
  }

  private extractIndexColumns(indexDefinition: string): string[] {
    // Simple extraction of column names from index definition
    const match = indexDefinition.match(/\(([^)]+)\)/);
    if (match) {
      return match[1].split(',').map(col => col.trim());
    }
    return [];
  }

  private getTableDescription(tableName: string): string {
    const descriptions: { [key: string]: string } = {
      users: 'Stores user account information including customers, restaurant owners, admins, and delivery drivers',
      restaurants: 'Contains restaurant information, settings, and operational details',
      orders: 'Tracks all food orders placed by customers',
      order_items: 'Individual items within each order with quantities and special instructions',
      order_status_history: 'Audit trail of order status changes',
      menu_items: 'Restaurant menu items with pricing and availability information',
      categories: 'Food categories for organizing restaurants and menu items',
      reviews: 'Customer reviews and ratings for restaurants',
      user_addresses: 'Delivery addresses saved by users',
      promo_codes: 'Discount codes and promotional offers',
      countries: 'List of supported countries',
      cities: 'Cities within supported countries',
      user_sessions: 'Active user sessions for authentication',
      user_favorites: 'User favorite restaurants',
      payments: 'Payment transaction records',
      notifications: 'User notifications and alerts'
    };

    return descriptions[tableName] || 'No description available';
  }

  private getColumnDescription(tableName: string, columnName: string): string {
    const descriptions: { [key: string]: { [key: string]: string } } = {
      users: {
        id: 'Unique user identifier',
        email: 'User email address (unique)',
        phone: 'User phone number (unique)',
        password_hash: 'Hashed password for authentication',
        full_name: 'User full name',
        role: 'User role (customer, restaurant_owner, admin, delivery_driver)',
        is_active: 'Whether the user account is active',
        is_verified: 'Whether the user has verified their email/phone',
        country_code: 'User country code',
        city_id: 'User city identifier',
        date_of_birth: 'User date of birth',
        created_at: 'Account creation timestamp',
        updated_at: 'Last update timestamp'
      },
      restaurants: {
        id: 'Unique restaurant identifier',
        owner_id: 'ID of the restaurant owner',
        category_id: 'Restaurant category',
        name: 'Restaurant name',
        name_ar: 'Restaurant name in Arabic',
        slug: 'URL-friendly restaurant identifier',
        description: 'Restaurant description',
        description_ar: 'Restaurant description in Arabic',
        phone: 'Restaurant contact phone',
        email: 'Restaurant contact email',
        address: 'Restaurant physical address',
        city_id: 'Restaurant city',
        latitude: 'Restaurant latitude coordinate',
        longitude: 'Restaurant longitude coordinate',
        status: 'Restaurant status (active, inactive, suspended)',
        rating: 'Average customer rating',
        total_reviews: 'Total number of reviews',
        delivery_time_min: 'Minimum delivery time in minutes',
        delivery_time_max: 'Maximum delivery time in minutes',
        minimum_order: 'Minimum order amount',
        delivery_fee: 'Delivery fee amount',
        commission_rate: 'Platform commission rate',
        is_featured: 'Whether restaurant is featured',
        is_accepting_orders: 'Whether restaurant is accepting orders',
        opens_at: 'Restaurant opening time',
        closes_at: 'Restaurant closing time'
      },
      orders: {
        id: 'Unique order identifier',
        user_id: 'Customer who placed the order',
        restaurant_id: 'Restaurant fulfilling the order',
        order_number: 'Human-readable order number',
        status: 'Current order status',
        total_amount: 'Total order amount including taxes and fees',
        subtotal: 'Order subtotal before taxes and fees',
        tax_amount: 'Tax amount',
        delivery_fee: 'Delivery fee',
        discount_amount: 'Discount amount applied',
        payment_status: 'Payment status',
        payment_method: 'Payment method used',
        payment_gateway: 'Payment gateway used',
        delivery_address_id: 'Delivery address',
        special_instructions: 'Special delivery instructions',
        estimated_delivery_time: 'Estimated delivery time',
        actual_delivery_time: 'Actual delivery time',
        cancellation_reason: 'Reason for order cancellation',
        cancelled_at: 'Order cancellation timestamp'
      }
    };

    return descriptions[tableName]?.[columnName] || 'No description available';
  }
}

async function generateDocs() {
  const generator = new DatabaseDocumentationGenerator(db);
  
  try {
    await generator.generateDocumentation();
  } catch (error) {
    logger.error('Documentation generation failed:', error);
    process.exit(1);
  } finally {
    await db.end();
  }
}

// Run documentation generation if this script is executed directly
if (require.main === module) {
  generateDocs()
    .then(() => {
      logger.info('Documentation generation completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Documentation generation failed:', error);
      process.exit(1);
    });
}

export { DatabaseDocumentationGenerator };





