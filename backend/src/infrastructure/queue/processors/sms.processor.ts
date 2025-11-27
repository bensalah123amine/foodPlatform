import { Job } from 'bull';
import { smsService } from '@/core/services/sms.service';
import { logger } from '@/infrastructure/monitoring/logger';

export interface SMSJobData {
  phone: string;
  template: string;
  data: any;
}

export const smsProcessor = async (job: Job<SMSJobData>): Promise<void> => {
  const { phone, template, data } = job.data;
  
  try {
    logger.info(`Processing SMS job ${job.id} for ${phone}`);
    
    switch (template) {
      case 'otp':
        await smsService.sendOTP(phone, data.otp);
        break;
      case 'password_reset':
        await smsService.sendPasswordResetSMS(phone, data.token);
        break;
      case 'order_update':
        await smsService.sendOrderUpdateSMS(phone, data.orderNumber, data.status);
        break;
      case 'promotion':
        await smsService.sendPromotionSMS(phone, data.message);
        break;
      default:
        throw new Error(`Unknown SMS template: ${template}`);
    }
    
    logger.info(`SMS job ${job.id} completed successfully`);
  } catch (error) {
    logger.error(`SMS job ${job.id} failed:`, error);
    throw error;
  }
};


