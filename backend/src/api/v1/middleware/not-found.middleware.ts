import { Request, Response, NextFunction } from 'express';
import { logger } from '@/infrastructure/monitoring/logger';

export const notFoundHandler = (req: Request, res: Response, next: NextFunction): void => {
  const error = new Error(`Route ${req.originalUrl} not found`);
  logger.warn('Route not found', {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });
  
  res.status(404).json({
    success: false,
    message: 'Route not found',
    error: {
      method: req.method,
      url: req.originalUrl,
    },
  });
};





