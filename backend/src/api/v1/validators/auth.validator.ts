import Joi from 'joi';

// Common schemas for reuse
export const emailSchema = Joi.string()
  .email({ tlds: { allow: false } })
  .required()
  .messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required'
  });

export const passwordSchema = Joi.string()
  .min(8)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
  .required()
  .messages({
    'string.min': 'Password must be at least 8 characters long',
    'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character (@$!%*?&)',
    'any.required': 'Password is required'
  });

export const phoneSchema = Joi.string()
  .pattern(/^\+?[1-9]\d{1,14}$/)
  .required()
  .messages({
    'string.pattern.base': 'Please provide a valid phone number',
    'any.required': 'Phone number is required'
  });

export const authValidator = {
  // Registration schema
  registerSchema: Joi.object({
    email: emailSchema.optional(),
    phone: phoneSchema,
    password: passwordSchema,
    full_name: Joi.string()
      .min(2)
      .max(255)
      .required()
      .messages({
        'string.min': 'Full name must be at least 2 characters long',
        'string.max': 'Full name cannot exceed 255 characters',
        'any.required': 'Full name is required'
      }),
    country_code: Joi.string()
      .length(3)
      .required()
      .messages({
        'string.length': 'Country code must be exactly 3 characters',
        'any.required': 'Country code is required'
      }),
    city_id: Joi.number()
      .integer()
      .positive()
      .optional()
      .messages({
        'number.base': 'City ID must be a number',
        'number.integer': 'City ID must be an integer',
        'number.positive': 'City ID must be positive'
      }),
    date_of_birth: Joi.date()
      .max('now')
      .optional()
      .messages({
        'date.max': 'Date of birth cannot be in the future'
      }),
  }).or('email', 'phone'),

  // Login schema
  loginSchema: Joi.object({
    email: Joi.string().allow('').optional(),
    phone: Joi.string().allow('').optional(),
    password: Joi.string().required().messages({
      'any.required': 'Password is required'
    }),
  }).or('email', 'phone').messages({
    'object.missing': 'Either email or phone is required'
  }),

  // Refresh token schema
  refreshTokenSchema: Joi.object({
    refresh_token: Joi.string()
      .required()
      .messages({
        'any.required': 'Refresh token is required'
      }),
  }),

  // Forgot password schema
  forgotPasswordSchema: Joi.object({
    email: Joi.string().email().optional(),
    phone: phoneSchema.optional(),
  }).or('email', 'phone'),

  // Reset password schema
  resetPasswordSchema: Joi.object({
    token: Joi.string()
      .required()
      .messages({
        'any.required': 'Reset token is required'
      }),
    password: passwordSchema,
  }),

  // Email verification schema
  verifyEmailSchema: Joi.object({
    token: Joi.string()
      .required()
      .messages({
        'any.required': 'Verification token is required'
      }),
  }),

  // Phone verification schema
  verifyPhoneSchema: Joi.object({
    phone: phoneSchema,
    otp: Joi.string()
      .length(6)
      .pattern(/^\d{6}$/)
      .required()
      .messages({
        'string.length': 'OTP must be exactly 6 digits',
        'string.pattern.base': 'OTP must contain only numbers',
        'any.required': 'OTP is required'
      }),
  }),

  // Resend OTP schema
  resendOtpSchema: Joi.object({
    phone: phoneSchema,
  }),

  // Change password schema
  changePasswordSchema: Joi.object({
    current_password: Joi.string()
      .required()
      .messages({
        'any.required': 'Current password is required'
      }),
    new_password: passwordSchema,
  }),

  // Update profile schema
  updateProfileSchema: Joi.object({
    full_name: Joi.string()
      .min(2)
      .max(255)
      .optional()
      .messages({
        'string.min': 'Full name must be at least 2 characters long',
        'string.max': 'Full name cannot exceed 255 characters'
      }),
    email: Joi.string().email().optional(),
    phone: phoneSchema.optional(),
    country_code: Joi.string()
      .length(3)
      .optional()
      .messages({
        'string.length': 'Country code must be exactly 3 characters'
      }),
    city_id: Joi.number()
      .integer()
      .positive()
      .optional()
      .messages({
        'number.base': 'City ID must be a number',
        'number.integer': 'City ID must be an integer',
        'number.positive': 'City ID must be positive'
      }),
    date_of_birth: Joi.date()
      .max('now')
      .optional()
      .messages({
        'date.max': 'Date of birth cannot be in the future'
      }),
  }).min(1),

  // Update user status schema
  updateUserStatusSchema: Joi.object({
    is_active: Joi.boolean()
      .required()
      .messages({
        'any.required': 'User status is required'
      }),
  }),
};


