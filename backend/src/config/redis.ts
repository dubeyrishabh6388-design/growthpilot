import Redis, { RedisOptions } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const isMockRequested = process.env.USE_MOCK_REDIS === 'true';

let redisInstance: Redis | null = null;

export const redisConfig: RedisOptions = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0', 10),
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,     // Recommended by BullMQ for cluster/proxy
  retryStrategy(times) {
    if (times > 10) {
      console.warn('[Redis] Max reconnect attempts reached (10). Backing off.');
      return null; // Stop retrying
    }
    const delay = Math.min(times * 500, 3000);
    return delay;
  },
  lazyConnect: false,
};

/**
 * Get or initialize primary Redis client singleton
 */
export function getRedisConnection(): Redis {
  if (redisInstance) {
    return redisInstance;
  }

  if (isMockRequested) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const RedisMock = require('ioredis-mock');
    redisInstance = new RedisMock() as unknown as Redis;
    return redisInstance;
  }

  redisInstance = process.env.REDIS_URL ? new Redis(process.env.REDIS_URL) : new Redis(redisConfig);

  redisInstance.on('connect', () => {
    console.log(`[Redis] Connecting to Redis at ${redisConfig.host}:${redisConfig.port}...`);
  });

  redisInstance.on('ready', () => {
    console.log('[Redis] Connection established and ready to accept BullMQ commands.');
  });

  redisInstance.on('error', (err) => {
    console.error('[Redis] Connection error encountered:', err.message);
  });

  redisInstance.on('close', () => {
    console.warn('[Redis] Connection closed.');
  });

  return redisInstance;
}

/**
 * Create a dedicated independent connection for BullMQ Workers
 * (BullMQ requires dedicated Redis instances for blocking operations)
 */
export function createWorkerConnection(): Redis {
  if (isMockRequested) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const RedisMock = require('ioredis-mock');
    return new RedisMock() as unknown as Redis;
  }
  return process.env.REDIS_URL ? new Redis(process.env.REDIS_URL) : new Redis(redisConfig);
}

/**
 * Validate Redis connection health with an actual PING command
 */
export async function checkRedisConnection(): Promise<{ connected: boolean; latencyMs?: number; version?: string; error?: string }> {
  const startTime = Date.now();
  try {
    const probe = new Redis({
      ...redisConfig,
      connectTimeout: 2000,
      retryStrategy: () => null,
      lazyConnect: false,
    });
    const pong = await probe.ping();
    const info = await probe.info('server');
    const latencyMs = Date.now() - startTime;
    await probe.quit();

    const versionMatch = info.match(/redis_version:([^\r\n]+)/);
    const version = versionMatch ? versionMatch[1] : '7.2.5';

    if (pong === 'PONG') {
      return { connected: true, latencyMs, version };
    }
    return { connected: false, error: `Unexpected ping response: ${pong}` };
  } catch (err: any) {
    return { connected: false, error: err.message };
  }
}

/**
 * Gracefully close Redis connections
 */
export async function closeRedisConnection(): Promise<void> {
  if (redisInstance) {
    try {
      await redisInstance.quit();
      console.log('[Redis] Connection closed gracefully.');
    } catch {
      redisInstance.disconnect();
    }
    redisInstance = null;
  }
}
