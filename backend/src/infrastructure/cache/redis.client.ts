import Redis from 'ioredis';
import { config } from '@/config';
import { logger } from '../monitoring/logger';

class RedisClient {
  private client: Redis;
  private static instance: RedisClient;

  private constructor() {
    this.client = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db,
      keyPrefix: config.redis.keyPrefix,
      maxRetriesPerRequest: 3,
      lazyConnect: true,
    });

    // Handle Redis events
    this.client.on('connect', () => {
      logger.info('Redis client connected');
    });

    this.client.on('ready', () => {
      logger.info('Redis client ready');
    });

    this.client.on('error', (error: Error) => {
      logger.error('Redis client error:', error);
    });

    this.client.on('close', () => {
      logger.warn('Redis client connection closed');
    });

    this.client.on('reconnecting', () => {
      logger.info('Redis client reconnecting');
    });
  }

  public static getInstance(): RedisClient {
    if (!RedisClient.instance) {
      RedisClient.instance = new RedisClient();
    }
    return RedisClient.instance;
  }

  public getClient(): Redis {
    return this.client;
  }

  // Cache operations
  public async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      const serializedValue = JSON.stringify(value);
      if (ttl) {
        await this.client.setex(key, ttl, serializedValue);
      } else {
        await this.client.set(key, serializedValue);
      }
    } catch (error) {
      logger.error('Redis SET error:', error);
      throw error;
    }
  }

  public async get<T = any>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      if (!value) return null;
      return JSON.parse(value);
    } catch (error) {
      logger.error('Redis GET error:', error);
      throw error;
    }
  }

  public async del(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (error) {
      logger.error('Redis DEL error:', error);
      throw error;
    }
  }

  public async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Redis EXISTS error:', error);
      throw error;
    }
  }

  public async expire(key: string, ttl: number): Promise<void> {
    try {
      await this.client.expire(key, ttl);
    } catch (error) {
      logger.error('Redis EXPIRE error:', error);
      throw error;
    }
  }

  public async ttl(key: string): Promise<number> {
    try {
      return await this.client.ttl(key);
    } catch (error) {
      logger.error('Redis TTL error:', error);
      throw error;
    }
  }

  // Hash operations
  public async hset(key: string, field: string, value: any): Promise<void> {
    try {
      const serializedValue = JSON.stringify(value);
      await this.client.hset(key, field, serializedValue);
    } catch (error) {
      logger.error('Redis HSET error:', error);
      throw error;
    }
  }

  public async hget<T = any>(key: string, field: string): Promise<T | null> {
    try {
      const value = await this.client.hget(key, field);
      if (!value) return null;
      return JSON.parse(value);
    } catch (error) {
      logger.error('Redis HGET error:', error);
      throw error;
    }
  }

  public async hdel(key: string, field: string): Promise<void> {
    try {
      await this.client.hdel(key, field);
    } catch (error) {
      logger.error('Redis HDEL error:', error);
      throw error;
    }
  }

  public async hgetall<T = any>(key: string): Promise<Record<string, T>> {
    try {
      const hash = await this.client.hgetall(key);
      const result: Record<string, T> = {};
      for (const [field, value] of Object.entries(hash)) {
        result[field] = JSON.parse(value as string);
      }
      return result;
    } catch (error) {
      logger.error('Redis HGETALL error:', error);
      throw error;
    }
  }

  // List operations
  public async lpush(key: string, ...values: any[]): Promise<void> {
    try {
      const serializedValues = values.map(value => JSON.stringify(value));
      await this.client.lpush(key, ...serializedValues);
    } catch (error) {
      logger.error('Redis LPUSH error:', error);
      throw error;
    }
  }

  public async rpush(key: string, ...values: any[]): Promise<void> {
    try {
      const serializedValues = values.map(value => JSON.stringify(value));
      await this.client.rpush(key, ...serializedValues);
    } catch (error) {
      logger.error('Redis RPUSH error:', error);
      throw error;
    }
  }

  public async lpop<T = any>(key: string): Promise<T | null> {
    try {
      const value = await this.client.lpop(key);
      if (!value) return null;
      return JSON.parse(value);
    } catch (error) {
      logger.error('Redis LPOP error:', error);
      throw error;
    }
  }

  public async rpop<T = any>(key: string): Promise<T | null> {
    try {
      const value = await this.client.rpop(key);
      if (!value) return null;
      return JSON.parse(value);
    } catch (error) {
      logger.error('Redis RPOP error:', error);
      throw error;
    }
  }

  public async lrange<T = any>(key: string, start: number, stop: number): Promise<T[]> {
    try {
      const values = await this.client.lrange(key, start, stop);
      return values.map((value: string) => JSON.parse(value));
    } catch (error) {
      logger.error('Redis LRANGE error:', error);
      throw error;
    }
  }

  // Set operations
  public async sadd(key: string, ...members: any[]): Promise<void> {
    try {
      const serializedMembers = members.map(member => JSON.stringify(member));
      await this.client.sadd(key, ...serializedMembers);
    } catch (error) {
      logger.error('Redis SADD error:', error);
      throw error;
    }
  }

  public async srem(key: string, ...members: any[]): Promise<void> {
    try {
      const serializedMembers = members.map(member => JSON.stringify(member));
      await this.client.srem(key, ...serializedMembers);
    } catch (error) {
      logger.error('Redis SREM error:', error);
      throw error;
    }
  }

  public async smembers<T = any>(key: string): Promise<T[]> {
    try {
      const members = await this.client.smembers(key);
      return members.map((member: string) => JSON.parse(member));
    } catch (error) {
      logger.error('Redis SMEMBERS error:', error);
      throw error;
    }
  }

  public async sismember(key: string, member: any): Promise<boolean> {
    try {
      const serializedMember = JSON.stringify(member);
      const result = await this.client.sismember(key, serializedMember);
      return result === 1;
    } catch (error) {
      logger.error('Redis SISMEMBER error:', error);
      throw error;
    }
  }

  // Pattern operations
  public async keys(pattern: string): Promise<string[]> {
    try {
      return await this.client.keys(pattern);
    } catch (error) {
      logger.error('Redis KEYS error:', error);
      throw error;
    }
  }

  public async flushall(): Promise<void> {
    try {
      await this.client.flushall();
    } catch (error) {
      logger.error('Redis FLUSHALL error:', error);
      throw error;
    }
  }

  public async flushdb(): Promise<void> {
    try {
      await this.client.flushdb();
    } catch (error) {
      logger.error('Redis FLUSHDB error:', error);
      throw error;
    }
  }

  // Connection management
  public async connect(): Promise<void> {
    try {
      await this.client.connect();
    } catch (error) {
      logger.error('Redis connection error:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await this.client.disconnect();
      logger.info('Redis client disconnected');
    } catch (error) {
      logger.error('Redis disconnection error:', error);
      throw error;
    }
  }

  public async ping(): Promise<string> {
    try {
      return await this.client.ping();
    } catch (error) {
      logger.error('Redis PING error:', error);
      throw error;
    }
  }
}

export const redisClient = RedisClient.getInstance();

export async function connectRedis(): Promise<void> {
  try {
    await redisClient.connect();
    logger.info('Redis connected successfully');
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
    throw error;
  }
}

export async function disconnectRedis(): Promise<void> {
  try {
    await redisClient.disconnect();
    logger.info('Redis disconnected successfully');
  } catch (error) {
    logger.error('Error disconnecting from Redis:', error);
    throw error;
  }
}


