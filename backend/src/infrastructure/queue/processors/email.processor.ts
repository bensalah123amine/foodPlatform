import { Job } from 'bull';
import { emailService } from '@/core/services/email.service';
import { logger } from '@/infrastructure/monitoring/logger';

export interface EmailJobData {
  to: string;
  subject: string;
  template: string;
  data: any;
}

export const emailProcessor = async (job: Job<EmailJobData>): Promise<void> => {
  const { to, subject, template, data } = job.data;
  
  try {
    logger.info(`Processing email job ${job.id} for ${to}`);
    
    switch (template) {
      case 'welcome':
        await emailService.sendWelcomeEmail(to, data.name);
        break;
      case 'email_verification':
        await emailService.sendEmailVerification(to, data.token);
        break;
      case 'password_reset':
        await emailService.sendPasswordResetEmail(to, data.name, data.token);
        break;
      case 'order_confirmation':
        await emailService.sendOrderConfirmation(to, data.orderData);
        break;
      default:
        throw new Error(`Unknown email template: ${template}`);
    }
    
    logger.info(`Email job ${job.id} completed successfully`);
  } catch (error) {
    logger.error(`Email job ${job.id} failed:`, error);
    throw error;
  }
};


