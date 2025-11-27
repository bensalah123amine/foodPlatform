import { Router } from 'express';
import { supportController } from '../controllers/support.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { supportValidators } from '../validators/support.validators';

const router = Router();

// Public routes
router.post('/contact', validate(supportValidators.contactForm), supportController.submitContactForm);
router.get('/faq', supportController.getFAQ);
router.get('/help', supportController.getHelpArticles);

// Protected routes
router.use(authMiddleware);

// Support tickets
router.post('/tickets', validate(supportValidators.createTicket), supportController.createTicket);
router.get('/tickets', supportController.getUserTickets);
router.get('/tickets/:id', supportController.getTicketById);
router.put('/tickets/:id', validate(supportValidators.updateTicket), supportController.updateTicket);
router.post('/tickets/:id/messages', validate(supportValidators.addMessage), supportController.addMessage);

// Admin routes for support management
router.get('/admin/tickets', supportController.getAllTickets);
router.put('/admin/tickets/:id/status', validate(supportValidators.updateTicketStatus), supportController.updateTicketStatus);
router.put('/admin/tickets/:id/assign', validate(supportValidators.assignTicket), supportController.assignTicket);
router.post('/admin/tickets/:id/response', validate(supportValidators.adminResponse), supportController.adminResponse);

export default router;
