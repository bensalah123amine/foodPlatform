import Joi from 'joi';

// Common validation schemas for reuse across the application

// ID validation schema
export const idSchema = Joi.number()
  .integer()
  .positive()
  .required()
  .messages({
    'number.base': 'ID must be a number',
    'number.integer': 'ID must be an integer',
    'number.positive': 'ID must be positive',
    'any.required': 'ID is required'
  });

// Optional ID validation schema
export const optionalIdSchema = Joi.number()
  .integer()
  .positive()
  .optional()
  .messages({
    'number.base': 'ID must be a number',
    'number.integer': 'ID must be an integer',
    'number.positive': 'ID must be positive'
  });

// Pagination schema
export const paginationSchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .messages({
      'number.base': 'Page must be a number',
      'number.integer': 'Page must be an integer',
      'number.min': 'Page must be at least 1'
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(10)
    .messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100'
    }),
  sortBy: Joi.string()
    .optional()
    .messages({
      'string.base': 'Sort field must be a string'
    }),
  sortOrder: Joi.string()
    .valid('asc', 'desc')
    .default('desc')
    .messages({
      'any.only': 'Sort order must be either "asc" or "desc"'
    })
});

// Date range schema
export const dateRangeSchema = Joi.object({
  startDate: Joi.date()
    .optional()
    .messages({
      'date.base': 'Start date must be a valid date'
    }),
  endDate: Joi.date()
    .min(Joi.ref('startDate'))
    .optional()
    .messages({
      'date.base': 'End date must be a valid date',
      'date.min': 'End date must be after start date'
    })
});

// Search schema
export const searchSchema = Joi.object({
  search: Joi.string()
    .min(1)
    .max(255)
    .optional()
    .messages({
      'string.min': 'Search term must be at least 1 character',
      'string.max': 'Search term cannot exceed 255 characters'
    }),
  filters: Joi.object()
    .optional()
    .messages({
      'object.base': 'Filters must be an object'
    })
});

// Status schema
export const statusSchema = Joi.string()
  .valid('active', 'inactive', 'pending', 'suspended', 'cancelled')
  .optional()
  .messages({
    'any.only': 'Status must be one of: active, inactive, pending, suspended, cancelled'
  });

// Coordinates schema
export const coordinatesSchema = Joi.object({
  latitude: Joi.number()
    .min(-90)
    .max(90)
    .required()
    .messages({
      'number.base': 'Latitude must be a number',
      'number.min': 'Latitude must be between -90 and 90',
      'number.max': 'Latitude must be between -90 and 90',
      'any.required': 'Latitude is required'
    }),
  longitude: Joi.number()
    .min(-180)
    .max(180)
    .required()
    .messages({
      'number.base': 'Longitude must be a number',
      'number.min': 'Longitude must be between -180 and 180',
      'number.max': 'Longitude must be between -180 and 180',
      'any.required': 'Longitude is required'
    })
});

// Address schema
export const addressSchema = Joi.object({
  street: Joi.string()
    .min(1)
    .max(255)
    .required()
    .messages({
      'string.min': 'Street address is required',
      'string.max': 'Street address cannot exceed 255 characters',
      'any.required': 'Street address is required'
    }),
  city: Joi.string()
    .min(1)
    .max(100)
    .required()
    .messages({
      'string.min': 'City is required',
      'string.max': 'City name cannot exceed 100 characters',
      'any.required': 'City is required'
    }),
  postalCode: Joi.string()
    .min(1)
    .max(20)
    .optional()
    .messages({
      'string.min': 'Postal code must be at least 1 character',
      'string.max': 'Postal code cannot exceed 20 characters'
    }),
  latitude: Joi.number()
    .min(-90)
    .max(90)
    .optional()
    .messages({
      'number.base': 'Latitude must be a number',
      'number.min': 'Latitude must be between -90 and 90',
      'number.max': 'Latitude must be between -90 and 90'
    }),
  longitude: Joi.number()
    .min(-180)
    .max(180)
    .optional()
    .messages({
      'number.base': 'Longitude must be a number',
      'number.min': 'Longitude must be between -180 and 180',
      'number.max': 'Longitude must be between -180 and 180'
    })
});

// File upload schema
export const fileUploadSchema = Joi.object({
  fieldname: Joi.string().required(),
  originalname: Joi.string().required(),
  encoding: Joi.string().required(),
  mimetype: Joi.string().required(),
  size: Joi.number().max(5 * 1024 * 1024).required(), // 5MB max
  buffer: Joi.binary().required()
});

// Common query parameters schema
export const commonQuerySchema = paginationSchema.concat(searchSchema).concat(dateRangeSchema);

// Export all common validators
export const commonValidators = {
  idSchema,
  optionalIdSchema,
  paginationSchema,
  dateRangeSchema,
  searchSchema,
  statusSchema,
  coordinatesSchema,
  addressSchema,
  fileUploadSchema,
  commonQuerySchema
};
