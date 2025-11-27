/**
 * Cache Key Constants
 * 
 * This file contains all cache key patterns used throughout the application.
 * Using constants helps prevent typos and makes cache keys consistent.
 */

export const CACHE_KEYS = {
  // User related cache keys
  USER: {
    BY_ID: (id: number) => `user:${id}`,
    BY_EMAIL: (email: string) => `user:email:${email}`,
    BY_PHONE: (phone: string) => `user:phone:${phone}`,
    PROFILE: (id: number) => `user:profile:${id}`,
    ADDRESSES: (id: number) => `user:addresses:${id}`,
    STATS: (id: number) => `user:stats:${id}`,
    SESSION: (token: string) => `user:session:${token}`,
    REFRESH_TOKEN: (token: string) => `user:refresh:${token}`,
    VERIFICATION_TOKEN: (token: string) => `user:verify:${token}`,
    RESET_TOKEN: (token: string) => `user:reset:${token}`,
    OTP: (phone: string) => `user:otp:${phone}`,
  },

  // Restaurant related cache keys
  RESTAURANT: {
    BY_ID: (id: number) => `restaurant:${id}`,
    BY_SLUG: (slug: string) => `restaurant:slug:${slug}`,
    BY_CATEGORY: (categoryId: number, page?: number) => 
      `restaurant:category:${categoryId}${page ? `:page:${page}` : ''}`,
    BY_CITY: (cityId: number, page?: number) => 
      `restaurant:city:${cityId}${page ? `:page:${page}` : ''}`,
    FEATURED: (cityId?: number, page?: number) => 
      `restaurant:featured${cityId ? `:city:${cityId}` : ''}${page ? `:page:${page}` : ''}`,
    SEARCH: (query: string, cityId?: number, page?: number) => 
      `restaurant:search:${query}${cityId ? `:city:${cityId}` : ''}${page ? `:page:${page}` : ''}`,
    STATS: (id: number) => `restaurant:stats:${id}`,
    MENU: (id: number) => `restaurant:menu:${id}`,
    REVIEWS: (id: number, page?: number) => 
      `restaurant:reviews:${id}${page ? `:page:${page}` : ''}`,
  },

  // Menu related cache keys
  MENU: {
    CATEGORIES: (restaurantId: number) => `menu:categories:${restaurantId}`,
    ITEMS: (categoryId: number) => `menu:items:${categoryId}`,
    ITEM_BY_ID: (id: number) => `menu:item:${id}`,
    VARIANTS: (itemId: number) => `menu:variants:${itemId}`,
    ADDONS: (itemId: number) => `menu:addons:${itemId}`,
  },

  // Order related cache keys
  ORDER: {
    BY_ID: (id: number) => `order:${id}`,
    BY_USER: (userId: number, page?: number) => 
      `order:user:${userId}${page ? `:page:${page}` : ''}`,
    BY_RESTAURANT: (restaurantId: number, page?: number) => 
      `order:restaurant:${restaurantId}${page ? `:page:${page}` : ''}`,
    BY_STATUS: (status: string, page?: number) => 
      `order:status:${status}${page ? `:page:${page}` : ''}`,
    TRACKING: (id: number) => `order:tracking:${id}`,
    STATUS_HISTORY: (id: number) => `order:history:${id}`,
  },

  // Payment related cache keys
  PAYMENT: {
    BY_ID: (id: number) => `payment:${id}`,
    BY_ORDER: (orderId: number) => `payment:order:${orderId}`,
    BY_TRANSACTION: (transactionId: string) => `payment:txn:${transactionId}`,
  },

  // Review related cache keys
  REVIEW: {
    BY_ID: (id: number) => `review:${id}`,
    BY_RESTAURANT: (restaurantId: number, page?: number) => 
      `review:restaurant:${restaurantId}${page ? `:page:${page}` : ''}`,
    BY_USER: (userId: number, page?: number) => 
      `review:user:${userId}${page ? `:page:${page}` : ''}`,
    RATING: (restaurantId: number) => `review:rating:${restaurantId}`,
  },

  // Notification related cache keys
  NOTIFICATION: {
    BY_USER: (userId: number, page?: number) => 
      `notification:user:${userId}${page ? `:page:${page}` : ''}`,
    UNREAD_COUNT: (userId: number) => `notification:unread:${userId}`,
  },

  // Analytics related cache keys
  ANALYTICS: {
    DAILY_STATS: (date: string) => `analytics:daily:${date}`,
    WEEKLY_STATS: (week: string) => `analytics:weekly:${week}`,
    MONTHLY_STATS: (month: string) => `analytics:monthly:${month}`,
    USER_ACTIVITY: (userId: number, period: string) => 
      `analytics:user:${userId}:${period}`,
    RESTAURANT_PERFORMANCE: (restaurantId: number, period: string) => 
      `analytics:restaurant:${restaurantId}:${period}`,
  },

  // Promo code related cache keys
  PROMO_CODE: {
    BY_CODE: (code: string) => `promo:code:${code}`,
    BY_RESTAURANT: (restaurantId: number) => `promo:restaurant:${restaurantId}`,
    USAGE_COUNT: (code: string) => `promo:usage:${code}`,
    USER_USAGE: (userId: number, code: string) => `promo:user:${userId}:${code}`,
  },

  // Loyalty related cache keys
  LOYALTY: {
    BALANCE: (userId: number) => `loyalty:balance:${userId}`,
    TRANSACTIONS: (userId: number, page?: number) => 
      `loyalty:transactions:${userId}${page ? `:page:${page}` : ''}`,
  },

  // Session related cache keys
  SESSION: {
    BY_TOKEN: (token: string) => `session:${token}`,
    BY_USER: (userId: number) => `session:user:${userId}`,
    ACTIVE_SESSIONS: (userId: number) => `session:active:${userId}`,
  },

  // Rate limiting cache keys
  RATE_LIMIT: {
    LOGIN: (ip: string) => `rate_limit:login:${ip}`,
    REGISTER: (ip: string) => `rate_limit:register:${ip}`,
    API: (ip: string, endpoint: string) => `rate_limit:api:${ip}:${endpoint}`,
    SMS: (phone: string) => `rate_limit:sms:${phone}`,
    EMAIL: (email: string) => `rate_limit:email:${email}`,
  },

  // File upload cache keys
  UPLOAD: {
    TEMP_FILE: (fileId: string) => `upload:temp:${fileId}`,
    PROCESSING: (fileId: string) => `upload:processing:${fileId}`,
  },

  // System cache keys
  SYSTEM: {
    CONFIG: 'system:config',
    FEATURES: 'system:features',
    MAINTENANCE: 'system:maintenance',
  },
} as const;

/**
 * Cache TTL Constants (in seconds)
 */
export const CACHE_TTL = {
  // Short TTL (5-15 minutes)
  SHORT: 5 * 60, // 5 minutes
  MEDIUM_SHORT: 15 * 60, // 15 minutes

  // Medium TTL (30 minutes - 1 hour)
  MEDIUM: 30 * 60, // 30 minutes
  MEDIUM_LONG: 60 * 60, // 1 hour

  // Long TTL (2-24 hours)
  LONG: 2 * 60 * 60, // 2 hours
  VERY_LONG: 24 * 60 * 60, // 24 hours

  // Specific TTLs
  USER_SESSION: 7 * 24 * 60 * 60, // 7 days
  REFRESH_TOKEN: 30 * 24 * 60 * 60, // 30 days
  VERIFICATION_TOKEN: 24 * 60 * 60, // 24 hours
  RESET_TOKEN: 60 * 60, // 1 hour
  OTP: 5 * 60, // 5 minutes
  RESTAURANT_MENU: 60 * 60, // 1 hour
  RESTAURANT_STATS: 30 * 60, // 30 minutes
  ANALYTICS: 60 * 60, // 1 hour
  RATE_LIMIT: 60 * 60, // 1 hour
} as const;

/**
 * Cache invalidation patterns
 */
export const CACHE_PATTERNS = {
  USER: 'user:*',
  RESTAURANT: 'restaurant:*',
  MENU: 'menu:*',
  ORDER: 'order:*',
  PAYMENT: 'payment:*',
  REVIEW: 'review:*',
  NOTIFICATION: 'notification:*',
  ANALYTICS: 'analytics:*',
  PROMO_CODE: 'promo:*',
  LOYALTY: 'loyalty:*',
  SESSION: 'session:*',
  RATE_LIMIT: 'rate_limit:*',
  UPLOAD: 'upload:*',
} as const;
