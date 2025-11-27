import Joi from 'joi';
import { paginationSchema, addressSchema } from './common.validator';

export const orderValidators = {
  // Create order
  createOrder: Joi.object({
    restaurant_id: Joi.number()
      .integer()
      .positive()
      .required()
      .messages({
        'number.base': 'Restaurant ID must be a number',
        'number.integer': 'Restaurant ID must be an integer',
        'number.positive': 'Restaurant ID must be positive',
        'any.required': 'Restaurant ID is required'
      }),
    items: Joi.array()
      .items(
        Joi.object({
          menu_item_id: Joi.number()
            .integer()
            .positive()
            .required()
            .messages({
              'number.base': 'Menu item ID must be a number',
              'number.integer': 'Menu item ID must be an integer',
              'number.positive': 'Menu item ID must be positive',
              'any.required': 'Menu item ID is required'
            }),
          quantity: Joi.number()
            .integer()
            .min(1)
            .max(20)
            .required()
            .messages({
              'number.base': 'Quantity must be a number',
              'number.integer': 'Quantity must be an integer',
              'number.min': 'Quantity must be at least 1',
              'number.max': 'Quantity cannot exceed 20',
              'any.required': 'Quantity is required'
            }),
          special_instructions: Joi.string()
            .max(500)
            .optional()
            .allow(null, '')
            .messages({
              'string.max': 'Special instructions cannot exceed 500 characters'
            })
        })
      )
      .min(1)
      .max(50)
      .required()
      .messages({
        'array.min': 'Order must contain at least 1 item',
        'array.max': 'Order cannot contain more than 50 items',
        'any.required': 'Order items are required'
      }),
    delivery_address: Joi.string()
      .min(3)
      .max(500)
      .required()
      .messages({
        'string.min': 'Delivery address must be at least 3 characters',
        'string.max': 'Delivery address cannot exceed 500 characters',
        'any.required': 'Delivery address is required'
      }),
    payment_method: Joi.string()
      .valid('cash', 'card', 'online', 'wallet')
      .required()
      .messages({
        'any.only': 'Payment method must be one of: cash, card, online, wallet',
        'any.required': 'Payment method is required'
      }),
    special_instructions: Joi.string()
      .max(500)
      .optional()
      .allow(null, '')
      .messages({
        'string.max': 'Special instructions cannot exceed 500 characters'
      })
  }),

  // Update order status
  updateOrderStatus: Joi.object({
    status: Joi.string()
      .valid('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled')
      .required()
      .messages({
        'any.only': 'Status must be one of: pending, confirmed, preparing, ready, out_for_delivery, delivered, cancelled',
        'any.required': 'Status is required'
      }),
    notes: Joi.string()
      .max(500)
      .optional()
      .messages({
        'string.max': 'Notes cannot exceed 500 characters'
      }),
    estimatedDeliveryTime: Joi.date()
      .min('now')
      .optional()
      .messages({
        'date.min': 'Estimated delivery time cannot be in the past'
      })
  }),

  // Get orders
  getOrders: paginationSchema.concat(Joi.object({
    status: Joi.string()
      .valid('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled')
      .optional()
      .messages({
        'any.only': 'Status must be one of: pending, confirmed, preparing, ready, out_for_delivery, delivered, cancelled'
      }),
    restaurantId: Joi.number()
      .integer()
      .positive()
      .optional()
      .messages({
        'number.base': 'Restaurant ID must be a number',
        'number.integer': 'Restaurant ID must be an integer',
        'number.positive': 'Restaurant ID must be positive'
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
    startDate: Joi.date().optional(),
    endDate: Joi.date()
      .min(Joi.ref('startDate'))
      .optional()
      .messages({
        'date.min': 'End date must be after start date'
      }),
    paymentMethod: Joi.string()
      .valid('cash', 'card', 'online', 'wallet')
      .optional()
      .messages({
        'any.only': 'Payment method must be one of: cash, card, online, wallet'
      })
  })),

  // Cancel order
  cancelOrder: Joi.object({
    reason: Joi.string()
      .min(5)
      .max(500)
      .required()
      .messages({
        'string.min': 'Cancellation reason must be at least 5 characters',
        'string.max': 'Cancellation reason cannot exceed 500 characters',
        'any.required': 'Cancellation reason is required'
      })
  }),

  // Rate order
  rateOrder: Joi.object({
    rating: Joi.number()
      .integer()
      .min(1)
      .max(5)
      .required()
      .messages({
        'number.base': 'Rating must be a number',
        'number.integer': 'Rating must be an integer',
        'number.min': 'Rating must be at least 1',
        'number.max': 'Rating cannot exceed 5',
        'any.required': 'Rating is required'
      }),
    comment: Joi.string()
      .max(1000)
      .optional()
      .messages({
        'string.max': 'Comment cannot exceed 1000 characters'
      }),
    foodRating: Joi.number()
      .integer()
      .min(1)
      .max(5)
      .optional()
      .messages({
        'number.base': 'Food rating must be a number',
        'number.integer': 'Food rating must be an integer',
        'number.min': 'Food rating must be at least 1',
        'number.max': 'Food rating cannot exceed 5'
      }),
    deliveryRating: Joi.number()
      .integer()
      .min(1)
      .max(5)
      .optional()
      .messages({
        'number.base': 'Delivery rating must be a number',
        'number.integer': 'Delivery rating must be an integer',
        'number.min': 'Delivery rating must be at least 1',
        'number.max': 'Delivery rating cannot exceed 5'
      })
  }),

  // Order feedback
  orderFeedback: Joi.object({
    feedback: Joi.string()
      .min(10)
      .max(1000)
      .required()
      .messages({
        'string.min': 'Feedback must be at least 10 characters',
        'string.max': 'Feedback cannot exceed 1000 characters',
        'any.required': 'Feedback is required'
      }),
    rating: Joi.number()
      .integer()
      .min(1)
      .max(5)
      .required()
      .messages({
        'number.base': 'Rating must be a number',
        'number.integer': 'Rating must be an integer',
        'number.min': 'Rating must be at least 1',
        'number.max': 'Rating cannot exceed 5',
        'any.required': 'Rating is required'
      })
  })
};
