import Joi from 'joi';
import { paginationSchema, statusSchema } from './common.validator';

export const menuValidators = {
  // Create menu item
  createMenuItem: Joi.object({
    restaurantId: Joi.number()
      .integer()
      .positive()
      .required()
      .messages({
        'number.base': 'Restaurant ID must be a number',
        'number.integer': 'Restaurant ID must be an integer',
        'number.positive': 'Restaurant ID must be positive',
        'any.required': 'Restaurant ID is required'
      }),
    name: Joi.string()
      .min(2)
      .max(255)
      .required()
      .messages({
        'string.min': 'Menu item name must be at least 2 characters',
        'string.max': 'Menu item name cannot exceed 255 characters',
        'any.required': 'Menu item name is required'
      }),
    description: Joi.string()
      .max(1000)
      .optional()
      .messages({
        'string.max': 'Description cannot exceed 1000 characters'
      }),
    price: Joi.number()
      .positive()
      .required()
      .messages({
        'number.base': 'Price must be a number',
        'number.positive': 'Price must be positive',
        'any.required': 'Price is required'
      }),
    category: Joi.string()
      .min(2)
      .max(100)
      .required()
      .messages({
        'string.min': 'Category must be at least 2 characters',
        'string.max': 'Category cannot exceed 100 characters',
        'any.required': 'Category is required'
      }),
    ingredients: Joi.array()
      .items(Joi.string().min(1).max(100))
      .optional()
      .messages({
        'array.base': 'Ingredients must be an array',
        'string.min': 'Each ingredient must be at least 1 character',
        'string.max': 'Each ingredient cannot exceed 100 characters'
      }),
    allergens: Joi.array()
      .items(Joi.string().valid('nuts', 'dairy', 'gluten', 'soy', 'eggs', 'fish', 'shellfish'))
      .optional()
      .messages({
        'array.base': 'Allergens must be an array',
        'any.only': 'Allergen must be one of: nuts, dairy, gluten, soy, eggs, fish, shellfish'
      }),
    preparationTime: Joi.number()
      .integer()
      .min(1)
      .max(60)
      .optional()
      .messages({
        'number.base': 'Preparation time must be a number',
        'number.integer': 'Preparation time must be an integer',
        'number.min': 'Preparation time must be at least 1 minute',
        'number.max': 'Preparation time cannot exceed 60 minutes'
      }),
    calories: Joi.number()
      .integer()
      .min(0)
      .optional()
      .messages({
        'number.base': 'Calories must be a number',
        'number.integer': 'Calories must be an integer',
        'number.min': 'Calories cannot be negative'
      }),
    isVegetarian: Joi.boolean().default(false),
    isVegan: Joi.boolean().default(false),
    isSpicy: Joi.boolean().default(false),
    isAvailable: Joi.boolean().default(true),
    imageUrl: Joi.string()
      .uri()
      .optional()
      .messages({
        'string.uri': 'Image URL must be a valid URI'
      })
  }),

  // Update menu item
  updateMenuItem: Joi.object({
    name: Joi.string()
      .min(2)
      .max(255)
      .optional()
      .messages({
        'string.min': 'Menu item name must be at least 2 characters',
        'string.max': 'Menu item name cannot exceed 255 characters'
      }),
    description: Joi.string()
      .max(1000)
      .optional()
      .messages({
        'string.max': 'Description cannot exceed 1000 characters'
      }),
    price: Joi.number()
      .positive()
      .optional()
      .messages({
        'number.base': 'Price must be a number',
        'number.positive': 'Price must be positive'
      }),
    category: Joi.string()
      .min(2)
      .max(100)
      .optional()
      .messages({
        'string.min': 'Category must be at least 2 characters',
        'string.max': 'Category cannot exceed 100 characters'
      }),
    ingredients: Joi.array()
      .items(Joi.string().min(1).max(100))
      .optional()
      .messages({
        'array.base': 'Ingredients must be an array',
        'string.min': 'Each ingredient must be at least 1 character',
        'string.max': 'Each ingredient cannot exceed 100 characters'
      }),
    allergens: Joi.array()
      .items(Joi.string().valid('nuts', 'dairy', 'gluten', 'soy', 'eggs', 'fish', 'shellfish'))
      .optional()
      .messages({
        'array.base': 'Allergens must be an array',
        'any.only': 'Allergen must be one of: nuts, dairy, gluten, soy, eggs, fish, shellfish'
      }),
    preparationTime: Joi.number()
      .integer()
      .min(1)
      .max(60)
      .optional()
      .messages({
        'number.base': 'Preparation time must be a number',
        'number.integer': 'Preparation time must be an integer',
        'number.min': 'Preparation time must be at least 1 minute',
        'number.max': 'Preparation time cannot exceed 60 minutes'
      }),
    calories: Joi.number()
      .integer()
      .min(0)
      .optional()
      .messages({
        'number.base': 'Calories must be a number',
        'number.integer': 'Calories must be an integer',
        'number.min': 'Calories cannot be negative'
      }),
    isVegetarian: Joi.boolean().optional(),
    isVegan: Joi.boolean().optional(),
    isSpicy: Joi.boolean().optional(),
    isAvailable: Joi.boolean().optional(),
    imageUrl: Joi.string()
      .uri()
      .optional()
      .messages({
        'string.uri': 'Image URL must be a valid URI'
      })
  }).min(1),

  // Get menu items
  getMenuItems: paginationSchema.concat(Joi.object({
    restaurantId: Joi.number()
      .integer()
      .positive()
      .optional()
      .messages({
        'number.base': 'Restaurant ID must be a number',
        'number.integer': 'Restaurant ID must be an integer',
        'number.positive': 'Restaurant ID must be positive'
      }),
    category: Joi.string().optional(),
    isAvailable: Joi.boolean().optional(),
    isVegetarian: Joi.boolean().optional(),
    isVegan: Joi.boolean().optional(),
    isSpicy: Joi.boolean().optional(),
    minPrice: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Minimum price cannot be negative'
      }),
    maxPrice: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Maximum price cannot be negative'
      }),
    search: Joi.string()
      .min(1)
      .max(255)
      .optional()
      .messages({
        'string.min': 'Search term must be at least 1 character',
        'string.max': 'Search term cannot exceed 255 characters'
      })
  })),

  // Update menu item availability
  updateMenuItemAvailability: Joi.object({
    isAvailable: Joi.boolean()
      .required()
      .messages({
        'any.required': 'Availability status is required'
      })
  })
};
