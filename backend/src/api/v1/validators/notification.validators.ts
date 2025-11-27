import Joi from 'joi';

export const notificationValidators = {
  createNotification: Joi.object({
    title: Joi.string().required(),
    message: Joi.string().required(),
    type: Joi.string().valid('info', 'warning', 'error', 'success').default('info'),
    userId: Joi.number().optional(),
    restaurantId: Joi.number().optional(),
    orderId: Joi.number().optional()
  }),

  updateNotification: Joi.object({
    title: Joi.string().optional(),
    message: Joi.string().optional(),
    type: Joi.string().valid('info', 'warning', 'error', 'success').optional(),
    isRead: Joi.boolean().optional()
  }),

  getNotifications: Joi.object({
    page: Joi.number().min(1).default(1),
    limit: Joi.number().min(1).max(100).default(10),
    type: Joi.string().valid('info', 'warning', 'error', 'success').optional(),
    isRead: Joi.boolean().optional()
  }),

  updatePreferences: Joi.object({
    preferences: Joi.object({
      email: Joi.boolean().default(true),
      sms: Joi.boolean().default(true),
      push: Joi.boolean().default(true),
      order_updates: Joi.boolean().default(true),
      promotions: Joi.boolean().default(true),
      restaurant_updates: Joi.boolean().default(true)
    }).required()
  })
};
