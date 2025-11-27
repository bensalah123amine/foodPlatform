import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

export const config = {
  // Application Configuration
  app: {
    name: process.env.APP_NAME || 'Food Platform API',
    version: process.env.APP_VERSION || '1.0.0',
    port: parseInt(process.env.PORT || '3000'),
    env: process.env.NODE_ENV || 'development',
    url: process.env.APP_URL || 'http://localhost:3000',
    apiPrefix: process.env.API_PREFIX || '/api/v1',
    cors: {
      origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
      credentials: process.env.CORS_CREDENTIALS === 'true',
    },
    rateLimit: {
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
      max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
    },
    maintenance: {
      enabled: process.env.MAINTENANCE_MODE === 'true',
      message: process.env.MAINTENANCE_MESSAGE || 'System is under maintenance',
    },
  },

  // Database Configuration
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    name: process.env.DB_NAME || 'food_platform',
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    ssl: process.env.DB_SSL === 'true',
    maxConnections: parseInt(process.env.DB_MAX_CONNECTIONS || '20'),
    connectionTimeoutMs: parseInt(process.env.DB_CONNECTION_TIMEOUT_MS || '5000'),
    pool: {
      min: parseInt(process.env.DB_POOL_MIN || '2'),
      max: parseInt(process.env.DB_POOL_MAX || '10'),
      acquireTimeoutMillis: parseInt(process.env.DB_POOL_ACQUIRE_TIMEOUT_MS || '60000'),
      createTimeoutMillis: parseInt(process.env.DB_POOL_CREATE_TIMEOUT_MS || '30000'),
      destroyTimeoutMillis: parseInt(process.env.DB_POOL_DESTROY_TIMEOUT_MS || '5000'),
      idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT_MS || '30000'),
      reapIntervalMillis: parseInt(process.env.DB_POOL_REAP_INTERVAL_MS || '1000'),
      createRetryIntervalMillis: parseInt(process.env.DB_POOL_CREATE_RETRY_INTERVAL_MS || '200'),
    },
  },

  // Redis Configuration
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0'),
    keyPrefix: process.env.REDIS_KEY_PREFIX || 'food_platform:',
    retryDelayOnFailover: parseInt(process.env.REDIS_RETRY_DELAY_ON_FAILOVER || '100'),
    maxRetriesPerRequest: parseInt(process.env.REDIS_MAX_RETRIES_PER_REQUEST || '3'),
    lazyConnect: process.env.REDIS_LAZY_CONNECT === 'true',
  },

  // JWT Configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    issuer: process.env.JWT_ISSUER || 'food-platform',
    audience: process.env.JWT_AUDIENCE || 'food-platform-users',
  },

  // Email Configuration
  email: {
    provider: process.env.EMAIL_PROVIDER || 'sendgrid',
    apiKey: process.env.EMAIL_API_KEY,
    fromEmail: process.env.EMAIL_FROM || 'noreply@foodplatform.com',
    fromName: process.env.EMAIL_FROM_NAME || 'Food Platform',
    templates: {
      welcome: process.env.EMAIL_TEMPLATE_WELCOME || 'welcome',
      verification: process.env.EMAIL_TEMPLATE_VERIFICATION || 'verification',
      resetPassword: process.env.EMAIL_TEMPLATE_RESET_PASSWORD || 'reset-password',
      orderConfirmation: process.env.EMAIL_TEMPLATE_ORDER_CONFIRMATION || 'order-confirmation',
      orderUpdate: process.env.EMAIL_TEMPLATE_ORDER_UPDATE || 'order-update',
    },
  },

  // SMS Configuration
  sms: {
    provider: process.env.SMS_PROVIDER || 'twilio',
    apiKey: process.env.SMS_API_KEY,
    apiSecret: process.env.SMS_API_SECRET,
    fromNumber: process.env.SMS_FROM_NUMBER,
    templates: {
      otp: process.env.SMS_TEMPLATE_OTP || 'Your OTP code is: {code}',
      orderUpdate: process.env.SMS_TEMPLATE_ORDER_UPDATE || 'Your order #{orderId} status: {status}',
    },
  },

  // Storage Configuration
  storage: {
    provider: process.env.STORAGE_PROVIDER || 'local',
    local: {
      uploadPath: process.env.STORAGE_LOCAL_UPLOAD_PATH || 'uploads',
      maxFileSize: parseInt(process.env.STORAGE_LOCAL_MAX_FILE_SIZE || '10485760'), // 10MB
      allowedTypes: process.env.STORAGE_LOCAL_ALLOWED_TYPES?.split(',') || ['image/jpeg', 'image/png', 'image/gif'],
    },
    s3: {
      accessKeyId: process.env.STORAGE_S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.STORAGE_S3_SECRET_ACCESS_KEY,
      region: process.env.STORAGE_S3_REGION || 'us-east-1',
      bucket: process.env.STORAGE_S3_BUCKET,
      endpoint: process.env.STORAGE_S3_ENDPOINT,
    },
    cloudinary: {
      cloudName: process.env.STORAGE_CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.STORAGE_CLOUDINARY_API_KEY,
      apiSecret: process.env.STORAGE_CLOUDINARY_API_SECRET,
    },
  },

  // Payment Gateway Configuration
  payment: {
    defaultProvider: process.env.PAYMENT_DEFAULT_PROVIDER || 'stripe',
    stripe: {
      publicKey: process.env.PAYMENT_STRIPE_PUBLIC_KEY,
      secretKey: process.env.PAYMENT_STRIPE_SECRET_KEY,
      webhookSecret: process.env.PAYMENT_STRIPE_WEBHOOK_SECRET,
    },
    cmi: {
      baseUrl: process.env.PAYMENT_CMI_BASE_URL || 'https://api.cmi.co.ma',
      merchantId: process.env.PAYMENT_CMI_MERCHANT_ID,
      apiKey: process.env.PAYMENT_CMI_API_KEY,
      secretKey: process.env.PAYMENT_CMI_SECRET_KEY,
    },
  },

  // Maps Configuration
  maps: {
    provider: process.env.MAPS_PROVIDER || 'google',
    google: {
      apiKey: process.env.MAPS_GOOGLE_API_KEY,
      baseUrl: process.env.MAPS_GOOGLE_BASE_URL || 'https://maps.googleapis.com/maps/api',
    },
    mapbox: {
      accessToken: process.env.MAPS_MAPBOX_ACCESS_TOKEN,
      baseUrl: process.env.MAPS_MAPBOX_BASE_URL || 'https://api.mapbox.com',
    },
  },

  // Queue Configuration
  queue: {
    redis: {
      host: process.env.QUEUE_REDIS_HOST || 'localhost',
      port: parseInt(process.env.QUEUE_REDIS_PORT || '6379'),
      password: process.env.QUEUE_REDIS_PASSWORD,
      db: parseInt(process.env.QUEUE_REDIS_DB || '1'),
    },
    concurrency: parseInt(process.env.QUEUE_CONCURRENCY || '5'),
    retryAttempts: parseInt(process.env.QUEUE_RETRY_ATTEMPTS || '3'),
    retryDelay: parseInt(process.env.QUEUE_RETRY_DELAY || '5000'),
  },

  // Geocoding Configuration
  geocoding: {
    apiKey: process.env.GEOCODING_API_KEY,
    baseUrl: process.env.GEOCODING_BASE_URL || 'https://maps.googleapis.com/maps/api',
  },

  // Logger Configuration
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'combined',
    file: {
      enabled: process.env.LOG_FILE_ENABLED === 'true',
      path: process.env.LOG_FILE_PATH || 'logs',
      maxSize: process.env.LOG_FILE_MAX_SIZE || '10m',
      maxFiles: process.env.LOG_FILE_MAX_FILES || '5',
    },
  },

  // Security Configuration
  security: {
    bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12'),
    otpExpiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES || '5'),
    otpLength: parseInt(process.env.OTP_LENGTH || '6'),
    maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5'),
    lockoutDurationMinutes: parseInt(process.env.LOCKOUT_DURATION_MINUTES || '15'),
    sessionTimeoutMinutes: parseInt(process.env.SESSION_TIMEOUT_MINUTES || '30'),
  },

  // Business Configuration
  business: {
    defaultCurrency: process.env.DEFAULT_CURRENCY || 'MAD',
    defaultLanguage: process.env.DEFAULT_LANGUAGE || 'en',
    supportedLanguages: process.env.SUPPORTED_LANGUAGES?.split(',') || ['en', 'ar', 'fr'],
    defaultTaxRate: parseFloat(process.env.DEFAULT_TAX_RATE || '0.05'), // 5%
    defaultCommissionRate: parseFloat(process.env.DEFAULT_COMMISSION_RATE || '0.10'), // 10%
    minOrderAmount: parseFloat(process.env.MIN_ORDER_AMOUNT || '0'),
    maxOrderAmount: parseFloat(process.env.MAX_ORDER_AMOUNT || '10000'),
    defaultDeliveryFee: parseFloat(process.env.DEFAULT_DELIVERY_FEE || '0'),
    maxDeliveryDistance: parseFloat(process.env.MAX_DELIVERY_DISTANCE || '10'), // km
  },
};

export default config;