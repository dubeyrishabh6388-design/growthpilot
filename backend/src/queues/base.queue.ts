import { Queue, QueueOptions, JobsOptions, Job } from 'bullmq';
import { getRedisConnection } from '../config/redis.js';

export const defaultJobOptions: JobsOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000, // 2s, 4s, 8s
  },
  removeOnComplete: {
    age: 86400, // keep completed jobs for 24h
    count: 1000,
  },
  removeOnFail: {
    age: 604800, // keep failed jobs for 7 days for debugging
    count: 5000,
  },
};

const isMock = process.env.USE_MOCK_REDIS === 'true';

export class MockJob<DataType = any, ResultType = any> {
  id: string;
  name: string;
  data: DataType;
  opts: JobsOptions;
  timestamp: number;
  processedOn?: number;
  finishedOn?: number;
  progress: number = 0;
  returnvalue?: ResultType;
  failedReason?: string;
  attemptsMade: number = 0;
  private _state: string = 'waiting';

  constructor(name: string, data: DataType, opts: JobsOptions = {}) {
    this.name = name;
    this.data = data;
    this.opts = opts;
    this.id = opts.jobId || `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.timestamp = Date.now();
  }

  async getState(): Promise<string> {
    return this._state;
  }

  setState(state: string) {
    this._state = state;
  }

  async remove(): Promise<void> {
    this._state = 'cancelled';
  }
}

export class InMemoryMockQueue<DataType = any, ResultType = any> {
  name: string;
  private jobs: Map<string, MockJob<DataType, ResultType>> = new Map();

  constructor(name: string) {
    this.name = name;
  }

  async add(name: string, data: DataType, opts: JobsOptions = {}): Promise<MockJob<DataType, ResultType>> {
    const mergedOpts = { ...defaultJobOptions, ...opts };
    const job = new MockJob<DataType, ResultType>(name, data, mergedOpts);
    this.jobs.set(job.id, job);
    return job;
  }

  async getJob(id: string): Promise<MockJob<DataType, ResultType> | null> {
    return this.jobs.get(id) || null;
  }

  async getJobCounts(): Promise<Record<string, number>> {
    const counts: Record<string, number> = { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0, paused: 0 };
    for (const job of this.jobs.values()) {
      const state = await job.getState();
      if (counts[state] !== undefined) {
        counts[state]++;
      } else {
        counts.waiting++;
      }
    }
    return counts;
  }

  async getJobs(types?: any, start: number = 0, end: number = 20): Promise<MockJob<DataType, ResultType>[]> {
    const all = Array.from(this.jobs.values());
    return all.slice(start, end + 1);
  }

  async close(): Promise<void> {
    this.jobs.clear();
  }
}

export function createQueue<DataType, ResultType>(
  name: string,
  customOptions?: Partial<QueueOptions>
): Queue<DataType, ResultType> {
  if (isMock) {
    return new InMemoryMockQueue<DataType, ResultType>(name) as unknown as Queue<DataType, ResultType>;
  }

  const connection = getRedisConnection();
  return new Queue<DataType, ResultType>(name, {
    connection,
    defaultJobOptions,
    ...customOptions,
  });
}
