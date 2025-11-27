import { Job } from 'bull';
import sharp from 'sharp';
import { logger } from '@/infrastructure/monitoring/logger';
import { storageService } from '@/core/services/storage.service';

export interface ImageProcessingJobData {
  filePath: string;
  fileName: string;
  userId: number;
  type: 'avatar' | 'restaurant_logo' | 'restaurant_cover' | 'menu_item';
  sizes: { width: number; height: number; suffix: string }[];
}

export const imageProcessingProcessor = async (job: Job<ImageProcessingJobData>): Promise<void> => {
  const { filePath, fileName, userId, type, sizes } = job.data;
  
  try {
    logger.info(`Processing image job ${job.id} for file ${fileName}`);
    
    const processedImages: string[] = [];
    
    // Process each size
    for (const size of sizes) {
      const outputFileName = `${fileName.split('.')[0]}_${size.suffix}.webp`;
      const outputPath = `${filePath.split('/').slice(0, -1).join('/')}/${outputFileName}`;
      
      await sharp(filePath)
        .resize(size.width, size.height, {
          fit: 'cover',
          position: 'center',
        })
        .webp({ quality: 80 })
        .toFile(outputPath);
      
      // Upload to cloud storage
      const cloudUrl = await storageService.uploadFile(outputPath, `images/${type}/${outputFileName}`);
      processedImages.push(cloudUrl);
      
      logger.info(`Processed image ${outputFileName} (${size.width}x${size.height})`);
    }
    
    // Update database with processed image URLs
    const { db } = await import('@/infrastructure/database/connection');
    
    switch (type) {
      case 'avatar':
        await db.query(
          'UPDATE users SET profile_image = $1 WHERE id = $2',
          [processedImages[0], userId]
        );
        break;
      case 'restaurant_logo':
        await db.query(
          'UPDATE restaurants SET logo = $1 WHERE owner_id = $2',
          [processedImages[0], userId]
        );
        break;
      case 'restaurant_cover':
        await db.query(
          'UPDATE restaurants SET cover_image = $1 WHERE owner_id = $2',
          [processedImages[0], userId]
        );
        break;
      case 'menu_item':
        // This would need additional data to identify the menu item
        logger.info('Menu item image processing completed');
        break;
    }
    
    // Clean up temporary files
    await storageService.deleteFile(filePath);
    for (const image of processedImages) {
      const localPath = image.split('/').pop();
      if (localPath) {
        await storageService.deleteFile(`uploads/${localPath}`);
      }
    }
    
    logger.info(`Image processing job ${job.id} completed successfully`);
  } catch (error) {
    logger.error(`Image processing job ${job.id} failed:`, error);
    throw error;
  }
};


