// Export all validators
export { authValidator, emailSchema, passwordSchema, phoneSchema } from './auth.validator';
export { userValidators } from './user.validators';
export { restaurantValidators } from './restaurants.validators';
export { menuValidators } from './menu.validators';
export { orderValidators } from './order.validators';
export { paymentValidators } from './payment.validators';
export { promoCodeValidators } from './promo-code.validators';
export { reviewValidators } from './review.validators';
export { notificationValidators } from './notification.validators';
export { analyticsValidators } from './analytics.validators';

// Export common validators
export {
  commonValidators,
  idSchema,
  optionalIdSchema,
  paginationSchema,
  dateRangeSchema,
  searchSchema,
  statusSchema,
  coordinatesSchema,
  addressSchema,
  fileUploadSchema,
  commonQuerySchema
} from './common.validator';
