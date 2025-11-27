import { Router } from 'express';
import { paymentsController } from '../controllers/payments.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { paymentValidators } from '../validators/payment.validators';

const router = Router();

// All payment routes require authentication
router.use(authMiddleware);

// Payment methods
router.get('/methods', paymentsController.getPaymentMethods);
router.post('/methods', validate(paymentValidators.addPaymentMethod), paymentsController.addPaymentMethod);
router.put('/methods/:id', validate(paymentValidators.updatePaymentMethod), paymentsController.updatePaymentMethod);
router.delete('/methods/:id', paymentsController.deletePaymentMethod);

// Payment processing
router.post('/process', validate(paymentValidators.processPayment), paymentsController.processPayment);
router.post('/refund', validate(paymentValidators.processRefund), paymentsController.processRefund);

// Payment history
router.get('/history', paymentsController.getPaymentHistory);
router.get('/history/:id', paymentsController.getPaymentDetails);

// Webhook endpoints (no auth required)
router.post('/webhook/stripe', paymentsController.stripeWebhook);

export default router;
