import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../../shared/errors';
import { logger } from '../../../infrastructure/monitoring/logger';

// Role hierarchy (higher number = more permissions)
const ROLE_HIERARCHY = {
  'customer': 1,
  'restaurant_owner': 2,
  'delivery_driver': 3,
  'moderator': 4,
  'admin': 5,
  'super_admin': 6
} as const;

type UserRole = keyof typeof ROLE_HIERARCHY;

/**
 * Role-Based Access Control Middleware
 * Requires user to have specific role or higher
 */
export const requireRole = (requiredRole: UserRole) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const userRole = req.user.role as UserRole;
      const userRoleLevel = ROLE_HIERARCHY[userRole] || 0;
      const requiredRoleLevel = ROLE_HIERARCHY[requiredRole];

      if (userRoleLevel < requiredRoleLevel) {
        logger.warn(`Access denied: User ${req.userId} with role ${userRole} attempted to access ${requiredRole} resource`);
        throw new AppError(`Access denied. Required role: ${requiredRole}`, 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Permission-Based Access Control Middleware
 * Requires user to have specific permission
 */
export const requirePermission = (permission: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const userPermissions = req.user.permissions || [];
      
      if (!userPermissions.includes(permission)) {
        logger.warn(`Permission denied: User ${req.userId} attempted to access resource requiring permission: ${permission}`);
        throw new AppError(`Access denied. Required permission: ${permission}`, 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Multiple Permissions Access Control Middleware
 * Requires user to have any of the specified permissions
 */
export const requireAnyPermission = (permissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const userPermissions = req.user.permissions || [];
      const hasPermission = permissions.some(permission => userPermissions.includes(permission));
      
      if (!hasPermission) {
        logger.warn(`Permission denied: User ${req.userId} attempted to access resource requiring any of: ${permissions.join(', ')}`);
        throw new AppError(`Access denied. Required any of: ${permissions.join(', ')}`, 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * All Permissions Access Control Middleware
 * Requires user to have all specified permissions
 */
export const requireAllPermissions = (permissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const userPermissions = req.user.permissions || [];
      const hasAllPermissions = permissions.every(permission => userPermissions.includes(permission));
      
      if (!hasAllPermissions) {
        const missingPermissions = permissions.filter(permission => !userPermissions.includes(permission));
        logger.warn(`Permission denied: User ${req.userId} missing permissions: ${missingPermissions.join(', ')}`);
        throw new AppError(`Access denied. Missing permissions: ${missingPermissions.join(', ')}`, 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Ownership Access Control Middleware
 * Ensures user can only access their own resources
 */
export const requireOwnership = (resourceIdParam: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const resourceId = req.params[resourceIdParam];
      
      if (!resourceId) {
        throw new AppError('Resource ID is required', 400);
      }

      // Allow access if user is admin or super_admin
      if (req.user.role === 'admin' || req.user.role === 'super_admin') {
        next();
        return;
      }

      // Check if user owns the resource
      if (req.user.id !== resourceId) {
        logger.warn(`Ownership denied: User ${req.userId} attempted to access resource ${resourceId}`);
        throw new AppError('Access denied. You can only access your own resources', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Restaurant Ownership Access Control Middleware
 * Ensures restaurant owners can only access their own restaurant resources
 */
export const requireRestaurantOwnership = (restaurantIdParam: string = 'restaurantId') => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const restaurantId = req.params[restaurantIdParam];
      
      if (!restaurantId) {
        throw new AppError('Restaurant ID is required', 400);
      }

      // Allow access if user is admin or super_admin
      if (req.user.role === 'admin' || req.user.role === 'super_admin') {
        next();
        return;
      }

      // For restaurant owners, check if they own the restaurant
      if (req.user.role === 'restaurant_owner') {
        // This would typically involve a database query to check ownership
        // For now, we'll assume the user data includes restaurant ownership info
        const userRestaurants = (req.user as any).restaurants || [];
        
        if (!userRestaurants.includes(restaurantId)) {
          logger.warn(`Restaurant ownership denied: User ${req.userId} attempted to access restaurant ${restaurantId}`);
          throw new AppError('Access denied. You can only access your own restaurant resources', 403);
        }
      } else {
        throw new AppError('Access denied. Restaurant owner role required', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
