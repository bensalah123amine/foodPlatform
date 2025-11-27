import Bull from 'bull';

export interface SendEmailJobData {
  to: string;
  subject: string;
  htmlContent: string;
  templateId?: string;
  templateData?: Record<string, any>;
  attachments?: Array<{
    filename: string;
    content: Buffer;
    contentType: string;
  }>;
  priority?: 'low' | 'normal' | 'high';
  delay?: number;
}

export interface SendEmailJobOptions {
  attempts?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
  delay?: number;
}

export class SendEmailJob {
  constructor(private queue: Bull.Queue) {}

  /**
   * Add email job to queue
   */
  async add(data: SendEmailJobData, options: SendEmailJobOptions = {}): Promise<Bull.Job> {
    const defaultOptions: SendEmailJobOptions = {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: 10,
      removeOnFail: 5,
      ...options,
    };

    return await this.queue.add('send-email', data, defaultOptions);
  }

  /**
   * Add bulk email job to queue
   */
  async addBulk(emails: SendEmailJobData[], options: SendEmailJobOptions = {}): Promise<Bull.Job[]> {
    const defaultOptions: SendEmailJobOptions = {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: 10,
      removeOnFail: 5,
      ...options,
    };

    const jobs = emails.map(email => ({
      name: 'send-email',
      data: email,
      opts: defaultOptions,
    }));

    return await this.queue.addBulk(jobs);
  }

  /**
   * Add delayed email job
   */
  async addDelayed(data: SendEmailJobData, delay: number, options: SendEmailJobOptions = {}): Promise<Bull.Job> {
    return await this.add(data, { ...options, delay });
  }

  /**
   * Add priority email job
   */
  async addPriority(data: SendEmailJobData, priority: 'low' | 'normal' | 'high', options: SendEmailJobOptions = {}): Promise<Bull.Job> {
    const priorityMap = { low: 1, normal: 5, high: 10 };
    return await this.queue.add('send-email', data, {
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
