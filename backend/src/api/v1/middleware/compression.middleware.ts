import compression from 'compression';
import { Request, Response, NextFunction } from 'express';
import { logger } from '../../../infrastructure/monitoring/logger';

/**
 * Compression Filter Function
 * Determines which responses should be compressed
 */
const compressionFilter = (req: Request, res: Response): boolean => {
  // Don't compress if the request includes a no-transform directive
  if (req.headers['cache-control'] && req.headers['cache-control'].includes('no-transform')) {
    return false;
  }

  // Don't compress if the response includes a no-transform directive
  if (res.getHeader('cache-control') && (res.getHeader('cache-control') as string).includes('no-transform')) {
    return false;
  }

  // Compress all other responses
  return true;
};

/**
 * Main Compression Middleware
 * Compresses response bodies using gzip/deflate
 */
export const compressionHandler = compression({
  filter: compressionFilter,
  level: 6, // Compression level (1-9, 6 is good balance)
  threshold: 1024, // Only compress responses larger than 1KB
  memLevel: 8, // Memory level (1-9, 8 is good balance)
  chunkSize: 16 * 1024, // Chunk size (16KB)
  windowBits: 15, // Window bits (15 is good for most cases)
  strategy: compression.constants.Z_DEFAULT_STRATEGY,
  dictionary: undefined, // No custom dictionary
  info: false, // Don't log compression info
  level: 6, // Compression level
  memLevel: 8, // Memory level
  strategy: compression.constants.Z_DEFAULT_STRATEGY,
  threshold: 1024, // Only compress responses larger than 1KB
  windowBits: 15, // Window bits
  filter: compressionFilter
});

/**
 * High Compression Middleware
 * Maximum compression for better bandwidth savings
 */
export const highCompression = compression({
  filter: compressionFilter,
  level: 9, // Maximum compression
  threshold: 512, // Compress responses larger than 512 bytes
  memLevel: 9, // Maximum memory level
  chunkSize: 32 * 1024, // Larger chunk size
  windowBits: 15,
  strategy: compression.constants.Z_DEFAULT_STRATEGY,
  info: false
});

/**
 * Fast Compression Middleware
 * Faster compression with less CPU usage
 */
export const fastCompression = compression({
  filter: compressionFilter,
  level: 1, // Fastest compression
  threshold: 2048, // Only compress larger responses
  memLevel: 1, // Minimum memory usage
  chunkSize: 8 * 1024, // Smaller chunk size
  windowBits: 15,
  strategy: compression.constants.Z_DEFAULT_STRATEGY,
  info: false
});

/**
 * API Compression Middleware
 * Optimized compression for API responses
 */
export const apiCompression = compression({
  filter: (req: Request, res: Response): boolean => {
    // Don't compress if it's already compressed
    if (res.getHeader('content-encoding')) {
      return false;
    }

    // Don't compress small responses
    const contentLength = res.getHeader('content-length');
    if (contentLength && parseInt(contentLength as string) < 1024) {
      return false;
    }

    // Don't compress binary content
    const contentType = res.getHeader('content-type');
    if (contentType && typeof contentType === 'string') {
      const binaryTypes = [
        'image/',
        'video/',
        'audio/',
        'application/pdf',
        'application/zip',
        'application/gzip',
        'application/x-compress',
        'application/x-compressed',
        'application/x-gzip'
      ];
      
      if (binaryTypes.some(type => contentType.includes(type))) {
        return false;
      }
    }

    return compressionFilter(req, res);
  },
  level: 6,
  threshold: 1024,
  memLevel: 8,
  chunkSize: 16 * 1024,
  windowBits: 15,
  strategy: compression.constants.Z_DEFAULT_STRATEGY,
  info: false
});

/**
 * Static File Compression Middleware
 * Compression optimized for static files
 */
export const staticCompression = compression({
  filter: (req: Request, res: Response): boolean => {
    // Only compress static file responses
    const contentType = res.getHeader('content-type');
    if (!contentType || typeof contentType !== 'string') {
      return false;
    }

    const staticTypes = [
      'text/html',
      'text/css',
      'text/javascript',
      'application/javascript',
      'application/json',
      'application/xml',
      'text/xml',
      'text/plain',
      'application/rss+xml',
      'application/atom+xml',
      'image/svg+xml'
    ];

    if (!staticTypes.some(type => contentType.includes(type))) {
      return false;
    }

    return compressionFilter(req, res);
  },
  level: 6,
  threshold: 1024,
  memLevel: 8,
  chunkSize: 16 * 1024,
  windowBits: 15,
  strategy: compression.constants.Z_DEFAULT_STRATEGY,
  info: false
});

/**
 * Development Compression Middleware
 * Light compression for development
 */
export const devCompression = compression({
  filter: compressionFilter,
  level: 1, // Fast compression
  threshold: 4096, // Only compress larger responses
  memLevel: 1, // Minimal memory usage
  chunkSize: 8 * 1024,
  windowBits: 15,
  strategy: compression.constants.Z_DEFAULT_STRATEGY,
  info: true // Log compression info in development
});

/**
 * Production Compression Middleware
 * Optimized compression for production
 */
export const prodCompression = compression({
  filter: compressionFilter,
  level: 6, // Balanced compression
  threshold: 1024, // Compress responses larger than 1KB
  memLevel: 8, // Good memory usage
  chunkSize: 16 * 1024,
  windowBits: 15,
  strategy: compression.constants.Z_DEFAULT_STRATEGY,
  info: false // Don't log in production
});

/**
 * Custom Compression Middleware
 * Allows custom compression configuration
 */
export const createCustomCompression = (options: {
  level?: number;
  threshold?: number;
  memLevel?: number;
  chunkSize?: number;
  windowBits?: number;
  strategy?: number;
  filter?: (req: Request, res: Response) => boolean;
  info?: boolean;
}) => {
  return compression({
    filter: options.filter || compressionFilter,
    level: options.level || 6,
    threshold: options.threshold || 1024,
    memLevel: options.memLevel || 8,
    chunkSize: options.chunkSize || 16 * 1024,
    windowBits: options.windowBits || 15,
    strategy: options.strategy || compression.constants.Z_DEFAULT_STRATEGY,
    info: options.info !== undefined ? options.info : false
  });
};

/**
 * Compression Info Middleware
 * Logs compression statistics
 */
export const compressionInfo = (req: Request, res: Response, next: NextFunction): void => {
  const originalEnd = res.end;
  const originalWrite = res.write;
  
  let bytesWritten = 0;
  let compressedBytes = 0;
  
  res.write = function(chunk: any, encoding?: any): boolean {
    if (chunk) {
      bytesWritten += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk, encoding);
    }
    return originalWrite.call(this, chunk, encoding);
  };
  
  res.end = function(chunk?: any, encoding?: any): Response {
    if (chunk) {
      bytesWritten += Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk, encoding);
    }
    
    const contentEncoding = res.getHeader('content-encoding');
    if (contentEncoding) {
      compressedBytes = parseInt(res.getHeader('content-length') as string) || 0;
      const compressionRatio = ((bytesWritten - compressedBytes) / bytesWritten * 100).toFixed(2);
      
      logger.info(`Compression applied: ${bytesWritten} bytes -> ${compressedBytes} bytes (${compressionRatio}% reduction)`, {
        url: req.url,
        method: req.method,
        originalSize: bytesWritten,
        compressedSize: compressedBytes,
        compressionRatio: `${compressionRatio}%`
      });
    }
    
    return originalEnd.call(this, chunk, encoding);
  };
  
  next();
};

/**
 * Compression Headers Middleware
 * Sets appropriate compression headers
 */
export const compressionHeaders = (req: Request, res: Response, next: NextFunction): void => {
  // Set Vary header to indicate compression varies by Accept-Encoding
  res.setHeader('Vary', 'Accept-Encoding');
  
  // Set cache control for compressed content
  if (req.headers['accept-encoding'] && req.headers['accept-encoding'].includes('gzip')) {
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // 1 year
  }
  
  next();
};
