import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { logger } from './infrastructure/monitoring/logger';
import { connectDatabase } from './infrastructure/database/connection';
import { connectRedis } from './infrastructure/cache/redis.client';
import { startQueueProcessor } from './infrastructure/queue/queue.client';

// Import routes
import authRoutes from './api/v1/routes/auth.routes';
import userRoutes from './api/v1/routes/users.routes';
import restaurantRoutes from './api/v1/routes/restaurants.routes';
import menuRoutes from './api/v1/routes/menu.routes';
import orderRoutes from './api/v1/routes/orders.routes';
import paymentRoutes from './api/v1/routes/payments.routes';
import reviewRoutes from './api/v1/routes/reviews.routes';
import notificationRoutes from './api/v1/routes/notifications.routes';
import promoCodeRoutes from './api/v1/routes/promo-codes.routes';
import analyticsRoutes from './api/v1/routes/analytics.routes';
import apiV1Routes from './api/v1/routes/index';

// Import middleware
import { errorHandler } from './api/v1/middleware/error.middleware';
import { notFoundHandler } from './api/v1/middleware/not-found.middleware';
import { maintenanceMiddleware } from './api/v1/middleware/maintenance.middleware';
import { requestLogger } from './api/v1/middleware/logger.middleware';

class App {
  public app: express.Application;

  constructor() {
    this.app = express();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security middleware
    this.app.use(helmet());
    
    // CORS middleware
    this.app.use(cors({
      origin: config.app.cors.origin,
      credentials: config.app.cors.credentials,
    }));

    // Compression middleware
    this.app.use(compression());

    // Rate limiting middleware
    const limiter = rateLimit({
      windowMs: config.app.rateLimit.windowMs,
      max: config.app.rateLimit.max,
      message: {
        error: 'Too many requests from this IP, please try again later.',
        code: 'RATE_LIMIT_EXCEEDED',
      },
      standardHeaders: true,
      legacyHeaders: false,
    });
    this.app.use(limiter);

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Request logging middleware
    this.app.use(requestLogger);

    // Maintenance mode middleware
    this.app.use(maintenanceMiddleware);

    // Static files middleware
    this.app.use('/uploads', express.static('uploads'));

    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: config.app.env,
        version: config.app.version,
      });
    });
  }

  private initializeRoutes(): void {
    const apiPrefix = config.app.apiPrefix;

    // API v1 routes (includes health check)
    this.app.use(`${apiPrefix}`, apiV1Routes);

    // Individual API routes
    this.app.use(`${apiPrefix}/auth`, authRoutes);
    this.app.use(`${apiPrefix}/users`, userRoutes);
    this.app.use(`${apiPrefix}/restaurants`, restaurantRoutes);
    this.app.use(`${apiPrefix}/menu`, menuRoutes);
    this.app.use(`${apiPrefix}/orders`, orderRoutes);
    this.app.use(`${apiPrefix}/payments`, paymentRoutes);
    this.app.use(`${apiPrefix}/reviews`, reviewRoutes);
    this.app.use(`${apiPrefix}/notifications`, notificationRoutes);
    this.app.use(`${apiPrefix}/promo-codes`, promoCodeRoutes);
    this.app.use(`${apiPrefix}/analytics`, analyticsRoutes);

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        message: 'Welcome to Food Platform API',
        version: config.app.version,
        environment: config.app.env,
        documentation: `${config.app.url}/docs`,
        health: `${config.app.url}/health`,
      });
    });
  }

  private initializeErrorHandling(): void {
    // 404 handler
    this.app.use(notFoundHandler);

    // Global error handler
    this.app.use(errorHandler);
  }

  public async initialize(): Promise<void> {
    try {
      // Connect to database
      await connectDatabase();
      logger.info('Database connected successfully');

      // Connect to Redis
      await connectRedis();
      logger.info('Redis connected successfully');

      // Start queue processors
      await startQueueProcessor();
      logger.info('Queue processors started successfully');

      logger.info('Application initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize application:', error);
      throw error;
    }
  }

  public async shutdown(): Promise<void> {
    try {
      // Stop queue processors
      const { stopQueueProcessor } = await import('./infrastructure/queue/queue.client');
      await stopQueueProcessor();
      logger.info('Queue processors stopped successfully');

      // Disconnect from Redis
      const { disconnectRedis } = await import('./infrastructure/cache/redis.client');
      await disconnectRedis();
      logger.info('Redis disconnected successfully');

      // Disconnect from database
      const { disconnectDatabase } = await import('./infrastructure/database/connection');
      await disconnectDatabase();
      logger.info('Database disconnected successfully');

      logger.info('Application shutdown completed');
    } catch (error) {
      logger.error('Error during application shutdown:', error);
      throw error;
    }
  }
}

export default App;