#!/usr/bin/env ts-node

import { config } from 'dotenv';
import { readdirSync, statSync, unlinkSync, rmdirSync } from 'fs';
import { join, extname } from 'path';
import { logger } from '../src/infrastructure/monitoring/logger';

// Load environment variables
config();

interface CleanupOptions {
  uploadsPath: string;
  maxAge: number; // in days
  maxSize: number; // in MB
  dryRun: boolean;
  fileTypes: string[];
  excludePatterns: string[];
}

class UploadCleanup {
  private options: CleanupOptions;

  constructor(options: Partial<CleanupOptions> = {}) {
    this.options = {
      uploadsPath: process.env.UPLOAD_PATH || './uploads',
      maxAge: 30, // 30 days
      maxSize: 100, // 100 MB
      dryRun: false,
      fileTypes: ['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.doc', '.docx', '.txt'],
      excludePatterns: ['README.md', '.gitkeep', '.gitignore'],
      ...options
    };
  }

  async cleanup(): Promise<void> {
    logger.info('Starting upload cleanup process...');
    logger.info(`Uploads path: ${this.options.uploadsPath}`);
    logger.info(`Max age: ${this.options.maxAge} days`);
    logger.info(`Max size: ${this.options.maxSize} MB`);
    logger.info(`Dry run: ${this.options.dryRun}`);

    const stats = {
      filesScanned: 0,
      filesDeleted: 0,
      directoriesDeleted: 0,
      spaceFreed: 0,
      errors: 0
    };

    try {
      await this.cleanupDirectory(this.options.uploadsPath, stats);
      
      logger.info('Cleanup completed:');
      logger.info(`- Files scanned: ${stats.filesScanned}`);
      logger.info(`- Files deleted: ${stats.filesDeleted}`);
      logger.info(`- Directories deleted: ${stats.directoriesDeleted}`);
      logger.info(`- Space freed: ${this.formatBytes(stats.spaceFreed)}`);
      logger.info(`- Errors: ${stats.errors}`);

    } catch (error) {
      logger.error('Cleanup process failed:', error);
      throw error;
    }
  }

  private async cleanupDirectory(dirPath: string, stats: any): Promise<void> {
    try {
      const items = readdirSync(dirPath);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - this.options.maxAge);

      for (const item of items) {
        const itemPath = join(dirPath, item);
        const itemStats = statSync(itemPath);

        if (itemStats.isDirectory()) {
          // Recursively clean subdirectories
          await this.cleanupDirectory(itemPath, stats);
          
          // Check if directory is empty after cleanup
          try {
            const remainingItems = readdirSync(itemPath);
            if (remainingItems.length === 0) {
              if (!this.options.dryRun) {
                rmdirSync(itemPath);
                logger.info(`Deleted empty directory: ${itemPath}`);
              } else {
                logger.info(`[DRY RUN] Would delete empty directory: ${itemPath}`);
              }
              stats.directoriesDeleted++;
            }
          } catch (error) {
            logger.warn(`Could not remove directory ${itemPath}:`, error);
            stats.errors++;
          }
        } else if (itemStats.isFile()) {
          stats.filesScanned++;
          
          if (this.shouldDeleteFile(itemPath, itemStats, cutoffDate)) {
            const fileSize = itemStats.size;
            
            if (!this.options.dryRun) {
              try {
                unlinkSync(itemPath);
                logger.info(`Deleted file: ${itemPath}`);
                stats.filesDeleted++;
                stats.spaceFreed += fileSize;
              } catch (error) {
                logger.warn(`Could not delete file ${itemPath}:`, error);
                stats.errors++;
              }
            } else {
              logger.info(`[DRY RUN] Would delete file: ${itemPath} (${this.formatBytes(fileSize)})`);
              stats.filesDeleted++;
              stats.spaceFreed += fileSize;
            }
          }
        }
      }
    } catch (error) {
      logger.warn(`Could not access directory ${dirPath}:`, error);
      stats.errors++;
    }
  }

  private shouldDeleteFile(filePath: string, fileStats: any, cutoffDate: Date): boolean {
    const fileName = filePath.split('/').pop() || '';
    
    // Skip excluded patterns
    if (this.options.excludePatterns.some(pattern => fileName.includes(pattern))) {
      return false;
    }

    // Check file extension
    const fileExt = extname(fileName).toLowerCase();
    if (this.options.fileTypes.length > 0 && !this.options.fileTypes.includes(fileExt)) {
      return false;
    }

    // Check file age
    const fileDate = new Date(fileStats.mtime);
    if (fileDate > cutoffDate) {
      return false;
    }

    // Check file size
    const fileSizeMB = fileStats.size / (1024 * 1024);
    if (fileSizeMB > this.options.maxSize) {
      logger.warn(`Large file found: ${filePath} (${this.formatBytes(fileStats.size)})`);
      return true; // Delete large files regardless of age
    }

    return true;
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  async getUploadStats(): Promise<any> {
    const stats = {
      totalFiles: 0,
      totalSize: 0,
      filesByType: {} as { [key: string]: { count: number; size: number } },
      filesByAge: {
        recent: 0, // < 7 days
        week: 0,   // 7-30 days
        month: 0,  // 30-90 days
        old: 0     // > 90 days
      },
      largestFiles: [] as Array<{ path: string; size: number }>
    };

    await this.scanDirectory(this.options.uploadsPath, stats);
    
    // Sort largest files
    stats.largestFiles.sort((a, b) => b.size - a.size);
    stats.largestFiles = stats.largestFiles.slice(0, 10); // Top 10

    return stats;
  }

  private async scanDirectory(dirPath: string, stats: any): Promise<void> {
    try {
      const items = readdirSync(dirPath);
      const now = new Date();

      for (const item of items) {
        const itemPath = join(dirPath, item);
        const itemStats = statSync(itemPath);

        if (itemStats.isDirectory()) {
          await this.scanDirectory(itemPath, stats);
        } else if (itemStats.isFile()) {
          const fileName = itemPath.split('/').pop() || '';
          
          // Skip excluded patterns
          if (this.options.excludePatterns.some(pattern => fileName.includes(pattern))) {
            continue;
          }

          stats.totalFiles++;
          stats.totalSize += itemStats.size;

          // Count by file type
          const fileExt = extname(fileName).toLowerCase() || 'no-extension';
          if (!stats.filesByType[fileExt]) {
            stats.filesByType[fileExt] = { count: 0, size: 0 };
          }
          stats.filesByType[fileExt].count++;
          stats.filesByType[fileExt].size += itemStats.size;

          // Count by age
          const fileDate = new Date(itemStats.mtime);
          const daysDiff = (now.getTime() - fileDate.getTime()) / (1000 * 60 * 60 * 24);
          
          if (daysDiff < 7) {
            stats.filesByAge.recent++;
          } else if (daysDiff < 30) {
            stats.filesByAge.week++;
          } else if (daysDiff < 90) {
            stats.filesByAge.month++;
          } else {
            stats.filesByAge.old++;
          }

          // Track largest files
          stats.largestFiles.push({
            path: itemPath,
            size: itemStats.size
          });
        }
      }
    } catch (error) {
      logger.warn(`Could not scan directory ${dirPath}:`, error);
    }
  }

  async cleanupOrphanedFiles(): Promise<void> {
    logger.info('Cleaning up orphaned files...');

    const stats = {
      orphanedFiles: 0,
      spaceFreed: 0
    };

    try {
      // This would require database connection to check for referenced files
      // For now, we'll implement a basic orphaned file detection
      await this.findOrphanedFiles(this.options.uploadsPath, stats);
      
      logger.info(`Orphaned cleanup completed:`);
      logger.info(`- Orphaned files found: ${stats.orphanedFiles}`);
      logger.info(`- Space freed: ${this.formatBytes(stats.spaceFreed)}`);

    } catch (error) {
      logger.error('Orphaned file cleanup failed:', error);
      throw error;
    }
  }

  private async findOrphanedFiles(dirPath: string, stats: any): Promise<void> {
    // This is a placeholder implementation
    // In a real scenario, you would:
    // 1. Connect to the database
    // 2. Get all file references from the database
    // 3. Compare with actual files on disk
    // 4. Delete files that are not referenced

    logger.info('Orphaned file detection requires database integration');
    logger.info('This feature would check for files not referenced in the database');
  }
}

async function runCleanup() {
  const command = process.argv[2];
  const options = process.argv.slice(3);

  const cleanup = new UploadCleanup();

  try {
    switch (command) {
      case 'clean':
        const maxAge = options[0] ? parseInt(options[0]) : 30;
        const maxSize = options[1] ? parseInt(options[1]) : 100;
        const dryRun = options.includes('--dry-run');

        const cleanupOptions = new UploadCleanup({
          maxAge,
          maxSize,
          dryRun
        });

        await cleanupOptions.cleanup();
        break;

      case 'stats':
        const uploadStats = await cleanup.getUploadStats();
        
        logger.info('Upload Statistics:');
        logger.info(`Total files: ${uploadStats.totalFiles}`);
        logger.info(`Total size: ${cleanup.formatBytes(uploadStats.totalSize)}`);
        
        logger.info('\nFiles by type:');
        for (const [type, data] of Object.entries(uploadStats.filesByType)) {
          logger.info(`- ${type}: ${data.count} files (${cleanup.formatBytes(data.size)})`);
        }
        
        logger.info('\nFiles by age:');
        logger.info(`- Recent (< 7 days): ${uploadStats.filesByAge.recent}`);
        logger.info(`- Week (7-30 days): ${uploadStats.filesByAge.week}`);
        logger.info(`- Month (30-90 days): ${uploadStats.filesByAge.month}`);
        logger.info(`- Old (> 90 days): ${uploadStats.filesByAge.old}`);
        
        logger.info('\nLargest files:');
        uploadStats.largestFiles.forEach((file, index) => {
          logger.info(`${index + 1}. ${file.path} (${cleanup.formatBytes(file.size)})`);
        });
        break;

      case 'orphaned':
        await cleanup.cleanupOrphanedFiles();
        break;

      default:
        logger.info('Usage: npm run clean-uploads [command] [options]');
        logger.info('Commands:');
        logger.info('  clean [max_age_days] [max_size_mb] [--dry-run]  - Clean old/large files');
        logger.info('  stats                                          - Show upload statistics');
        logger.info('  orphaned                                       - Clean orphaned files');
        logger.info('');
        logger.info('Examples:');
        logger.info('  npm run clean-uploads clean 30 100 --dry-run');
        logger.info('  npm run clean-uploads stats');
        break;
    }
  } catch (error) {
    logger.error('Cleanup process failed:', error);
    process.exit(1);
  }
}

// Run cleanup if this script is executed directly
if (require.main === module) {
  runCleanup()
    .then(() => {
      logger.info('Cleanup process completed');
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Cleanup process failed:', error);
      process.exit(1);
    });
}

export { UploadCleanup };





