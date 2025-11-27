import { Router } from 'express';
import { ordersController } from '../controllers/orders.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { orderValidators } from '../validators/order.validators';

const router = Router();

// All order routes require authentication
router.use(authMiddleware);

// Order management
router.post('/', validate(orderValidators.createOrder), ordersController.create);
router.get('/', ordersController.getByUser);
router.get('/:id', ordersController.getById);
router.put('/:id/cancel', ordersController.cancel);
router.put('/:id/rate', validate(orderValidators.rateOrder), ordersController.rate);

// Order tracking
router.get('/:id/tracking', ordersController.track);
router.post('/:id/feedback', validate(orderValidators.orderFeedback), ordersController.submitFeedback);

export default router;
