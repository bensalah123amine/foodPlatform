import Bull from 'bull';

export interface SendSMSJobData {
  to: string;
  message: string;
  templateId?: string;
  templateData?: Record<string, any>;
  priority?: 'low' | 'normal' | 'high';
  delay?: number;
}

export interface SendSMSJobOptions {
  attempts?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
  delay?: number;
}

export class SendSMSJob {
  constructor(private queue: Bull.Queue) {}

  /**
   * Add SMS job to queue
   */
  async add(data: SendSMSJobData, options: SendSMSJobOptions = {}): Promise<Bull.Job> {
    const defaultOptions: SendSMSJobOptions = {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: 10,
      removeOnFail: 5,
      ...options,
    };

    return await this.queue.add('send-sms', data, defaultOptions);
  }

  /**
   * Add bulk SMS job to queue
   */
  async addBulk(smsList: SendSMSJobData[], options: SendSMSJobOptions = {}): Promise<Bull.Job[]> {
    const defaultOptions: SendSMSJobOptions = {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: 10,
      removeOnFail: 5,
      ...options,
    };

    const jobs = smsList.map(sms => ({
      name: 'send-sms',
      data: sms,
      opts: defaultOptions,
    }));

    return await this.queue.addBulk(jobs);
  }

  /**
   * Add delayed SMS job
   */
  async addDelayed(data: SendSMSJobData, delay: number, options: SendSMSJobOptions = {}): Promise<Bull.Job> {
    return await this.add(data, { ...options, delay });
  }

  /**
   * Add priority SMS job
   */
  async addPriority(data: SendSMSJobData, priority: 'low' | 'normal' | 'high', options: SendSMSJobOptions = {}): Promise<Bull.Job> {
    const priorityMap = { low: 1, normal: 5, high: 10 };
    return await this.queue.add('send-sms', data, {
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
