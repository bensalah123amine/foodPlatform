import { Router } from 'express';
import { usersController } from '../controllers/users.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { userValidators } from '../validators/user.validators';

const router = Router();

// Public routes
router.post('/register', validate(userValidators.register), usersController.register);
router.post('/login', validate(userValidators.login), usersController.login);
router.post('/forgot-password', validate(userValidators.forgotPassword), usersController.forgotPassword);
router.post('/reset-password', validate(userValidators.resetPassword), usersController.resetPassword);

// Protected routes
router.use(authMiddleware);

router.get('/profile', usersController.getProfile);
router.put('/profile', validate(userValidators.updateProfile), usersController.updateProfile);
router.put('/change-password', validate(userValidators.changePassword), usersController.changePassword);
router.get('/addresses', usersController.getAddresses);
router.post('/addresses', validate(userValidators.createAddress), usersController.createAddress);
router.put('/addresses/:id', validate(userValidators.updateAddress), usersController.updateAddress);
router.delete('/addresses/:id', usersController.deleteAddress);
router.get('/orders', usersController.getUserOrders);
router.get('/favorites', usersController.getFavorites);
router.post('/favorites/:restaurantId', usersController.addToFavorites);
router.delete('/favorites/:restaurantId', usersController.removeFromFavorites);

export default router;
