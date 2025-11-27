import { Request, Response, NextFunction } from 'express';
import { logger } from '@/infrastructure/monitoring/logger';

export const maintenanceMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // Check if maintenance mode is enabled via environment variable
  const maintenanceMode = process.env.MAINTENANCE_MODE === 'true';
  
  if (maintenanceMode) {
    logger.info('Maintenance mode active - blocking request', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
    });
    
    res.status(503).json({
      success: false,
      message: 'Service temporarily unavailable for maintenance',
      maintenance: true,
      estimatedRestoreTime: process.env.MAINTENANCE_ESTIMATED_RESTORE_TIME || 'Unknown',
    });
    return;
  }
  
  next();
};





