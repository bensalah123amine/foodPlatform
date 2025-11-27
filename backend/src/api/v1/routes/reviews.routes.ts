import { Router } from 'express';
import { reviewsController } from '../controllers/reviews.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { reviewValidators } from '../validators/review.validators';

const router = Router();

// Public routes
router.get('/restaurant/:restaurantId', reviewsController.getRestaurantReviews);
router.get('/user/:userId', reviewsController.getUserReviews);

// Protected routes
router.use(authMiddleware);

router.post('/', validate(reviewValidators.createReview), reviewsController.createReview);
router.put('/:id', validate(reviewValidators.updateReview), reviewsController.updateReview);
router.delete('/:id', reviewsController.deleteReview);
router.post('/:id/like', reviewsController.likeReview);
router.delete('/:id/like', reviewsController.unlikeReview);
router.post('/:id/report', validate(reviewValidators.reportReview), reviewsController.reportReview);

export default router;
