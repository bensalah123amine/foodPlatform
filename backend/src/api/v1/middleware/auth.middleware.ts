import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../../../shared/errors';
import { logger } from '../../../infrastructure/monitoring/logger';

// Extend Request interface to include user data
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      user?: {
        id: string;
        email: string;
        role: string;
        permissions: string[];
      };
    }
  }
}

/**
 * JWT Authentication Middleware
 * Verifies JWT token and adds user data to request
 */
export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Access token is required', 401);
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    if (!token) {
      throw new AppError('Access token is required', 401);
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      logger.error('JWT_SECRET is not configured');
      throw new AppError('Authentication configuration error', 500);
    }

    const decoded = jwt.verify(token, jwtSecret) as any;
    
    // Add user data to request
    req.userId = decoded.userId;
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      permissions: decoded.permissions || []
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid token', 401));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new AppError('Token expired', 401));
    } else {
      next(error);
    }
  }
};

/**
 * Optional Authentication Middleware
 * Verifies JWT token if present, but doesn't require it
 */
export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided, continue without authentication
      next();
      return;
    }

    const token = authHeader.substring(7);
    
    if (!token) {
      next();
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      logger.error('JWT_SECRET is not configured');
      next();
      return;
    }

    const decoded = jwt.verify(token, jwtSecret) as any;
    
    // Add user data to request if token is valid
    req.userId = decoded.userId;
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      permissions: decoded.permissions || []
    };

    next();
  } catch (error) {
    // If token is invalid, continue without authentication
    logger.warn('Optional auth failed:', error);
    next();
  }
};

/**
 * Required Authentication Middleware
 * Ensures user is authenticated, throws error if not
 */
export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.userId || !req.user) {
    throw new AppError('Authentication required', 401);
  }
  next();
};

/**
 * Role-based Authorization Middleware
 * Ensures user has the required role
 */
export const requireRole = (requiredRole: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    if (req.user.role !== requiredRole) {
      throw new AppError('Insufficient permissions', 403);
    }

    next();
  };
};

// Alias for backward compatibility
export const authMiddleware = authenticate;