import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { analyticsValidators } from '../validators/analytics.validators';

const router = Router();

// All analytics routes require authentication
router.use(authMiddleware);

// General analytics
router.get('/dashboard', analyticsController.getDashboardAnalytics);
router.get('/overview', analyticsController.getOverviewAnalytics);

// Restaurant analytics
router.get('/restaurants', analyticsController.getRestaurantAnalytics);
router.get('/restaurants/:id', analyticsController.getRestaurantAnalyticsById);

// Order analytics
router.get('/orders', analyticsController.getOrderAnalytics);
router.get('/orders/revenue', analyticsController.getRevenueAnalytics);

// User analytics
router.get('/users', analyticsController.getUserAnalytics);
router.get('/users/activity', analyticsController.getUserActivityAnalytics);

// Custom analytics
router.post('/custom', validate(analyticsValidators.customAnalytics), analyticsController.getCustomAnalytics);
router.get('/export/:type', analyticsController.exportAnalytics);

export default router;
