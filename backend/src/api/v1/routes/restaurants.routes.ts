import { Router } from 'express';
import { restaurantsController } from '../controllers/restaurants.controller';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validate.middleware';
import { restaurantValidators } from '../validators/restaurants.validators';

const router = Router();

/**
 * ✅ Public Routes 
 * Optional Auth: لو فيه توكن يستفيد منه، ولو ما فيه يكمل عادي
 */
router.get('/', optionalAuth, restaurantsController.getAllRestaurants);
router.get('/search', optionalAuth, restaurantsController.searchRestaurants);
router.get('/featured', optionalAuth, restaurantsController.getFeaturedRestaurants);
router.get('/nearby', optionalAuth, restaurantsController.getNearbyRestaurants);
router.get('/categories', optionalAuth, restaurantsController.getCategories);

// Routes for a specific restaurant
router.get('/:id', optionalAuth, restaurantsController.getRestaurantById);
router.get('/:id/menu', optionalAuth, restaurantsController.getRestaurantMenu);
router.get('/:id/reviews', optionalAuth, restaurantsController.getRestaurantReviews);

/**
 * 🔐 Protected Routes (Require Auth)
 * المستخدم لازم يكون مسجل دخول
 */
router.use(authenticate);

/**
 * 🧑‍🍳 Restaurant Owner Routes
 * تحتاج Role: OWNER
 */
router.post('/', requireRole('OWNER'), restaurantsController.createRestaurant);
router.put('/:id', requireRole('OWNER'), restaurantsController.updateRestaurant);
router.delete('/:id', requireRole('OWNER'), restaurantsController.deleteRestaurant);
router.post('/:id/toggle-status', requireRole('OWNER'), restaurantsController.toggleRestaurantStatus);

/**
 * 👑 Admin Routes
 * تحتاج Role: ADMIN
 */
router.get('/admin/pending', requireRole('ADMIN'), restaurantsController.getPendingRestaurants);
router.post('/:id/approve', requireRole('ADMIN'), restaurantsController.approveRestaurant);
router.post('/:id/reject', requireRole('ADMIN'), restaurantsController.rejectRestaurant);

export default router;
