import Bull from 'bull';

export interface CleanupJobData {
  type: 'sessions' | 'tokens' | 'temp_files' | 'logs' | 'cache' | 'analytics';
  olderThan?: Date;
  batchSize?: number;
  dryRun?: boolean;
}

export interface CleanupJobOptions {
  attempts?: number;
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
  delay?: number;
}

export class CleanupJob {
  constructor(private queue: Bull.Queue) {}

  /**
   * Add cleanup job to queue
   */
  async add(data: CleanupJobData, options: CleanupJobOptions = {}): Promise<Bull.Job> {
    const defaultOptions: CleanupJobOptions = {
      attempts: 1,
      backoff: {
        type: 'fixed',
        delay: 5000,
      },
      removeOnComplete: 5,
      removeOnFail: 5,
      ...options,
    };

    return await this.queue.add('cleanup', data, defaultOptions);
  }

  /**
   * Schedule daily cleanup
   */
  async scheduleDaily(options: CleanupJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      type: 'sessions',
      olderThan: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      batchSize: 1000,
      dryRun: false,
    }, options);
  }

  /**
   * Schedule weekly cleanup
   */
  async scheduleWeekly(options: CleanupJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      type: 'tokens',
      olderThan: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      batchSize: 500,
      dryRun: false,
    }, options);
  }

  /**
   * Schedule monthly cleanup
   */
  async scheduleMonthly(options: CleanupJobOptions = {}): Promise<Bull.Job> {
    return await this.add({
      type: 'logs',
      olderThan: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // 90 days ago
      batchSize: 1000,
      dryRun: false,
    }, options);
  }

  /**
   * Clean expired sessions
   */
  async cleanExpiredSessions(olderThan: Date, batchSize: number = 1000, dryRun: boolean = false): Promise<Bull.Job> {
    return await this.add({
      type: 'sessions',
      olderThan,
      batchSize,
      dryRun,
    });
  }

  /**
   * Clean expired tokens
   */
  async cleanExpiredTokens(olderThan: Date, batchSize: number = 500, dryRun: boolean = false): Promise<Bull.Job> {
    return await this.add({
      type: 'tokens',
      olderThan,
      batchSize,
      dryRun,
    });
  }

  /**
   * Clean temporary files
   */
  async cleanTempFiles(olderThan: Date, batchSize: number = 100, dryRun: boolean = false): Promise<Bull.Job> {
    return await this.add({
      type: 'temp_files',
      olderThan,
      batchSize,
      dryRun,
    });
  }

  /**
   * Clean old logs
   */
  async cleanOldLogs(olderThan: Date, batchSize: number = 1000, dryRun: boolean = false): Promise<Bull.Job> {
    return await this.add({
      type: 'logs',
      olderThan,
      batchSize,
      dryRun,
    });
  }

  /**
   * Clean cache
   */
  async cleanCache(olderThan: Date, batchSize: number = 1000, dryRun: boolean = false): Promise<Bull.Job> {
    return await this.add({
      type: 'cache',
      olderThan,
      batchSize,
      dryRun,
    });
  }

  /**
   * Clean old analytics data
   */
  async cleanOldAnalytics(olderThan: Date, batchSize: number = 1000, dryRun: boolean = false): Promise<Bull.Job> {
    return await this.add({
      type: 'analytics',
      olderThan,
      batchSize,
      dryRun,
    });
  }

  /**
   * Run comprehensive cleanup
   */
  async runComprehensiveCleanup(options: CleanupJobOptions = {}): Promise<Bull.Job[]> {
    const jobs: Bull.Job[] = [];

    // Clean expired sessions (older than 7 days)
    jobs.push(await this.cleanExpiredSessions(
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      1000,
      false
    ));

    // Clean expired tokens (older than 30 days)
    jobs.push(await this.cleanExpiredTokens(
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      500,
      false
    ));

    // Clean temporary files (older than 24 hours)
    jobs.push(await this.cleanTempFiles(
      new Date(Date.now() - 24 * 60 * 60 * 1000),
      100,
      false
    ));

    // Clean old logs (older than 90 days)
    jobs.push(await this.cleanOldLogs(
      new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
      1000,
      false
    ));

    // Clean old analytics data (older than 1 year)
    jobs.push(await this.cleanOldAnalytics(
      new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
      1000,
      false
    ));

    return jobs;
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
