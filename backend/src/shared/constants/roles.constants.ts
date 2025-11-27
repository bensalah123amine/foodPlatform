/**
 * User Roles and Permissions Constants
 * 
 * This file contains all user roles and their associated permissions.
 * Using constants helps maintain consistency and makes authorization easier.
 */

export const USER_ROLES = {
  CUSTOMER: 'customer',
  RESTAURANT_OWNER: 'restaurant_owner',
  DELIVERY_DRIVER: 'delivery_driver',
  MODERATOR: 'moderator',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
} as const;

export const PERMISSIONS = {
  // User Management
  USER_CREATE: 'user:create',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',
  USER_LIST: 'user:list',
  USER_ACTIVATE: 'user:activate',
  USER_DEACTIVATE: 'user:deactivate',

  // Restaurant Management
  RESTAURANT_CREATE: 'restaurant:create',
  RESTAURANT_READ: 'restaurant:read',
  RESTAURANT_UPDATE: 'restaurant:update',
  RESTAURANT_DELETE: 'restaurant:delete',
  RESTAURANT_LIST: 'restaurant:list',
  RESTAURANT_APPROVE: 'restaurant:approve',
  RESTAURANT_REJECT: 'restaurant:reject',
  RESTAURANT_SUSPEND: 'restaurant:suspend',
  RESTAURANT_ACTIVATE: 'restaurant:activate',

  // Menu Management
  MENU_CREATE: 'menu:create',
  MENU_READ: 'menu:read',
  MENU_UPDATE: 'menu:update',
  MENU_DELETE: 'menu:delete',
  MENU_LIST: 'menu:list',
  MENU_CATEGORY_CREATE: 'menu:category:create',
  MENU_CATEGORY_UPDATE: 'menu:category:update',
  MENU_CATEGORY_DELETE: 'menu:category:delete',

  // Order Management
  ORDER_CREATE: 'order:create',
  ORDER_READ: 'order:read',
  ORDER_UPDATE: 'order:update',
  ORDER_DELETE: 'order:delete',
  ORDER_LIST: 'order:list',
  ORDER_CANCEL: 'order:cancel',
  ORDER_STATUS_UPDATE: 'order:status:update',
  ORDER_ASSIGN_DRIVER: 'order:assign:driver',

  // Payment Management
  PAYMENT_CREATE: 'payment:create',
  PAYMENT_READ: 'payment:read',
  PAYMENT_UPDATE: 'payment:update',
  PAYMENT_DELETE: 'payment:delete',
  PAYMENT_LIST: 'payment:list',
  PAYMENT_REFUND: 'payment:refund',
  PAYMENT_VERIFY: 'payment:verify',

  // Review Management
  REVIEW_CREATE: 'review:create',
  REVIEW_READ: 'review:read',
  REVIEW_UPDATE: 'review:update',
  REVIEW_DELETE: 'review:delete',
  REVIEW_LIST: 'review:list',
  REVIEW_RESPOND: 'review:respond',

  // Notification Management
  NOTIFICATION_CREATE: 'notification:create',
  NOTIFICATION_READ: 'notification:read',
  NOTIFICATION_UPDATE: 'notification:update',
  NOTIFICATION_DELETE: 'notification:delete',
  NOTIFICATION_LIST: 'notification:list',
  NOTIFICATION_SEND: 'notification:send',

  // Analytics
  ANALYTICS_READ: 'analytics:read',
  ANALYTICS_EXPORT: 'analytics:export',
  ANALYTICS_DASHBOARD: 'analytics:dashboard',

  // System Management
  SYSTEM_CONFIG: 'system:config',
  SYSTEM_LOGS: 'system:logs',
  SYSTEM_MAINTENANCE: 'system:maintenance',
  SYSTEM_BACKUP: 'system:backup',
  SYSTEM_RESTORE: 'system:restore',

  // Promo Code Management
  PROMO_CODE_CREATE: 'promo_code:create',
  PROMO_CODE_READ: 'promo_code:read',
  PROMO_CODE_UPDATE: 'promo_code:update',
  PROMO_CODE_DELETE: 'promo_code:delete',
  PROMO_CODE_LIST: 'promo_code:list',

  // Loyalty Management
  LOYALTY_READ: 'loyalty:read',
  LOYALTY_UPDATE: 'loyalty:update',
  LOYALTY_TRANSACTIONS: 'loyalty:transactions',

  // File Management
  FILE_UPLOAD: 'file:upload',
  FILE_DOWNLOAD: 'file:download',
  FILE_DELETE: 'file:delete',
  FILE_LIST: 'file:list',
} as const;

export const ROLE_PERMISSIONS = {
  [USER_ROLES.CUSTOMER]: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.RESTAURANT_READ,
    PERMISSIONS.RESTAURANT_LIST,
    PERMISSIONS.MENU_READ,
    PERMISSIONS.MENU_LIST,
    PERMISSIONS.ORDER_CREATE,
    PERMISSIONS.ORDER_READ,
    PERMISSIONS.ORDER_LIST,
    PERMISSIONS.ORDER_CANCEL,
    PERMISSIONS.PAYMENT_CREATE,
    PERMISSIONS.PAYMENT_READ,
    PERMISSIONS.PAYMENT_LIST,
    PERMISSIONS.REVIEW_CREATE,
    PERMISSIONS.REVIEW_READ,
    PERMISSIONS.REVIEW_UPDATE,
    PERMISSIONS.REVIEW_DELETE,
    PERMISSIONS.REVIEW_LIST,
    PERMISSIONS.NOTIFICATION_READ,
    PERMISSIONS.NOTIFICATION_LIST,
    PERMISSIONS.LOYALTY_READ,
    PERMISSIONS.LOYALTY_TRANSACTIONS,
    PERMISSIONS.FILE_UPLOAD,
  ],

  [USER_ROLES.RESTAURANT_OWNER]: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.RESTAURANT_READ,
    PERMISSIONS.RESTAURANT_UPDATE,
    PERMISSIONS.MENU_CREATE,
    PERMISSIONS.MENU_READ,
    PERMISSIONS.MENU_UPDATE,
    PERMISSIONS.MENU_DELETE,
    PERMISSIONS.MENU_LIST,
    PERMISSIONS.MENU_CATEGORY_CREATE,
    PERMISSIONS.MENU_CATEGORY_UPDATE,
    PERMISSIONS.MENU_CATEGORY_DELETE,
    PERMISSIONS.ORDER_READ,
    PERMISSIONS.ORDER_LIST,
    PERMISSIONS.ORDER_STATUS_UPDATE,
    PERMISSIONS.PAYMENT_READ,
    PERMISSIONS.PAYMENT_LIST,
    PERMISSIONS.REVIEW_READ,
    PERMISSIONS.REVIEW_LIST,
    PERMISSIONS.REVIEW_RESPOND,
    PERMISSIONS.NOTIFICATION_READ,
    PERMISSIONS.NOTIFICATION_LIST,
    PERMISSIONS.ANALYTICS_READ,
    PERMISSIONS.ANALYTICS_DASHBOARD,
    PERMISSIONS.PROMO_CODE_CREATE,
    PERMISSIONS.PROMO_CODE_READ,
    PERMISSIONS.PROMO_CODE_UPDATE,
    PERMISSIONS.PROMO_CODE_DELETE,
    PERMISSIONS.PROMO_CODE_LIST,
    PERMISSIONS.FILE_UPLOAD,
    PERMISSIONS.FILE_DOWNLOAD,
    PERMISSIONS.FILE_DELETE,
    PERMISSIONS.FILE_LIST,
  ],

  [USER_ROLES.DELIVERY_DRIVER]: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.ORDER_READ,
    PERMISSIONS.ORDER_LIST,
    PERMISSIONS.ORDER_STATUS_UPDATE,
    PERMISSIONS.NOTIFICATION_READ,
    PERMISSIONS.NOTIFICATION_LIST,
    PERMISSIONS.FILE_UPLOAD,
  ],

  [USER_ROLES.MODERATOR]: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_LIST,
    PERMISSIONS.USER_ACTIVATE,
    PERMISSIONS.USER_DEACTIVATE,
    PERMISSIONS.RESTAURANT_READ,
    PERMISSIONS.RESTAURANT_LIST,
    PERMISSIONS.RESTAURANT_APPROVE,
    PERMISSIONS.RESTAURANT_REJECT,
    PERMISSIONS.RESTAURANT_SUSPEND,
    PERMISSIONS.RESTAURANT_ACTIVATE,
    PERMISSIONS.MENU_READ,
    PERMISSIONS.MENU_LIST,
    PERMISSIONS.ORDER_READ,
    PERMISSIONS.ORDER_LIST,
    PERMISSIONS.PAYMENT_READ,
    PERMISSIONS.PAYMENT_LIST,
    PERMISSIONS.REVIEW_READ,
    PERMISSIONS.REVIEW_LIST,
    PERMISSIONS.REVIEW_DELETE,
    PERMISSIONS.NOTIFICATION_READ,
    PERMISSIONS.NOTIFICATION_LIST,
    PERMISSIONS.ANALYTICS_READ,
    PERMISSIONS.ANALYTICS_DASHBOARD,
    PERMISSIONS.PROMO_CODE_READ,
    PERMISSIONS.PROMO_CODE_LIST,
    PERMISSIONS.FILE_READ,
    PERMISSIONS.FILE_LIST,
  ],

  [USER_ROLES.ADMIN]: [
    ...Object.values(PERMISSIONS),
  ],

  [USER_ROLES.SUPER_ADMIN]: [
    ...Object.values(PERMISSIONS),
  ],
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];
export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  const rolePermissions = ROLE_PERMISSIONS[role] || [];
  return rolePermissions.includes(permission);
}

/**
 * Get all permissions for a role
 */
export function getRolePermissions(role: UserRole): Permission[] {
  return ROLE_PERMISSIONS[role] || [];
}

/**
 * Check if a role is admin or super admin
 */
export function isAdminRole(role: UserRole): boolean {
  return role === USER_ROLES.ADMIN || role === USER_ROLES.SUPER_ADMIN;
}

/**
 * Check if a role is restaurant owner or admin
 */
export function isRestaurantOwnerOrAdmin(role: UserRole): boolean {
  return role === USER_ROLES.RESTAURANT_OWNER || isAdminRole(role);
}

/**
 * Check if a role is delivery driver or admin
 */
export function isDeliveryDriverOrAdmin(role: UserRole): boolean {
  return role === USER_ROLES.DELIVERY_DRIVER || isAdminRole(role);
}
