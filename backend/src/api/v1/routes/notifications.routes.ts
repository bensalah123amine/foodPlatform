import { Router } from 'express';
import { notificationsController } from '../controllers/notifications.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { notificationValidators } from '../validators/notification.validators';

const router = Router();

// All notification routes require authentication
router.use(authMiddleware);

// Notification management
router.get('/', notificationsController.getNotifications);
router.get('/unread', notificationsController.getUnreadNotifications);
router.put('/:id/read', notificationsController.markAsRead);
router.put('/read-all', notificationsController.markAllAsRead);
router.delete('/:id', notificationsController.deleteNotification);
router.delete('/all', notificationsController.deleteAllNotifications);

// Notification preferences
router.get('/preferences', notificationsController.getNotificationPreferences);
router.put('/preferences', validate(notificationValidators.updatePreferences), notificationsController.updateNotificationPreferences);

export default router;
