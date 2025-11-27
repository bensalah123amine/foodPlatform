import Joi from 'joi';
import { paginationSchema, coordinatesSchema, addressSchema, statusSchema } from './common.validator';

export const restaurantValidators = {
  // Create restaurant
  createRestaurant: Joi.object({
    name: Joi.string()
      .min(2)
      .max(255)
      .required()
      .messages({
        'string.min': 'Restaurant name must be at least 2 characters',
        'string.max': 'Restaurant name cannot exceed 255 characters',
        'any.required': 'Restaurant name is required'
      }),
    description: Joi.string()
      .max(1000)
      .optional()
      .messages({
        'string.max': 'Description cannot exceed 1000 characters'
      }),
    cuisineType: Joi.string()
      .min(2)
      .max(100)
      .required()
      .messages({
        'string.min': 'Cuisine type must be at least 2 characters',
        'string.max': 'Cuisine type cannot exceed 100 characters',
        'any.required': 'Cuisine type is required'
      }),
    phone: Joi.string()
      .pattern(/^\+?[1-9]\d{1,14}$/)
      .required()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number',
        'any.required': 'Phone number is required'
      }),
    email: Joi.string()
      .email()
      .optional()
      .messages({
        'string.email': 'Please provide a valid email address'
      }),
    address: addressSchema.required(),
    coordinates: coordinatesSchema.required(),
    openingHours: Joi.object({
      monday: Joi.object({
        open: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        close: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        isClosed: Joi.boolean().default(false)
      }).optional(),
      tuesday: Joi.object({
        open: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        close: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        isClosed: Joi.boolean().default(false)
      }).optional(),
      wednesday: Joi.object({
        open: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        close: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        isClosed: Joi.boolean().default(false)
      }).optional(),
      thursday: Joi.object({
        open: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        close: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        isClosed: Joi.boolean().default(false)
      }).optional(),
      friday: Joi.object({
        open: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        close: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        isClosed: Joi.boolean().default(false)
      }).optional(),
      saturday: Joi.object({
        open: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        close: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        isClosed: Joi.boolean().default(false)
      }).optional(),
      sunday: Joi.object({
        open: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        close: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
        isClosed: Joi.boolean().default(false)
      }).optional()
    }).optional(),
    deliveryFee: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Delivery fee cannot be negative'
      }),
    minimumOrderAmount: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Minimum order amount cannot be negative'
      }),
    estimatedDeliveryTime: Joi.number()
      .integer()
      .min(5)
      .max(120)
      .optional()
      .messages({
        'number.base': 'Estimated delivery time must be a number',
        'number.integer': 'Estimated delivery time must be an integer',
        'number.min': 'Estimated delivery time must be at least 5 minutes',
        'number.max': 'Estimated delivery time cannot exceed 120 minutes'
      }),
    isActive: Joi.boolean().default(true)
  }),

  // Update restaurant
  updateRestaurant: Joi.object({
    name: Joi.string()
      .min(2)
      .max(255)
      .optional()
      .messages({
        'string.min': 'Restaurant name must be at least 2 characters',
        'string.max': 'Restaurant name cannot exceed 255 characters'
      }),
    description: Joi.string()
      .max(1000)
      .optional()
      .messages({
        'string.max': 'Description cannot exceed 1000 characters'
      }),
    cuisineType: Joi.string()
      .min(2)
      .max(100)
      .optional()
      .messages({
        'string.min': 'Cuisine type must be at least 2 characters',
        'string.max': 'Cuisine type cannot exceed 100 characters'
      }),
    phone: Joi.string()
      .pattern(/^\+?[1-9]\d{1,14}$/)
      .optional()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number'
      }),
    email: Joi.string()
      .email()
      .optional()
      .messages({
        'string.email': 'Please provide a valid email address'
      }),
    address: addressSchema.optional(),
    coordinates: coordinatesSchema.optional(),
    deliveryFee: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Delivery fee cannot be negative'
      }),
    minimumOrderAmount: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Minimum order amount cannot be negative'
      }),
    estimatedDeliveryTime: Joi.number()
      .integer()
      .min(5)
      .max(120)
      .optional()
      .messages({
        'number.base': 'Estimated delivery time must be a number',
        'number.integer': 'Estimated delivery time must be an integer',
        'number.min': 'Estimated delivery time must be at least 5 minutes',
        'number.max': 'Estimated delivery time cannot exceed 120 minutes'
      }),
    isActive: Joi.boolean().optional()
  }).min(1),

  // Get restaurants
  getRestaurants: paginationSchema.concat(Joi.object({
    cuisineType: Joi.string().optional(),
    city: Joi.string().optional(),
    isActive: Joi.boolean().optional(),
    minRating: Joi.number()
      .min(0)
      .max(5)
      .optional()
      .messages({
        'number.min': 'Minimum rating must be at least 0',
        'number.max': 'Minimum rating cannot exceed 5'
      }),
    maxDeliveryFee: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Maximum delivery fee cannot be negative'
      }),
    coordinates: coordinatesSchema.optional(),
    radius: Joi.number()
      .min(0.1)
      .max(50)
      .optional()
      .messages({
        'number.min': 'Search radius must be at least 0.1 km',
        'number.max': 'Search radius cannot exceed 50 km'
      })
  })),

  // Update restaurant status
  updateRestaurantStatus: Joi.object({
    status: Joi.string()
      .valid('active', 'inactive', 'suspended', 'pending')
      .required()
      .messages({
        'any.only': 'Status must be one of: active, inactive, suspended, pending',
        'any.required': 'Status is required'
      }),
    reason: Joi.string()
      .max(500)
      .optional()
      .messages({
        'string.max': 'Reason cannot exceed 500 characters'
      })
  })
};
