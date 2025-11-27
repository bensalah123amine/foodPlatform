import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validateRequest } from '../middleware/validate.middleware';
import { authValidator } from '../validators/auth.validator';
import { authController } from '../controllers/auth.controller';

const router = Router();

// Public routes
router.post('/register', validateRequest(authValidator.registerSchema), authController.register);
router.post('/login', validateRequest(authValidator.loginSchema), authController.login);
router.post('/refresh-token', validateRequest(authValidator.refreshTokenSchema), authController.refreshToken);
router.post('/forgot-password', validateRequest(authValidator.forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validateRequest(authValidator.resetPasswordSchema), authController.resetPassword);
router.post('/verify-email', validateRequest(authValidator.verifyEmailSchema), authController.verifyEmail);
router.post('/verify-phone', validateRequest(authValidator.verifyPhoneSchema), authController.verifyPhone);
router.post('/resend-otp', validateRequest(authValidator.resendOtpSchema), authController.resendOtp);

// Protected routes
router.post('/logout', authenticate, authController.logout);
router.post('/change-password', authenticate, validateRequest(authValidator.changePasswordSchema), authController.changePassword);
router.get('/me', authenticate, authController.getProfile);
router.put('/me', authenticate, validateRequest(authValidator.updateProfileSchema), authController.updateProfile);

// Admin routes
router.get('/users', authenticate, requireRole('admin'), authController.getAllUsers);
router.put('/users/:id/status', authenticate, requireRole('admin'), validateRequest(authValidator.updateUserStatusSchema), authController.updateUserStatus);

export default router;


