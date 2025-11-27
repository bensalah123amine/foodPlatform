import { Router } from 'express';
import { promoCodeController } from '../controllers/promo-codes.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { promoCodeValidators } from '../validators/promo-code.validators';

const router = Router();

// Public routes
router.get('/active', promoCodeController.getActivePromoCodes);
router.post('/validate', validate(promoCodeValidators.validatePromoCode), promoCodeController.validatePromoCode);

// Protected routes (admin only)
router.use(authMiddleware);

router.post('/', validate(promoCodeValidators.createPromoCode), promoCodeController.createPromoCode);
router.get('/', promoCodeController.getAllPromoCodes);
router.get('/:id', promoCodeController.getPromoCodeById);
router.put('/:id', validate(promoCodeValidators.updatePromoCode), promoCodeController.updatePromoCode);
router.delete('/:id', promoCodeController.deletePromoCode);
router.put('/:id/toggle', promoCodeController.togglePromoCodeStatus);
router.get('/:id/usage', promoCodeController.getPromoCodeUsage);

export default router;
