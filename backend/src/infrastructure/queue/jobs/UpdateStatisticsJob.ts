import Bull from 'bull';

export interface UpdateStatisticsJobData {
  type: 'daily' | 'weekly' | 'monthly' | 'yearly';
  date: string;
  entityType?: 'user' | 'restaurant' | 'order' | 'payment';
  entityId?: number;
  forceUpdate?: boolean;
}

export interface UpdateStatisticsJobOptions {
  attempts?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
  delay?: number;
}

export class UpdateStatisticsJob {
  constructor(private queue: Bull.Queue) {}

  /**
   * Add statistics update job to queue
   */
  async add(data: UpdateStatisticsJobData, options: UpdateStatisticsJobOptions = {}): Promise<Bull.Job> {
    const defaultOptions: UpdateStatisticsJobOptions = {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 10000,
      },
      removeOnComplete: 5,
      removeOnFail: 5,
      ...options,
    };

    return await this.queue.add('update-statistics', data, defaultOptions);
  }

  /**
   * Add delayed statistics update job
   */
  async addDelayed(data: UpdateStatisticsJobData, delay: number, options: UpdateStatisticsJobOptions = {}): Promise<Bull.Job> {
    return await this.add(data, { ...options, delay });
  }

  /**
   * Add priority statistics update job
   */
  async addPriority(data: UpdateStatisticsJobData, priority: 'low' | 'normal' | 'high', options: UpdateStatisticsJobOptions = {}): Promise<Bull.Job> {
    const priorityMap = { low: 1, normal: 5, high: 10 };
    return await this.queue.add('update-statistics', data, {
      ...options,
      priority: priorityMap[priority],
    });
  }

  /**
   * Schedule daily statistics update
   */
  async scheduleDaily(date: string, options: UpdateStatisticsJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      type: 'daily',
      date,
      forceUpdate: false,
    }, options);
  }

  /**
   * Schedule weekly statistics update
   */
  async scheduleWeekly(date: string, options: UpdateStatisticsJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      type: 'weekly',
      date,
      forceUpdate: false,
    }, options);
  }

  /**
   * Schedule monthly statistics update
   */
  async scheduleMonthly(date: string, options: UpdateStatisticsJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      type: 'monthly',
      date,
      forceUpdate: false,
    }, options);
  }

  /**
   * Schedule yearly statistics update
   */
  async scheduleYearly(date: string, options: UpdateStatisticsJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      type: 'yearly',
      date,
      forceUpdate: false,
    }, options);
  }

  /**
   * Force update statistics for specific entity
   */
  async forceUpdateEntity(entityType: 'user' | 'restaurant' | 'order' | 'payment', entityId: number, options: UpdateStatisticsJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      type: 'daily',
      date: new Date().toISOString().split('T')[0],
      entityType,
      entityId,
      forceUpdate: true,
    }, options);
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
