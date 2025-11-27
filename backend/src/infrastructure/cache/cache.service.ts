import { redisClient } from './redis.client';
import { logger } from '../monitoring/logger';

export class CacheService {
  private static instance: CacheService;

  private constructor() {}

  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  /**
   * Set a cache value with TTL
   */
  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    try {
      await redisClient.set(key, value, ttlSeconds);
      logger.debug(`Cache SET: ${key}`);
    } catch (error) {
      logger.error(`Cache SET error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get a cache value
   */
  async get<T = any>(key: string): Promise<T | null> {
    try {
      const value = await redisClient.get<T>(key);
      logger.debug(`Cache GET: ${key} - ${value ? 'HIT' : 'MISS'}`);
      return value;
    } catch (error) {
      logger.error(`Cache GET error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Delete a cache value
   */
  async delete(key: string): Promise<void> {
    try {
      await redisClient.del(key);
      logger.debug(`Cache DELETE: ${key}`);
    } catch (error) {
      logger.error(`Cache DELETE error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Check if a key exists
   */
  async exists(key: string): Promise<boolean> {
    try {
      const exists = await redisClient.exists(key);
      logger.debug(`Cache EXISTS: ${key} - ${exists}`);
      return exists;
    } catch (error) {
      logger.error(`Cache EXISTS error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Set expiration for a key
   */
  async expire(key: string, ttlSeconds: number): Promise<void> {
    try {
      await redisClient.expire(key, ttlSeconds);
      logger.debug(`Cache EXPIRE: ${key} - ${ttlSeconds}s`);
    } catch (error) {
      logger.error(`Cache EXPIRE error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get TTL for a key
   */
  async ttl(key: string): Promise<number> {
    try {
      const ttl = await redisClient.ttl(key);
      logger.debug(`Cache TTL: ${key} - ${ttl}s`);
      return ttl;
    } catch (error) {
      logger.error(`Cache TTL error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Set hash field
   */
  async hset(key: string, field: string, value: any): Promise<void> {
    try {
      await redisClient.hset(key, field, value);
      logger.debug(`Cache HSET: ${key}.${field}`);
    } catch (error) {
      logger.error(`Cache HSET error for key ${key}.${field}:`, error);
      throw error;
    }
  }

  /**
   * Get hash field
   */
  async hget<T = any>(key: string, field: string): Promise<T | null> {
    try {
      const value = await redisClient.hget<T>(key, field);
      logger.debug(`Cache HGET: ${key}.${field} - ${value ? 'HIT' : 'MISS'}`);
      return value;
    } catch (error) {
      logger.error(`Cache HGET error for key ${key}.${field}:`, error);
      throw error;
    }
  }

  /**
   * Delete hash field
   */
  async hdel(key: string, field: string): Promise<void> {
    try {
      await redisClient.hdel(key, field);
      logger.debug(`Cache HDEL: ${key}.${field}`);
    } catch (error) {
      logger.error(`Cache HDEL error for key ${key}.${field}:`, error);
      throw error;
    }
  }

  /**
   * Get all hash fields
   */
  async hgetall<T = any>(key: string): Promise<Record<string, T>> {
    try {
      const hash = await redisClient.hgetall<T>(key);
      logger.debug(`Cache HGETALL: ${key} - ${Object.keys(hash).length} fields`);
      return hash;
    } catch (error) {
      logger.error(`Cache HGETALL error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Push to list (left)
   */
  async lpush(key: string, ...values: any[]): Promise<void> {
    try {
      await redisClient.lpush(key, ...values);
      logger.debug(`Cache LPUSH: ${key} - ${values.length} items`);
    } catch (error) {
      logger.error(`Cache LPUSH error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Push to list (right)
   */
  async rpush(key: string, ...values: any[]): Promise<void> {
    try {
      await redisClient.rpush(key, ...values);
      logger.debug(`Cache RPUSH: ${key} - ${values.length} items`);
    } catch (error) {
      logger.error(`Cache RPUSH error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Pop from list (left)
   */
  async lpop<T = any>(key: string): Promise<T | null> {
    try {
      const value = await redisClient.lpop<T>(key);
      logger.debug(`Cache LPOP: ${key} - ${value ? 'HIT' : 'MISS'}`);
      return value;
    } catch (error) {
      logger.error(`Cache LPOP error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Pop from list (right)
   */
  async rpop<T = any>(key: string): Promise<T | null> {
    try {
      const value = await redisClient.rpop<T>(key);
      logger.debug(`Cache RPOP: ${key} - ${value ? 'HIT' : 'MISS'}`);
      return value;
    } catch (error) {
      logger.error(`Cache RPOP error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get list range
   */
  async lrange<T = any>(key: string, start: number, stop: number): Promise<T[]> {
    try {
      const values = await redisClient.lrange<T>(key, start, stop);
      logger.debug(`Cache LRANGE: ${key} - ${values.length} items`);
      return values;
    } catch (error) {
      logger.error(`Cache LRANGE error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Add to set
   */
  async sadd(key: string, ...members: any[]): Promise<void> {
    try {
      await redisClient.sadd(key, ...members);
      logger.debug(`Cache SADD: ${key} - ${members.length} members`);
    } catch (error) {
      logger.error(`Cache SADD error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Remove from set
   */
  async srem(key: string, ...members: any[]): Promise<void> {
    try {
      await redisClient.srem(key, ...members);
      logger.debug(`Cache SREM: ${key} - ${members.length} members`);
    } catch (error) {
      logger.error(`Cache SREM error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get set members
   */
  async smembers<T = any>(key: string): Promise<T[]> {
    try {
      const members = await redisClient.smembers<T>(key);
      logger.debug(`Cache SMEMBERS: ${key} - ${members.length} members`);
      return members;
    } catch (error) {
      logger.error(`Cache SMEMBERS error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Check if member exists in set
   */
  async sismember(key: string, member: any): Promise<boolean> {
    try {
      const exists = await redisClient.sismember(key, member);
      logger.debug(`Cache SISMEMBER: ${key} - ${exists}`);
      return exists;
    } catch (error) {
      logger.error(`Cache SISMEMBER error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get keys by pattern
   */
  async keys(pattern: string): Promise<string[]> {
    try {
      const keys = await redisClient.keys(pattern);
      logger.debug(`Cache KEYS: ${pattern} - ${keys.length} keys`);
      return keys;
    } catch (error) {
      logger.error(`Cache KEYS error for pattern ${pattern}:`, error);
      throw error;
    }
  }

  /**
   * Clear all cache
   */
  async flushall(): Promise<void> {
    try {
      await redisClient.flushall();
      logger.warn('Cache FLUSHALL: All cache cleared');
    } catch (error) {
      logger.error('Cache FLUSHALL error:', error);
      throw error;
    }
  }

  /**
   * Clear current database cache
   */
  async flushdb(): Promise<void> {
    try {
      await redisClient.flushdb();
      logger.warn('Cache FLUSHDB: Current database cache cleared');
    } catch (error) {
      logger.error('Cache FLUSHDB error:', error);
      throw error;
    }
  }

  /**
   * Cache with fallback function
   */
  async getOrSet<T>(
    key: string,
    fallback: () => Promise<T>,
    ttlSeconds?: number
  ): Promise<T> {
    try {
      // Try to get from cache first
      const cached = await this.get<T>(key);
      if (cached !== null) {
        return cached;
      }

      // If not in cache, execute fallback function
      const value = await fallback();
      
      // Store in cache
      await this.set(key, value, ttlSeconds);
      
      return value;
    } catch (error) {
      logger.error(`Cache getOrSet error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Invalidate cache by pattern
   */
  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await this.keys(pattern);
      if (keys.length > 0) {
        await Promise.all(keys.map(key => this.delete(key)));
        logger.info(`Cache invalidated ${keys.length} keys matching pattern: ${pattern}`);
      }
    } catch (error) {
      logger.error(`Cache invalidatePattern error for pattern ${pattern}:`, error);
      throw error;
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    totalKeys: number;
    memoryUsage: string;
    connectedClients: number;
  }> {
    try {
      const info = await redisClient.getClient().info('memory');
      const keyspace = await redisClient.getClient().info('keyspace');
      
      // Parse Redis info output (simplified)
      const memoryMatch = info.match(/used_memory_human:([^\r\n]+)/);
      const keyspaceMatch = keyspace.match(/keys=(\d+)/);
      
      return {
        totalKeys: keyspaceMatch ? parseInt(keyspaceMatch[1]) : 0,
        memoryUsage: memoryMatch ? memoryMatch[1].trim() : 'Unknown',
        connectedClients: 1, // Simplified
      };
    } catch (error) {
      logger.error('Cache getStats error:', error);
      throw error;
    }
  }
}

export const cacheService = CacheService.getInstance();
