import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ValidationError } from '../../../shared/errors';
import { logger } from '../../../infrastructure/monitoring/logger';

/**
 * Request Body Validation Middleware
 * Validates request body against Joi schema
 */
export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { error, value } = schema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
        allowUnknown: false
      });
      
      if (error) {
        const errorMessage = error.details.map(detail => detail.message).join(', ');
        logger.warn(`Validation error for ${req.method} ${req.url}:`, errorMessage);
        throw new ValidationError(errorMessage);
      }
      
      // Replace req.body with validated and sanitized data
      req.body = value;
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Query Parameters Validation Middleware
 * Validates query parameters against Joi schema
 */
export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { error, value } = schema.validate(req.query, {
        abortEarly: false,
        stripUnknown: true,
        allowUnknown: false
      });
      
      if (error) {
        const errorMessage = error.details.map(detail => detail.message).join(', ');
        logger.warn(`Query validation error for ${req.method} ${req.url}:`, errorMessage);
        throw new ValidationError(errorMessage);
      }
      
      // Replace req.query with validated and sanitized data
      req.query = value;
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * URL Parameters Validation Middleware
 * Validates URL parameters against Joi schema
 */
export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { error, value } = schema.validate(req.params, {
        abortEarly: false,
        stripUnknown: true,
        allowUnknown: false
      });
      
      if (error) {
        const errorMessage = error.details.map(detail => detail.message).join(', ');
        logger.warn(`Params validation error for ${req.method} ${req.url}:`, errorMessage);
        throw new ValidationError(errorMessage);
      }
      
      // Replace req.params with validated and sanitized data
      req.params = value;
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Headers Validation Middleware
 * Validates request headers against Joi schema
 */
export const validateHeaders = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const { error, value } = schema.validate(req.headers, {
        abortEarly: false,
        stripUnknown: true,
        allowUnknown: true // Headers often have unknown fields
      });
      
      if (error) {
        const errorMessage = error.details.map(detail => detail.message).join(', ');
        logger.warn(`Headers validation error for ${req.method} ${req.url}:`, errorMessage);
        throw new ValidationError(errorMessage);
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Combined Validation Middleware
 * Validates multiple parts of the request at once
 */
export const validateAll = (schemas: {
  body?: Joi.ObjectSchema;
  query?: Joi.ObjectSchema;
  params?: Joi.ObjectSchema;
  headers?: Joi.ObjectSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const errors: string[] = [];
      
      // Validate body
      if (schemas.body) {
        const { error, value } = schemas.body.validate(req.body, {
          abortEarly: false,
          stripUnknown: true,
          allowUnknown: false
        });
        
        if (error) {
          errors.push(...error.details.map(detail => `Body: ${detail.message}`));
        } else {
          req.body = value;
        }
      }
      
      // Validate query
      if (schemas.query) {
        const { error, value } = schemas.query.validate(req.query, {
          abortEarly: false,
          stripUnknown: true,
          allowUnknown: false
        });
        
        if (error) {
          errors.push(...error.details.map(detail => `Query: ${detail.message}`));
        } else {
          req.query = value;
        }
      }
      
      // Validate params
      if (schemas.params) {
        const { error, value } = schemas.params.validate(req.params, {
          abortEarly: false,
          stripUnknown: true,
          allowUnknown: false
        });
        
        if (error) {
          errors.push(...error.details.map(detail => `Params: ${detail.message}`));
        } else {
          req.params = value;
        }
      }
      
      // Validate headers
      if (schemas.headers) {
        const { error } = schemas.headers.validate(req.headers, {
          abortEarly: false,
          stripUnknown: true,
          allowUnknown: true
        });
        
        if (error) {
          errors.push(...error.details.map(detail => `Headers: ${detail.message}`));
        }
      }
      
      if (errors.length > 0) {
        const errorMessage = errors.join(', ');
        logger.warn(`Combined validation error for ${req.method} ${req.url}:`, errorMessage);
        throw new ValidationError(errorMessage);
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Custom Validation Middleware
 * Allows custom validation logic
 */
export const customValidation = (validator: (req: Request) => Promise<void> | void) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await validator(req);
      next();
    } catch (error) {
      next(error);
    }
  };
};

// Alias for backward compatibility
export const validate = validateRequest;


