/**
 * Status Constants
 * 
 * This file contains all status constants used throughout the application.
 * Using constants helps maintain consistency and makes status management easier.
 */

export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  READY: 'ready',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
} as const;

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
  PARTIALLY_REFUNDED: 'partially_refunded',
} as const;

export const PAYMENT_METHOD = {
  CASH: 'cash',
  CARD: 'card',
  WALLET: 'wallet',
  BANK_TRANSFER: 'bank_transfer',
} as const;

export const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
  PENDING_VERIFICATION: 'pending_verification',
  VERIFIED: 'verified',
} as const;

export const RESTAURANT_STATUS = {
  PENDING_APPROVAL: 'pending_approval',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  REJECTED: 'rejected',
  CLOSED: 'closed',
} as const;

export const MENU_ITEM_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  OUT_OF_STOCK: 'out_of_stock',
  DISCONTINUED: 'discontinued',
} as const;

export const NOTIFICATION_TYPE = {
  ORDER_UPDATE: 'order_update',
  PROMOTION: 'promotion',
  SYSTEM: 'system',
  REVIEW_RESPONSE: 'review_response',
  PAYMENT: 'payment',
  DELIVERY: 'delivery',
  SECURITY: 'security',
  MAINTENANCE: 'maintenance',
} as const;

export const NOTIFICATION_CHANNEL = {
  EMAIL: 'email',
  SMS: 'sms',
  PUSH: 'push',
  IN_APP: 'in_app',
} as const;

export const REVIEW_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  HIDDEN: 'hidden',
} as const;

export const PROMO_CODE_TYPE = {
  PERCENTAGE: 'percentage',
  FIXED_AMOUNT: 'fixed_amount',
} as const;

export const PROMO_CODE_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  EXPIRED: 'expired',
  EXHAUSTED: 'exhausted',
} as const;

export const LOYALTY_TRANSACTION_TYPE = {
  EARNED: 'earned',
  REDEEMED: 'redeemed',
  EXPIRED: 'expired',
  ADJUSTED: 'adjusted',
} as const;

export const FILE_STATUS = {
  UPLOADING: 'uploading',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  DELETED: 'deleted',
} as const;

export const FILE_TYPE = {
  IMAGE: 'image',
  DOCUMENT: 'document',
  VIDEO: 'video',
  AUDIO: 'audio',
  OTHER: 'other',
} as const;

export const AUDIT_ACTION = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  PASSWORD_CHANGE: 'PASSWORD_CHANGE',
  ORDER_STATUS_CHANGE: 'ORDER_STATUS_CHANGE',
  PAYMENT_PROCESS: 'PAYMENT_PROCESS',
  FILE_UPLOAD: 'FILE_UPLOAD',
  ACCESS_DENIED: 'ACCESS_DENIED',
} as const;

export const ANALYTICS_EVENT_TYPE = {
  USER_REGISTERED: 'user_registered',
  USER_LOGIN: 'user_login',
  ORDER_CREATED: 'order_created',
  ORDER_COMPLETED: 'order_completed',
  ITEM_VIEWED: 'item_viewed',
  RESTAURANT_VIEWED: 'restaurant_viewed',
  PAYMENT_SUCCESS: 'payment_success',
  PAYMENT_FAILED: 'payment_failed',
  PROMO_APPLIED: 'promo_applied',
  REVIEW_SUBMITTED: 'review_submitted',
  SEARCH_PERFORMED: 'search_performed',
  FILTER_APPLIED: 'filter_applied',
} as const;

export const QUEUE_STATUS = {
  WAITING: 'waiting',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  FAILED: 'failed',
  DELAYED: 'delayed',
  PAUSED: 'paused',
} as const;

export const CACHE_STATUS = {
  HIT: 'hit',
  MISS: 'miss',
  ERROR: 'error',
} as const;

export type OrderStatus = typeof ORDER_STATUS[keyof typeof ORDER_STATUS];
export type PaymentStatus = typeof PAYMENT_STATUS[keyof typeof PAYMENT_STATUS];
export type PaymentMethod = typeof PAYMENT_METHOD[keyof typeof PAYMENT_METHOD];
export type UserStatus = typeof USER_STATUS[keyof typeof USER_STATUS];
export type RestaurantStatus = typeof RESTAURANT_STATUS[keyof typeof RESTAURANT_STATUS];
export type MenuItemStatus = typeof MENU_ITEM_STATUS[keyof typeof MENU_ITEM_STATUS];
export type NotificationType = typeof NOTIFICATION_TYPE[keyof typeof NOTIFICATION_TYPE];
export type NotificationChannel = typeof NOTIFICATION_CHANNEL[keyof typeof NOTIFICATION_CHANNEL];
export type ReviewStatus = typeof REVIEW_STATUS[keyof typeof REVIEW_STATUS];
export type PromoCodeType = typeof PROMO_CODE_TYPE[keyof typeof PROMO_CODE_TYPE];
export type PromoCodeStatus = typeof PROMO_CODE_STATUS[keyof typeof PROMO_CODE_STATUS];
export type LoyaltyTransactionType = typeof LOYALTY_TRANSACTION_TYPE[keyof typeof LOYALTY_TRANSACTION_TYPE];
export type FileStatus = typeof FILE_STATUS[keyof typeof FILE_STATUS];
export type FileType = typeof FILE_TYPE[keyof typeof FILE_TYPE];
export type AuditAction = typeof AUDIT_ACTION[keyof typeof AUDIT_ACTION];
export type AnalyticsEventType = typeof ANALYTICS_EVENT_TYPE[keyof typeof ANALYTICS_EVENT_TYPE];
export type QueueStatus = typeof QUEUE_STATUS[keyof typeof QUEUE_STATUS];
export type CacheStatus = typeof CACHE_STATUS[keyof typeof CACHE_STATUS];

/**
 * Check if an order can be cancelled
 */
export function canCancelOrder(status: OrderStatus): boolean {
  return status === ORDER_STATUS.PENDING || status === ORDER_STATUS.CONFIRMED;
}

/**
 * Check if an order is completed
 */
export function isOrderCompleted(status: OrderStatus): boolean {
  return status === ORDER_STATUS.DELIVERED;
}

/**
 * Check if an order is active (not completed or cancelled)
 */
export function isOrderActive(status: OrderStatus): boolean {
  return !isOrderCompleted(status) && status !== ORDER_STATUS.CANCELLED && status !== ORDER_STATUS.REFUNDED;
}

/**
 * Check if a payment is successful
 */
export function isPaymentSuccessful(status: PaymentStatus): boolean {
  return status === PAYMENT_STATUS.COMPLETED;
}

/**
 * Check if a payment is pending
 */
export function isPaymentPending(status: PaymentStatus): boolean {
  return status === PAYMENT_STATUS.PENDING || status === PAYMENT_STATUS.PROCESSING;
}

/**
 * Check if a payment can be refunded
 */
export function canRefundPayment(status: PaymentStatus): boolean {
  return status === PAYMENT_STATUS.COMPLETED;
}

/**
 * Check if a user is active
 */
export function isUserActive(status: UserStatus): boolean {
  return status === USER_STATUS.ACTIVE;
}

/**
 * Check if a restaurant is active
 */
export function isRestaurantActive(status: RestaurantStatus): boolean {
  return status === RESTAURANT_STATUS.ACTIVE;
}

/**
 * Check if a menu item is available
 */
export function isMenuItemAvailable(status: MenuItemStatus): boolean {
  return status === MENU_ITEM_STATUS.ACTIVE;
}

/**
 * Check if a promo code is active
 */
export function isPromoCodeActive(status: PromoCodeStatus): boolean {
  return status === PROMO_CODE_STATUS.ACTIVE;
}
