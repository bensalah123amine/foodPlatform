import { Router } from 'express';
import { menuController } from '../controllers/menu.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validate.middleware';
import { menuValidators } from '../validators/menu.validators';

const router = Router();

// Public routes
router.get('/restaurant/:id', menuController.getRestaurantMenu);
router.get('/item/:id', menuController.getMenuItemById);
router.get('/categories/restaurant/:id', menuController.getRestaurantCategories);

// Protected routes (require authentication)
router.use(authenticate);

// Restaurant owner routes
router.post('/categories', menuController.createMenuCategory);
router.put('/categories/:id', menuController.updateMenuCategory);
router.delete('/categories/:id', menuController.deleteMenuCategory);

router.post('/items', menuController.createMenuItem);
router.put('/items/:id', menuController.updateMenuItem);
router.delete('/items/:id', menuController.deleteMenuItem);

// Admin routes
router.get('/admin/items', menuController.getAllMenuItems);
router.get('/admin/categories', menuController.getAllMenuCategories);

export default router;
