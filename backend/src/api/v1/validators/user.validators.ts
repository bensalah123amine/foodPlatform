import Joi from 'joi';
import { paginationSchema, addressSchema, statusSchema } from './common.validator';

export const userValidators = {
  // User registration
  register: Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      }),
    phone: Joi.string()
      .pattern(/^\+?[1-9]\d{1,14}$/)
      .required()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number',
        'any.required': 'Phone number is required'
      }),
    password: Joi.string()
      .min(8)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character',
        'any.required': 'Password is required'
      }),
    fullName: Joi.string()
      .min(2)
      .max(100)
      .required()
      .messages({
        'string.min': 'Full name must be at least 2 characters',
        'string.max': 'Full name cannot exceed 100 characters',
        'any.required': 'Full name is required'
      })
  }),

  // User login
  login: Joi.object({
    email: Joi.string()
      .email()
      .optional()
      .messages({
        'string.email': 'Please provide a valid email address'
      }),
    phone: Joi.string()
      .pattern(/^\+?[1-9]\d{1,14}$/)
      .optional()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number'
      }),
    password: Joi.string()
      .required()
      .messages({
        'any.required': 'Password is required'
      })
  }).or('email', 'phone'),

  // Forgot password
  forgotPassword: Joi.object({
    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Please provide a valid email address',
        'any.required': 'Email is required'
      })
  }),

  // Reset password
  resetPassword: Joi.object({
    token: Joi.string()
      .required()
      .messages({
        'any.required': 'Reset token is required'
      }),
    password: Joi.string()
      .min(8)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character',
        'any.required': 'Password is required'
      })
  }),

  // Update user profile
  updateProfile: Joi.object({
    fullName: Joi.string()
      .min(2)
      .max(100)
      .optional()
      .messages({
        'string.min': 'Full name must be at least 2 characters',
        'string.max': 'Full name cannot exceed 100 characters'
      }),
    email: Joi.string()
      .email()
      .optional()
      .messages({
        'string.email': 'Please provide a valid email address'
      }),
    phone: Joi.string()
      .pattern(/^\+?[1-9]\d{1,14}$/)
      .optional()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number'
      }),
    address: addressSchema.optional(),
    preferences: Joi.object({
      notifications: Joi.boolean().optional(),
      language: Joi.string()
        .valid('en', 'ar', 'fr')
        .optional()
        .messages({
          'any.only': 'Language must be one of: en, ar, fr'
        }),
      currency: Joi.string()
        .length(3)
        .optional()
        .messages({
          'string.length': 'Currency code must be exactly 3 characters'
        })
    }).optional()
  }).min(1),

  // Change password
  changePassword: Joi.object({
    currentPassword: Joi.string()
      .required()
      .messages({
        'any.required': 'Current password is required'
      }),
    newPassword: Joi.string()
      .min(8)
      .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .required()
      .messages({
        'string.min': 'Password must be at least 8 characters',
        'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character',
        'any.required': 'New password is required'
      })
  }),

  // Create address
  createAddress: Joi.object({
    type: Joi.string()
      .valid('home', 'work', 'other')
      .default('home')
      .messages({
        'any.only': 'Address type must be one of: home, work, other'
      }),
    isDefault: Joi.boolean().default(false),
    address: addressSchema
  }),

  // Update user profile (legacy)
  updateUser: Joi.object({
    fullName: Joi.string()
      .min(2)
      .max(100)
      .optional()
      .messages({
        'string.min': 'Full name must be at least 2 characters',
        'string.max': 'Full name cannot exceed 100 characters'
      }),
    email: Joi.string()
      .email()
      .optional()
      .messages({
        'string.email': 'Please provide a valid email address'
      }),
    phone: Joi.string()
      .pattern(/^\+?[1-9]\d{1,14}$/)
      .optional()
      .messages({
        'string.pattern.base': 'Please provide a valid phone number'
      }),
    address: addressSchema.optional(),
    preferences: Joi.object({
      notifications: Joi.boolean().optional(),
      language: Joi.string()
        .valid('en', 'ar', 'fr')
        .optional()
        .messages({
          'any.only': 'Language must be one of: en, ar, fr'
        }),
      currency: Joi.string()
        .length(3)
        .optional()
        .messages({
          'string.length': 'Currency code must be exactly 3 characters'
        })
    }).optional()
  }).min(1),

  // Get users with filters
  getUsers: paginationSchema.concat(Joi.object({
    role: Joi.string()
      .valid('user', 'restaurant_owner', 'admin')
      .optional()
      .messages({
        'any.only': 'Role must be one of: user, restaurant_owner, admin'
      }),
    status: statusSchema,
    search: Joi.string()
      .min(1)
      .max(255)
      .optional()
      .messages({
        'string.min': 'Search term must be at least 1 character',
        'string.max': 'Search term cannot exceed 255 characters'
      }),
    cityId: Joi.number()
      .integer()
      .positive()
      .optional()
      .messages({
        'number.base': 'City ID must be a number',
        'number.integer': 'City ID must be an integer',
        'number.positive': 'City ID must be positive'
      })
  })),

  // Update user status
  updateUserStatus: Joi.object({
    status: Joi.string()
      .valid('active', 'inactive', 'suspended')
      .required()
      .messages({
        'any.only': 'Status must be one of: active, inactive, suspended',
        'any.required': 'Status is required'
      }),
    reason: Joi.string()
      .max(500)
      .optional()
      .messages({
        'string.max': 'Reason cannot exceed 500 characters'
      })
  }),

  // Update user role
  updateUserRole: Joi.object({
    role: Joi.string()
      .valid('user', 'restaurant_owner', 'admin')
      .required()
      .messages({
        'any.only': 'Role must be one of: user, restaurant_owner, admin',
        'any.required': 'Role is required'
      })
  }),

  // Add user address
  addAddress: Joi.object({
    type: Joi.string()
      .valid('home', 'work', 'other')
      .default('home')
      .messages({
        'any.only': 'Address type must be one of: home, work, other'
      }),
    isDefault: Joi.boolean().default(false),
    address: addressSchema
  }),

  // Update user address
  updateAddress: Joi.object({
    type: Joi.string()
      .valid('home', 'work', 'other')
      .optional()
      .messages({
        'any.only': 'Address type must be one of: home, work, other'
      }),
    isDefault: Joi.boolean().optional(),
    address: addressSchema.optional()
  }).min(1),

  // Delete user address
  deleteAddress: Joi.object({
    addressId: Joi.number()
      .integer()
      .positive()
      .required()
      .messages({
        'number.base': 'Address ID must be a number',
        'number.integer': 'Address ID must be an integer',
        'number.positive': 'Address ID must be positive',
        'any.required': 'Address ID is required'
      })
  })
};
