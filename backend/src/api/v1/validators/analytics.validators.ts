import Joi from 'joi';

export const analyticsValidators = {
  customAnalytics: Joi.object({
    type: Joi.string().valid('users', 'orders', 'revenue', 'restaurants').required(),
    startDate: Joi.date().optional(),
    endDate: Joi.date().optional(),
    filters: Joi.object().optional()
  }),

  getRevenueAnalytics: Joi.object({
    period: Joi.string().valid('daily', 'weekly', 'monthly', 'yearly').default('monthly'),
    startDate: Joi.date().optional(),
    endDate: Joi.date().optional()
  }),

  getUserAnalytics: Joi.object({
    period: Joi.string().valid('daily', 'weekly', 'monthly', 'yearly').default('monthly'),
    startDate: Joi.date().optional(),
    endDate: Joi.date().optional()
  }),

  getRestaurantAnalytics: Joi.object({
    period: Joi.string().valid('daily', 'weekly', 'monthly', 'yearly').default('monthly'),
    startDate: Joi.date().optional(),
    endDate: Joi.date().optional()
  })
};
