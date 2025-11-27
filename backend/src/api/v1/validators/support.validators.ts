import Joi from 'joi';

export const supportValidators = {
  // Contact form
  contactForm: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    subject: Joi.string().min(5).max(200).required(),
    message: Joi.string().min(10).max(1000).required(),
    category: Joi.string().valid('general', 'technical', 'billing', 'feature_request', 'bug_report').default('general')
  }),

  // Create ticket
  createTicket: Joi.object({
    subject: Joi.string().min(5).max(200).required(),
    description: Joi.string().min(10).max(2000).required(),
    priority: Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
    category: Joi.string().valid('general', 'technical', 'billing', 'feature_request', 'bug_report').default('general')
  }),

  // Update ticket
  updateTicket: Joi.object({
    status: Joi.string().valid('open', 'in_progress', 'resolved', 'closed').optional(),
    priority: Joi.string().valid('low', 'medium', 'high', 'urgent').optional(),
    assignedTo: Joi.number().integer().positive().optional()
  }).min(1),

  // Add message to ticket
  addMessage: Joi.object({
    message: Joi.string().min(1).max(2000).required(),
    isInternal: Joi.boolean().default(false)
  }),

  // Assign ticket
  assignTicket: Joi.object({
    assignedTo: Joi.number().integer().positive().required()
  }),

  // Update ticket status
  updateTicketStatus: Joi.object({
    status: Joi.string().valid('open', 'in_progress', 'resolved', 'closed').required()
  }),

  // Admin response
  adminResponse: Joi.object({
    message: Joi.string().min(1).max(2000).required(),
    isInternal: Joi.boolean().default(false),
    status: Joi.string().valid('open', 'in_progress', 'resolved', 'closed').optional()
  })
};
