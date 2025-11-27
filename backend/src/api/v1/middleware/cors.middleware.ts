import { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { logger } from '../../../infrastructure/monitoring/logger';

// CORS configuration
const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) {
      return callback(null, true);
    }

    const allowedOrigins = [
      'http://localhost:3000',     // React development server
      'http://localhost:3001',     // Backend API port
      'http://192.168.1.5:3001',   // Current IP and port
      'http://192.168.0.105:3001', // Old IP (backward compatibility)
      'http://localhost:8080',    // Vue development server
      'http://localhost:4200',     // Angular development server
      'http://localhost:5173',     // Vite development server
      'https://yourdomain.com',    // Production domain
      'https://www.yourdomain.com', // Production domain with www
      'https://admin.yourdomain.com', // Admin panel
      'https://api.yourdomain.com'    // API subdomain
    ];

    // Add environment-specific origins
    if (process.env.NODE_ENV === 'development') {
      allowedOrigins.push(
        'http://localhost:19006',  // Expo development server
        'http://localhost:19000',  // Expo web
        'http://192.168.0.105:3000', // Local network access
        'http://192.168.1.5:3001',  // Current IP
        'http://192.168.0.105:3001', // Old IP (backward compatibility)
        'http://192.168.1.84:3001',  // Old IP (backward compatibility)
        'http://192.168.1.16:3001',  // Old IP (backward compatibility)
        'http://127.0.0.1:3000',     // Localhost alternative
        'http://127.0.0.1:3001'      // Localhost alternative
      );
    }

    // Check if origin is allowed
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`CORS blocked request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'), false);
    }
  },
  credentials: true, // Allow cookies and authorization headers
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'Cache-Control',
    'Pragma',
    'X-API-Key',
    'X-Client-Version',
    'X-Platform'
  ],
  exposedHeaders: [
    'X-Total-Count',
    'X-Page-Count',
    'X-Current-Page',
    'X-Per-Page',
    'X-Rate-Limit-Limit',
    'X-Rate-Limit-Remaining',
    'X-Rate-Limit-Reset'
  ],
  maxAge: 86400, // 24 hours
  preflightContinue: false,
  optionsSuccessStatus: 200
};

/**
 * Main CORS Middleware
 * Handles Cross-Origin Resource Sharing
 */
export const corsHandler = cors(corsOptions);

/**
 * Development CORS Middleware
 * More permissive CORS for development
 */
export const corsDev = cors({
  origin: true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['*'],
  exposedHeaders: ['*'],
  maxAge: 0, // No caching in development
  preflightContinue: false,
  optionsSuccessStatus: 200
});

/**
 * Production CORS Middleware
 * Strict CORS for production
 */
export const corsProd = cors({
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    const allowedOrigins = [
      'https://yourdomain.com',
      'https://www.yourdomain.com',
      'https://admin.yourdomain.com',
      'https://api.yourdomain.com'
    ];

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`Production CORS blocked request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'), false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key'
  ],
  exposedHeaders: [
    'X-Total-Count',
    'X-Page-Count',
    'X-Current-Page',
    'X-Per-Page'
  ],
  maxAge: 86400,
  preflightContinue: false,
  optionsSuccessStatus: 200
});

/**
 * API CORS Middleware
 * Specific CORS configuration for API endpoints
 */
export const corsApi = cors({
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    const apiOrigins = [
      'https://yourdomain.com',
      'https://www.yourdomain.com',
      'https://admin.yourdomain.com'
    ];

    // Allow mobile apps and tools without origin
    if (!origin) {
      return callback(null, true);
    }

    if (apiOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`API CORS blocked request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'), false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key',
    'X-Client-Version',
    'X-Platform'
  ],
  exposedHeaders: [
    'X-Total-Count',
    'X-Page-Count',
    'X-Current-Page',
    'X-Per-Page',
    'X-Rate-Limit-Limit',
    'X-Rate-Limit-Remaining',
    'X-Rate-Limit-Reset'
  ],
  maxAge: 3600, // 1 hour
  preflightContinue: false,
  optionsSuccessStatus: 200
});

/**
 * Admin CORS Middleware
 * CORS configuration for admin endpoints
 */
export const corsAdmin = cors({
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    const adminOrigins = [
      'https://admin.yourdomain.com',
      'https://yourdomain.com'
    ];

    if (!origin || adminOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn(`Admin CORS blocked request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'), false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key',
    'X-Admin-Token'
  ],
  exposedHeaders: [
    'X-Total-Count',
    'X-Page-Count',
    'X-Current-Page',
    'X-Per-Page'
  ],
  maxAge: 1800, // 30 minutes
  preflightContinue: false,
  optionsSuccessStatus: 200
});

/**
 * Mobile App CORS Middleware
 * CORS configuration for mobile applications
 */
export const corsMobile = cors({
  origin: true, // Allow all origins for mobile apps
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-API-Key',
    'X-Client-Version',
    'X-Platform',
    'X-Device-ID',
    'X-App-Version'
  ],
  exposedHeaders: [
    'X-Total-Count',
    'X-Page-Count',
    'X-Current-Page',
    'X-Per-Page',
    'X-Rate-Limit-Limit',
    'X-Rate-Limit-Remaining',
    'X-Rate-Limit-Reset'
  ],
  maxAge: 86400, // 24 hours
  preflightContinue: false,
  optionsSuccessStatus: 200
});

/**
 * Custom CORS Middleware
 * Allows custom CORS configuration
 */
export const createCustomCors = (options: {
  origins?: string[];
  credentials?: boolean;
  methods?: string[];
  allowedHeaders?: string[];
  exposedHeaders?: string[];
  maxAge?: number;
}) => {
  return cors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) {
        return callback(null, true);
      }

      const allowedOrigins = options.origins || ['*'];
      
      if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        logger.warn(`Custom CORS blocked request from origin: ${origin}`);
        callback(new Error('Not allowed by CORS'), false);
      }
    },
    credentials: options.credentials !== false,
    methods: options.methods || ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: options.allowedHeaders || ['*'],
    exposedHeaders: options.exposedHeaders || [],
    maxAge: options.maxAge || 86400,
    preflightContinue: false,
    optionsSuccessStatus: 200
  });
};

/**
 * CORS Error Handler
 * Handles CORS-related errors
 */
export const corsErrorHandler = (err: Error, req: Request, res: Response, next: NextFunction): void => {
  if (err.message === 'Not allowed by CORS') {
    res.status(403).json({
      error: 'CORS policy violation',
      message: 'The request origin is not allowed by CORS policy',
      origin: req.headers.origin
    });
  } else {
    next(err);
  }
};

/**
 * CORS Preflight Handler
 * Handles preflight OPTIONS requests
 */
export const corsPreflight = (req: Request, res: Response, next: NextFunction): void => {
  if (req.method === 'OPTIONS') {
    res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Max-Age', '86400');
    res.status(200).end();
  } else {
    next();
  }
};
