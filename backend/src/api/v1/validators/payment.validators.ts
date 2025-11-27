import Joi from 'joi';
import { paginationSchema } from './common.validator';

export const paymentValidators = {
  // Process payment
  processPayment: Joi.object({
    orderId: Joi.number()
      .integer()
      .positive()
      .required()
      .messages({
        'number.base': 'Order ID must be a number',
        'number.integer': 'Order ID must be an integer',
        'number.positive': 'Order ID must be positive',
        'any.required': 'Order ID is required'
      }),
    amount: Joi.number()
      .positive()
      .required()
      .messages({
        'number.base': 'Amount must be a number',
        'number.positive': 'Amount must be positive',
        'any.required': 'Amount is required'
      }),
    paymentMethod: Joi.string()
      .valid('cash', 'card', 'online', 'wallet')
      .required()
      .messages({
        'any.only': 'Payment method must be one of: cash, card, online, wallet',
        'any.required': 'Payment method is required'
      }),
    paymentDetails: Joi.object({
      cardNumber: Joi.string()
        .pattern(/^\d{16}$/)
        .when('paymentMethod', { is: 'card', then: Joi.required() })
        .messages({
          'string.pattern.base': 'Card number must be exactly 16 digits'
        }),
      expiryDate: Joi.string()
        .pattern(/^(0[1-9]|1[0-2])\/\d{2}$/)
        .when('paymentMethod', { is: 'card', then: Joi.required() })
        .messages({
          'string.pattern.base': 'Expiry date must be in MM/YY format'
        }),
      cvv: Joi.string()
        .pattern(/^\d{3,4}$/)
        .when('paymentMethod', { is: 'card', then: Joi.required() })
        .messages({
          'string.pattern.base': 'CVV must be 3 or 4 digits'
        }),
      cardholderName: Joi.string()
        .min(2)
        .max(100)
        .when('paymentMethod', { is: 'card', then: Joi.required() })
        .messages({
          'string.min': 'Cardholder name must be at least 2 characters',
          'string.max': 'Cardholder name cannot exceed 100 characters'
        }),
      walletId: Joi.string()
        .when('paymentMethod', { is: 'wallet', then: Joi.required() })
        .messages({
          'any.required': 'Wallet ID is required for wallet payments'
        }),
      transactionId: Joi.string()
        .when('paymentMethod', { is: 'online', then: Joi.required() })
        .messages({
          'any.required': 'Transaction ID is required for online payments'
        })
    }).optional()
  }),

  // Refund payment
  refundPayment: Joi.object({
    paymentId: Joi.number()
      .integer()
      .positive()
      .required()
      .messages({
        'number.base': 'Payment ID must be a number',
        'number.integer': 'Payment ID must be an integer',
        'number.positive': 'Payment ID must be positive',
        'any.required': 'Payment ID is required'
      }),
    reason: Joi.string()
      .min(5)
      .max(500)
      .required()
      .messages({
        'string.min': 'Refund reason must be at least 5 characters',
        'string.max': 'Refund reason cannot exceed 500 characters',
        'any.required': 'Refund reason is required'
      }),
    amount: Joi.number()
      .positive()
      .optional()
      .messages({
        'number.base': 'Refund amount must be a number',
        'number.positive': 'Refund amount must be positive'
      }),
    refundType: Joi.string()
      .valid('full', 'partial')
      .default('full')
      .messages({
        'any.only': 'Refund type must be either "full" or "partial"'
      })
  }),

  // Get payments
  getPayments: paginationSchema.concat(Joi.object({
    status: Joi.string()
      .valid('pending', 'completed', 'failed', 'refunded', 'cancelled')
      .optional()
      .messages({
        'any.only': 'Status must be one of: pending, completed, failed, refunded, cancelled'
      }),
    orderId: Joi.number()
      .integer()
      .positive()
      .optional()
      .messages({
        'number.base': 'Order ID must be a number',
        'number.integer': 'Order ID must be an integer',
        'number.positive': 'Order ID must be positive'
      }),
    userId: Joi.number()
      .integer()
      .positive()
      .optional()
      .messages({
        'number.base': 'User ID must be a number',
        'number.integer': 'User ID must be an integer',
        'number.positive': 'User ID must be positive'
      }),
    paymentMethod: Joi.string()
      .valid('cash', 'card', 'online', 'wallet')
      .optional()
      .messages({
        'any.only': 'Payment method must be one of: cash, card, online, wallet'
      }),
    startDate: Joi.date().optional(),
    endDate: Joi.date()
      .min(Joi.ref('startDate'))
      .optional()
      .messages({
        'date.min': 'End date must be after start date'
      }),
    minAmount: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Minimum amount cannot be negative'
      }),
    maxAmount: Joi.number()
      .min(0)
      .optional()
      .messages({
        'number.min': 'Maximum amount cannot be negative'
      })
  })),

  // Verify payment
  verifyPayment: Joi.object({
    paymentId: Joi.number()
      .integer()
      .positive()
      .required()
      .messages({
        'number.base': 'Payment ID must be a number',
        'number.integer': 'Payment ID must be an integer',
        'number.positive': 'Payment ID must be positive',
        'any.required': 'Payment ID is required'
      }),
    transactionId: Joi.string()
      .min(1)
      .required()
      .messages({
        'string.min': 'Transaction ID is required',
        'any.required': 'Transaction ID is required'
      })
  }),

  // Add payment method
  addPaymentMethod: Joi.object({
    type: Joi.string()
      .valid('card', 'wallet')
      .required()
      .messages({
        'any.only': 'Payment method type must be either "card" or "wallet"',
        'any.required': 'Payment method type is required'
      }),
    cardDetails: Joi.object({
      cardNumber: Joi.string()
        .pattern(/^\d{16}$/)
        .required()
        .messages({
          'string.pattern.base': 'Card number must be exactly 16 digits',
          'any.required': 'Card number is required'
        }),
      expiryDate: Joi.string()
        .pattern(/^(0[1-9]|1[0-2])\/\d{2}$/)
        .required()
        .messages({
          'string.pattern.base': 'Expiry date must be in MM/YY format',
          'any.required': 'Expiry date is required'
        }),
      cvv: Joi.string()
        .pattern(/^\d{3,4}$/)
        .required()
        .messages({
          'string.pattern.base': 'CVV must be 3 or 4 digits',
          'any.required': 'CVV is required'
        }),
      cardholderName: Joi.string()
        .min(2)
        .max(100)
        .required()
        .messages({
          'string.min': 'Cardholder name must be at least 2 characters',
          'string.max': 'Cardholder name cannot exceed 100 characters',
          'any.required': 'Cardholder name is required'
        })
    }).when('type', { is: 'card', then: Joi.required() }),
    walletDetails: Joi.object({
      walletId: Joi.string()
        .min(1)
        .required()
        .messages({
          'string.min': 'Wallet ID is required',
          'any.required': 'Wallet ID is required'
        })
    }).when('type', { is: 'wallet', then: Joi.required() }),
    isDefault: Joi.boolean().default(false)
  }),

  // Update payment method
  updatePaymentMethod: Joi.object({
    details: Joi.object({
      cardNumber: Joi.string()
        .pattern(/^\d{16}$/)
        .optional()
        .messages({
          'string.pattern.base': 'Card number must be exactly 16 digits'
        }),
      expiryDate: Joi.string()
        .pattern(/^(0[1-9]|1[0-2])\/\d{2}$/)
        .optional()
        .messages({
          'string.pattern.base': 'Expiry date must be in MM/YY format'
        }),
      cvv: Joi.string()
        .pattern(/^\d{3,4}$/)
        .optional()
        .messages({
          'string.pattern.base': 'CVV must be 3 or 4 digits'
        }),
      cardholderName: Joi.string()
        .min(2)
        .max(100)
        .optional()
        .messages({
          'string.min': 'Cardholder name must be at least 2 characters',
          'string.max': 'Cardholder name cannot exceed 100 characters'
        })
    }).optional(),
    isDefault: Joi.boolean().optional()
  }),

  // Process refund
  processRefund: Joi.object({
    payment_id: Joi.number()
      .integer()
      .positive()
      .required()
      .messages({
        'number.base': 'Payment ID must be a number',
        'number.integer': 'Payment ID must be an integer',
        'number.positive': 'Payment ID must be positive',
        'any.required': 'Payment ID is required'
      }),
    amount: Joi.number()
      .positive()
      .optional()
      .messages({
        'number.base': 'Refund amount must be a number',
        'number.positive': 'Refund amount must be positive'
      }),
    reason: Joi.string()
      .min(5)
      .max(500)
      .required()
      .messages({
        'string.min': 'Refund reason must be at least 5 characters',
        'string.max': 'Refund reason cannot exceed 500 characters',
        'any.required': 'Refund reason is required'
      })
  })
};
