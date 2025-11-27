// Authentication Middleware
export {
  authenticate,
  optionalAuth,
  requireAuth
} from './auth.middleware';

// Role-Based Access Control Middleware
export {
  requireRole,
  requirePermission,
  requireAnyPermission,
  requireAllPermissions,
  requireOwnership,
  requireRestaurantOwnership
} from './rbac.middleware';

// Rate Limiting Middleware
export {
  generalLimiter,
  authLimiter,
  apiLimiter,
  strictLimiter,
  uploadLimiter,
  searchLimiter,
  createCustomLimiter
} from './rate-limit.middleware';

// Validation Middleware
export {
  validateRequest,
  validateQuery,
  validateParams,
  validateHeaders,
  validateAll,
  customValidation
} from './validate.middleware';

// File Upload Middleware
export {
  uploadSingle,
  uploadMultiple,
  uploadFields,
  uploadProfileImage,
  uploadRestaurantImage,
  uploadMenuImage,
  uploadFoodImage,
  uploadFoodImages,
  uploadToMemory,
  createCustomUpload
} from './upload.middleware';

// Input Sanitization Middleware
export {
  sanitizeInput,
  sanitizeEmail,
  sanitizePhone,
  sanitizeUrl,
  sanitizePassword,
  sanitizeText,
  sanitizeNumeric,
  sanitizeAll,
  sanitizeCustomFields
} from './sanitize.middleware';

// Error Handling Middleware
export {
  asyncHandler,
  errorHandler
} from './error.middleware';

// Request Logging Middleware
export {
  requestLogger
} from './logger.middleware';

// Security Headers Middleware
export {
  securityHeaders
} from './security.middleware';

// CORS Middleware
export {
  corsHandler,
  corsDev,
  corsProd,
  corsApi,
  corsAdmin,
  corsMobile,
  createCustomCors,
  corsErrorHandler,
  corsPreflight
} from './cors.middleware';

// Compression Middleware
export {
  compressionHandler,
  highCompression,
  fastCompression,
  apiCompression,
  staticCompression,
  devCompression,
  prodCompression,
  createCustomCompression,
  compressionInfo,
  compressionHeaders
} from './compression.middleware';
