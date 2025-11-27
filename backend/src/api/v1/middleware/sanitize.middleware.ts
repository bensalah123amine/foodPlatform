import { Request, Response, NextFunction } from 'express';
import DOMPurify from 'isomorphic-dompurify';
import validator from 'validator';
import { logger } from '../../../infrastructure/monitoring/logger';

/**
 * Input Sanitization Middleware
 * Sanitizes request body, query, and params
 */
export const sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Sanitize request body
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body);
    }

    // Sanitize query parameters
    if (req.query && typeof req.query === 'object') {
      req.query = sanitizeObject(req.query);
    }

    // Sanitize URL parameters
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeObject(req.params);
    }

    next();
  } catch (error) {
    logger.error('Sanitization error:', error);
    next(error);
  }
};

/**
 * Recursively sanitize object properties
 */
const sanitizeObject = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }

  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }

  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }

  return obj;
};

/**
 * Sanitize string input
 */
const sanitizeString = (input: string): string => {
  if (typeof input !== 'string') {
    return input;
  }

  // Remove HTML tags and scripts
  let sanitized = DOMPurify.sanitize(input, { 
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: []
  });

  // Escape HTML entities
  sanitized = validator.escape(sanitized);

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '');

  // Trim whitespace
  sanitized = sanitized.trim();

  return sanitized;
};

/**
 * Email Sanitization Middleware
 * Specifically sanitizes email fields
 */
export const sanitizeEmail = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const emailFields = ['email', 'contactEmail', 'businessEmail'];
    
    emailFields.forEach(field => {
      if (req.body && req.body[field]) {
        req.body[field] = validator.normalizeEmail(req.body[field], {
          gmail_remove_dots: false,
          gmail_remove_subaddress: false,
          outlookdotcom_remove_subaddress: false,
          yahoo_remove_subaddress: false,
          icloud_remove_subaddress: false
        });
      }
    });

    next();
  } catch (error) {
    logger.error('Email sanitization error:', error);
    next(error);
  }
};

/**
 * Phone Number Sanitization Middleware
 * Sanitizes phone number fields
 */
export const sanitizePhone = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const phoneFields = ['phone', 'phoneNumber', 'contactPhone', 'mobile'];
    
    phoneFields.forEach(field => {
      if (req.body && req.body[field]) {
        // Remove all non-digit characters except + at the beginning
        req.body[field] = req.body[field].replace(/[^\d+]/g, '');
        
        // Ensure it starts with + if it's an international number
        if (req.body[field].length > 10 && !req.body[field].startsWith('+')) {
          req.body[field] = '+' + req.body[field];
        }
      }
    });

    next();
  } catch (error) {
    logger.error('Phone sanitization error:', error);
    next(error);
  }
};

/**
 * URL Sanitization Middleware
 * Sanitizes URL fields
 */
export const sanitizeUrl = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const urlFields = ['website', 'url', 'imageUrl', 'logoUrl', 'bannerUrl'];
    
    urlFields.forEach(field => {
      if (req.body && req.body[field]) {
        // Validate and sanitize URL
        if (validator.isURL(req.body[field], { 
          protocols: ['http', 'https'],
          require_protocol: true 
        })) {
          req.body[field] = validator.escape(req.body[field]);
        } else {
          // If invalid URL, remove the field
          delete req.body[field];
        }
      }
    });

    next();
  } catch (error) {
    logger.error('URL sanitization error:', error);
    next(error);
  }
};

/**
 * Password Sanitization Middleware
 * Sanitizes password fields
 */
export const sanitizePassword = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const passwordFields = ['password', 'newPassword', 'confirmPassword', 'currentPassword'];
    
    passwordFields.forEach(field => {
      if (req.body && req.body[field]) {
        // Remove whitespace and limit length
        req.body[field] = req.body[field].trim().substring(0, 128);
        
        // Remove null bytes
        req.body[field] = req.body[field].replace(/\0/g, '');
      }
    });

    next();
  } catch (error) {
    logger.error('Password sanitization error:', error);
    next(error);
  }
};

/**
 * Text Field Sanitization Middleware
 * Sanitizes text fields (names, descriptions, etc.)
 */
export const sanitizeText = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const textFields = [
      'name', 'firstName', 'lastName', 'restaurantName', 'dishName',
      'description', 'bio', 'address', 'city', 'state', 'country',
      'title', 'content', 'message', 'comment', 'review'
    ];
    
    textFields.forEach(field => {
      if (req.body && req.body[field]) {
        req.body[field] = sanitizeString(req.body[field]);
        
        // Limit length for text fields
        if (field === 'description' || field === 'bio' || field === 'content') {
          req.body[field] = req.body[field].substring(0, 5000);
        } else if (field === 'name' || field === 'title') {
          req.body[field] = req.body[field].substring(0, 100);
        } else {
          req.body[field] = req.body[field].substring(0, 255);
        }
      }
    });

    next();
  } catch (error) {
    logger.error('Text sanitization error:', error);
    next(error);
  }
};

/**
 * Numeric Field Sanitization Middleware
 * Sanitizes numeric fields
 */
export const sanitizeNumeric = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const numericFields = [
      'price', 'rating', 'quantity', 'discount', 'tax',
      'latitude', 'longitude', 'zipCode', 'age'
    ];
    
    numericFields.forEach(field => {
      if (req.body && req.body[field] !== undefined) {
        const value = req.body[field];
        
        if (typeof value === 'string') {
          // Remove non-numeric characters except decimal point and minus sign
          const cleaned = value.replace(/[^\d.-]/g, '');
          
          if (validator.isNumeric(cleaned, { no_symbols: false })) {
            req.body[field] = parseFloat(cleaned);
          } else {
            delete req.body[field];
          }
        } else if (typeof value === 'number') {
          // Ensure it's a valid number
          if (!isFinite(value)) {
            delete req.body[field];
          }
        }
      }
    });

    next();
  } catch (error) {
    logger.error('Numeric sanitization error:', error);
    next(error);
  }
};

/**
 * Complete Sanitization Middleware
 * Applies all sanitization rules
 */
export const sanitizeAll = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Apply all sanitization functions
    sanitizeInput(req, res, () => {
      sanitizeEmail(req, res, () => {
        sanitizePhone(req, res, () => {
          sanitizeUrl(req, res, () => {
            sanitizePassword(req, res, () => {
              sanitizeText(req, res, () => {
                sanitizeNumeric(req, res, next);
              });
            });
          });
        });
      });
    });
  } catch (error) {
    logger.error('Complete sanitization error:', error);
    next(error);
  }
};

/**
 * Custom Field Sanitization Middleware
 * Allows custom sanitization for specific fields
 */
export const sanitizeCustomFields = (fieldConfig: {
  [fieldName: string]: {
    type: 'string' | 'email' | 'phone' | 'url' | 'numeric' | 'password';
    maxLength?: number;
    required?: boolean;
  }
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      Object.keys(fieldConfig).forEach(fieldName => {
        const config = fieldConfig[fieldName];
        const value = req.body && req.body[fieldName];

        if (value !== undefined) {
          let sanitizedValue = value;

          switch (config.type) {
            case 'string':
              sanitizedValue = sanitizeString(value);
              break;
            case 'email':
              sanitizedValue = validator.normalizeEmail(value);
              break;
            case 'phone':
              sanitizedValue = value.replace(/[^\d+]/g, '');
              break;
            case 'url':
              if (validator.isURL(value)) {
                sanitizedValue = validator.escape(value);
              } else {
                delete req.body[fieldName];
                return;
              }
              break;
            case 'numeric':
              if (validator.isNumeric(value.toString())) {
                sanitizedValue = parseFloat(value);
              } else {
                delete req.body[fieldName];
                return;
              }
              break;
            case 'password':
              sanitizedValue = value.trim().substring(0, 128).replace(/\0/g, '');
              break;
          }

          if (config.maxLength && typeof sanitizedValue === 'string') {
            sanitizedValue = sanitizedValue.substring(0, config.maxLength);
          }

          req.body[fieldName] = sanitizedValue;
        } else if (config.required) {
          // Remove field if it's required but not provided
          delete req.body[fieldName];
        }
      });

      next();
    } catch (error) {
      logger.error('Custom field sanitization error:', error);
      next(error);
    }
  };
};
