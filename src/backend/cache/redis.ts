/**
 * SNAPSLOT BACKEND CACHE LAYER (Redis - Part 7C)
 * 
 * ROLE: Cache-aside performance accelerator for high-throughput public read queries
 * (e.g., hotel listing catalogs, city search results, static amenities, rate limiting).
 * 
 * IMPORTANT ARCHITECTURE RULE:
 * Redis is strictly a SECONDARY CACHE.
 * Redis MUST NEVER independently confirm a booking or dictate room inventory.
 * All inventory deductions and hold allocations MUST execute against PostgreSQL.
 * Cache invalidation occurs automatically when partner inventory changes.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class RedisCache {
  private static instance: RedisCache;
  private cache = new Map<string, CacheEntry<any>>();
  private rateLimitCounters = new Map<string, { count: number; windowResetTime: number }>();

  private constructor() {}

  public static getInstance(): RedisCache {
    if (!RedisCache.instance) {
      RedisCache.instance = new RedisCache();
    }
    return RedisCache.instance;
  }

  public async get<T>(key: string): Promise<T | null> {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return item.value as T;
  }

  public async set<T>(key: string, value: T, ttlSeconds: number = 300): Promise<void> {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000
    });
  }

  public async del(key: string): Promise<void> {
    this.cache.delete(key);
  }

  public async invalidatePattern(pattern: string): Promise<void> {
    const regex = new RegExp('^' + pattern.replace('*', '.*'));
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Rate limiting counter (e.g. max 20 booking hold attempts per IP/user per minute)
   */
  public checkRateLimit(
    identifier: string,
    limit: number = 30,
    windowSeconds: number = 60
  ): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const now = Date.now();
    const entry = this.rateLimitCounters.get(identifier);

    if (!entry || now > entry.windowResetTime) {
      this.rateLimitCounters.set(identifier, {
        count: 1,
        windowResetTime: now + windowSeconds * 1000
      });
      return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
    }

    if (entry.count >= limit) {
      const retryAfterSeconds = Math.ceil((entry.windowResetTime - now) / 1000);
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    entry.count += 1;
    return { allowed: true, remaining: limit - entry.count, retryAfterSeconds: 0 };
  }

  /**
   * Automatically invalidates cached public listings when partner modifies venue or room rates
   */
  public async invalidateVenueCache(venueId: string): Promise<void> {
    await this.del(`venue:${venueId}`);
    await this.del(`venue:${venueId}:rooms`);
    await this.invalidatePattern('search:*');
  }
}

export const redis = RedisCache.getInstance();
