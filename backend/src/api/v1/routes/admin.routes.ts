import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(requireRole('admin'));

// Basic admin dashboard
router.get('/dashboard', (req, res) => {
  res.json({
    success: true,
    message: 'Admin dashboard',
    data: {
      totalUsers: 0,
      totalRestaurants: 0,
      totalOrders: 0,
      pendingRestaurants: 0
    }
  });
});

// User management
router.get('/users', (req, res) => {
  res.json({
    success: true,
    message: 'All users retrieved',
    data: []
  });
});

// Restaurant management
router.get('/restaurants', (req, res) => {
  res.json({
    success: true,
    message: 'All restaurants retrieved',
    data: []
  });
});

router.get('/restaurants/pending', (req, res) => {
  res.json({
    success: true,
    message: 'Pending restaurants retrieved',
    data: []
  });
});

// Order management
router.get('/orders', (req, res) => {
  res.json({
    success: true,
    message: 'All orders retrieved',
    data: []
  });
});

export default router;
