import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './users.routes';
import restaurantRoutes from './restaurants.routes';
import menuRoutes from './menu.routes';
import orderRoutes from './orders.routes';
import paymentRoutes from './payments.routes';
import reviewRoutes from './reviews.routes';
import notificationRoutes from './notifications.routes';
import promoCodeRoutes from './promo-codes.routes';
import supportRoutes from './support.routes';
import analyticsRoutes from './analytics.routes';
import adminRoutes from './admin.routes';

const router = Router();

// Health check route
router.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: 'v1'
  });
});

// API Route
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/restaurants', restaurantRoutes);
router.use('/menu', menuRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/reviews', reviewRoutes);
router.use('/notifications', notificationRoutes);
router.use('/promo-codes', promoCodeRoutes);
router.use('/support', supportRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/admin', adminRoutes);

export default router;


