import Joi from 'joi';

export const reviewValidators = {
  createReview: Joi.object({
    restaurantId: Joi.number().required(),
    orderId: Joi.number().required(),
    rating: Joi.number().min(1).max(5).required(),
    comment: Joi.string().max(500).optional(),
    foodRating: Joi.number().min(1).max(5).optional(),
    serviceRating: Joi.number().min(1).max(5).optional(),
    deliveryRating: Joi.number().min(1).max(5).optional()
  }),

  updateReview: Joi.object({
    rating: Joi.number().min(1).max(5).optional(),
    comment: Joi.string().max(500).optional(),
    foodRating: Joi.number().min(1).max(5).optional(),
    serviceRating: Joi.number().min(1).max(5).optional(),
    deliveryRating: Joi.number().min(1).max(5).optional()
  }),

  getReviews: Joi.object({
    page: Joi.number().min(1).default(1),
    limit: Joi.number().min(1).max(100).default(10),
    restaurantId: Joi.number().optional(),
    userId: Joi.number().optional(),
    rating: Joi.number().min(1).max(5).optional()
  }),

  reportReview: Joi.object({
    reason: Joi.string()
      .valid('inappropriate', 'spam', 'fake', 'offensive', 'other')
      .required()
      .messages({
        'any.only': 'Reason must be one of: inappropriate, spam, fake, offensive, other',
        'any.required': 'Reason is required'
      }),
    description: Joi.string()
      .min(10)
      .max(500)
      .required()
      .messages({
        'string.min': 'Description must be at least 10 characters',
        'string.max': 'Description cannot exceed 500 characters',
        'any.required': 'Description is required'
      })
  })
};
