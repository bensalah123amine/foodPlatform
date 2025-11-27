import Joi from 'joi';

export const promoCodeValidators = {
  createPromoCode: Joi.object({
    code: Joi.string().required(),
    description: Joi.string().required(),
    discountType: Joi.string().valid('percentage', 'fixed').required(),
    discountValue: Joi.number().min(0).required(),
    minOrderAmount: Joi.number().min(0).optional(),
    maxDiscountAmount: Joi.number().min(0).optional(),
    usageLimit: Joi.number().min(1).optional(),
    validFrom: Joi.date().required(),
    validUntil: Joi.date().required(),
    isActive: Joi.boolean().default(true)
  }),

  updatePromoCode: Joi.object({
    code: Joi.string().optional(),
    description: Joi.string().optional(),
    discountType: Joi.string().valid('percentage', 'fixed').optional(),
    discountValue: Joi.number().min(0).optional(),
    minOrderAmount: Joi.number().min(0).optional(),
    maxDiscountAmount: Joi.number().min(0).optional(),
    usageLimit: Joi.number().min(1).optional(),
    validFrom: Joi.date().optional(),
    validUntil: Joi.date().optional(),
    isActive: Joi.boolean().optional()
  }),

  getPromoCodes: Joi.object({
    page: Joi.number().min(1).default(1),
    limit: Joi.number().min(1).max(100).default(10),
    isActive: Joi.boolean().optional()
  }),

  validatePromoCode: Joi.object({
    code: Joi.string().required(),
    orderAmount: Joi.number().min(0).required()
  })
};
