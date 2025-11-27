import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v2 as cloudinary } from 'cloudinary';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { config } from '@/config';
import { logger } from '@/infrastructure/monitoring/logger';

class StorageService {
  private s3Client?: S3Client;
  private cloudinaryConfigured: boolean;

  constructor() {
    // Initialize AWS S3
    if (config.storage.s3.accessKeyId && config.storage.s3.secretAccessKey) {
      this.s3Client = new S3Client({
        region: config.storage.s3.region,
        credentials: {
          accessKeyId: config.storage.s3.accessKeyId,
          secretAccessKey: config.storage.s3.secretAccessKey,
        },
      });
    }

    // Initialize Cloudinary
    if (config.storage.cloudinary.cloudName && config.storage.cloudinary.apiKey && config.storage.cloudinary.apiSecret) {
      cloudinary.config({
        cloud_name: config.storage.cloudinary.cloudName,
        api_key: config.storage.cloudinary.apiKey,
        api_secret: config.storage.cloudinary.apiSecret,
      });
      this.cloudinaryConfigured = true;
    } else {
      this.cloudinaryConfigured = false;
    }
  }

  async uploadFile(filePath: string, key: string): Promise<string> {
    try {
      // Try Cloudinary first
      if (this.cloudinaryConfigured) {
        const result = await cloudinary.uploader.upload(filePath, {
          public_id: key.replace(/\.[^/.]+$/, ''), // Remove file extension
          folder: 'food-platform',
        });
        return result.secure_url;
      }

      // Fallback to S3
      if (this.s3Client) {
        const fileContent = fs.readFileSync(filePath);
        const command = new PutObjectCommand({
          Bucket: config.storage.s3.bucket!,
          Key: key,
          Body: fileContent,
          ACL: 'public-read',
        });

        await this.s3Client.send(command);
        return `https://${config.storage.s3.bucket}.s3.${config.storage.s3.region}.amazonaws.com/${key}`;
      }

      // Fallback to local storage
      const uploadDir = path.join(process.cwd(), 'uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const fileName = path.basename(key);
      const localPath = path.join(uploadDir, fileName);
      fs.copyFileSync(filePath, localPath);

      return `/uploads/${fileName}`;
    } catch (error) {
      logger.error('Error uploading file:', error);
      throw error;
    }
  }

  async uploadImage(filePath: string, key: string, options: {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'webp' | 'jpeg' | 'png';
  } = {}): Promise<string> {
    try {
      const { width, height, quality = 80, format = 'webp' } = options;

      // Process image with Sharp
      let processedImage = sharp(filePath);

      if (width || height) {
        processedImage = processedImage.resize(width, height, {
          fit: 'cover',
          position: 'center',
        });
      }

      // Convert to specified format
      switch (format) {
        case 'webp':
          processedImage = processedImage.webp({ quality });
          break;
        case 'jpeg':
          processedImage = processedImage.jpeg({ quality });
          break;
        case 'png':
          processedImage = processedImage.png({ quality });
          break;
      }

      // Save processed image
      const processedPath = filePath.replace(/\.[^/.]+$/, `_processed.${format}`);
      await processedImage.toFile(processedPath);

      // Upload processed image
      const url = await this.uploadFile(processedPath, key);

      // Clean up processed file
      fs.unlinkSync(processedPath);

      return url;
    } catch (error) {
      logger.error('Error uploading image:', error);
      throw error;
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      // Try Cloudinary first
      if (this.cloudinaryConfigured) {
        const publicId = key.replace(/\.[^/.]+$/, ''); // Remove file extension
        await cloudinary.uploader.destroy(`food-platform/${publicId}`);
        return;
      }

      // Fallback to S3
      if (this.s3Client) {
        const command = new DeleteObjectCommand({
          Bucket: config.storage.s3.bucket!,
          Key: key,
        });
        await this.s3Client.send(command);
        return;
      }

      // Fallback to local storage
      const filePath = path.join(process.cwd(), 'uploads', path.basename(key));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      logger.error('Error deleting file:', error);
      throw error;
    }
  }

  async generateSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      // S3 signed URL
      if (this.s3Client) {
        const command = new GetObjectCommand({
          Bucket: config.storage.s3.bucket!,
          Key: key,
        });
        return await getSignedUrl(this.s3Client, command, { expiresIn });
      }

      // Cloudinary doesn't need signed URLs for public images
      if (this.cloudinaryConfigured) {
        return cloudinary.url(key);
      }

      // Local storage - return direct URL
      return `/uploads/${path.basename(key)}`;
    } catch (error) {
      logger.error('Error generating signed URL:', error);
      throw error;
    }
  }

  async compressImage(filePath: string, options: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
    format?: 'webp' | 'jpeg' | 'png';
  } = {}): Promise<string> {
    try {
      const { maxWidth = 1920, maxHeight = 1080, quality = 80, format = 'webp' } = options;

      const compressedPath = filePath.replace(/\.[^/.]+$/, `_compressed.${format}`);

      await sharp(filePath)
        .resize(maxWidth, maxHeight, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality })
        .toFile(compressedPath);

      return compressedPath;
    } catch (error) {
      logger.error('Error compressing image:', error);
      throw error;
    }
  }

  async getFileSize(filePath: string): Promise<number> {
    try {
      const stats = fs.statSync(filePath);
      return stats.size;
    } catch (error) {
      logger.error('Error getting file size:', error);
      throw error;
    }
  }

  async validateImage(filePath: string): Promise<boolean> {
    try {
      const metadata = await sharp(filePath).metadata();
      return !!(metadata.width && metadata.height);
    } catch (error) {
      return false;
    }
  }

  async getImageMetadata(filePath: string): Promise<any> {
    try {
      return await sharp(filePath).metadata();
    } catch (error) {
      logger.error('Error getting image metadata:', error);
      throw error;
    }
  }
}

export const storageService = new StorageService();


