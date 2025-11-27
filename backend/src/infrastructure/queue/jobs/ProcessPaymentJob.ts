import Bull from 'bull';

export interface ProcessPaymentJobData {
  orderId: number;
  paymentMethod: string;
  amount: number;
  currency: string;
  transactionId?: string;
  paymentDetails?: Record<string, any>;
  userId: number;
  retryCount?: number;
}

export interface ProcessPaymentJobOptions {
  attempts?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
  delay?: number;
}

export class ProcessPaymentJob {
  constructor(private queue: Bull.Queue) {}

  /**
   * Add payment processing job to queue
   */
  async add(data: ProcessPaymentJobData, options: ProcessPaymentJobOptions = {}): Promise<Bull.Job> {
    const defaultOptions: ProcessPaymentJobOptions = {
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
      removeOnComplete: 5,
      removeOnFail: 10,
      ...options,
    };

    return await this.queue.add('process-payment', data, defaultOptions);
  }

  /**
   * Add delayed payment processing job
   */
  async addDelayed(data: ProcessPaymentJobData, delay: number, options: ProcessPaymentJobOptions = {}): Promise<Bull.Job> {
    return await this.add(data, { ...options, delay });
  }

  /**
   * Add priority payment processing job
   */
  async addPriority(data: ProcessPaymentJobData, priority: 'low' | 'normal' | 'high', options: ProcessPaymentJobOptions = {}): Promise<Bull.Job> {
    const priorityMap = { low: 1, normal: 5, high: 10 };
    return await this.queue.add('process-payment', data, {
      ...options,
      priority: priorityMap[priority],
    });
  }

  /**
   * Get job by ID
   */
  async getJob(jobId: string): Promise<Bull.Job | null> {
    return await this.queue.getJob(jobId);
  }

  /**
   * Get job status
   */
  async getJobStatus(jobId: string): Promise<string | null> {
    const job = await this.getJob(jobId);
    return job ? await job.getState() : null;
  }

  /**
   * Cancel job
   */
  async cancelJob(jobId: string): Promise<boolean> {
    const job = await this.getJob(jobId);
    if (job) {
      await job.remove();
      return true;
    }
    return false;
  }

  /**
   * Get queue statistics
   */
  async getStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  }> {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      this.queue.getWaiting(),
      this.queue.getActive(),
      this.queue.getCompleted(),
      this.queue.getFailed(),
      this.queue.getDelayed(),
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
    };
  }

  /**
   * Clean completed jobs
   */
  async cleanCompleted(grace: number = 5000): Promise<void> {
    await this.queue.clean(grace, 'completed');
  }

  /**
   * Clean failed jobs
   */
  async cleanFailed(grace: number = 5000): Promise<void> {
    await this.queue.clean(grace, 'failed');
  }

  /**
   * Pause queue
   */
  async pause(): Promise<void> {
    await this.queue.pause();
  }

  /**
   * Resume queue
   */
  async resume(): Promise<void> {
    await this.queue.resume();
  }

  /**
   * Check if queue is paused
   */
  async isPaused(): Promise<boolean> {
    return await this.queue.isPaused();
  }
}
