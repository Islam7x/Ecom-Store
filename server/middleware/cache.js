const logger = require("../lib/logger");

// Redis is an optional dependency: caching is enabled only when REDIS_URL is set.
// Require the client lazily so test/development processes without Redis do not
// start its command-deadline timers.
let redisClient = null;
let connected = false;

if (process.env.REDIS_URL) {
  const redis = require("redis");
  redisClient = redis.createClient({
    url: process.env.REDIS_URL,
    socket: {
      reconnectStrategy: (retries) => Math.min(retries * 100, 3000),
    },
  });

  redisClient.on("error", (err) => {
    connected = false;
    logger.warn("Redis error", { error: err.message });
  });

  redisClient.on("ready", () => {
    connected = true;
    logger.info("Redis connected");
  });

  redisClient.on("end", () => {
    connected = false;
  });

  redisClient.connect().catch((err) => {
    connected = false;
    logger.warn("Failed to connect to Redis; caching disabled", {
      error: err.message,
    });
  });
}

const clientReady = () =>
  Boolean(redisClient && connected && redisClient.isReady);

/**
 * Cache middleware: serve cached JSON when available and cache successful
 * controller responses on the way out.
 */
const cacheMiddleware = (key, ttl = 300) => {
  return async (req, res, next) => {
    if (!clientReady()) {
      return next();
    }

    try {
      const cached = await redisClient.get(key);
      if (cached) {
        res.set("X-Cache", "HIT");
        return res.json(JSON.parse(cached));
      }
    } catch (err) {
      logger.warn("Cache read failed", { key, error: err.message });
    }

    const originalJson = res.json.bind(res);

    res.json = function (data) {
      if (clientReady() && res.statusCode < 400) {
        try {
          const serialized = JSON.stringify(data);
          Promise.resolve(redisClient.setEx(key, ttl, serialized)).catch(
            (err) => {
              logger.warn("Cache write failed", { key, error: err.message });
            },
          );
          res.set("X-Cache", "MISS");
        } catch (err) {
          logger.warn("Cache serialization failed", {
            key,
            error: err.message,
          });
        }
      }

      return originalJson(data);
    };

    next();
  };
};

/**
 * Invalidate keys matching a glob pattern using SCAN (never blocks Redis with
 * the O(N) KEYS command).
 */
const invalidateCache = async (pattern) => {
  if (!clientReady()) return;

  try {
    let cursor = 0;
    let deleted = 0;

    do {
      const reply = await redisClient.scan(cursor, {
        MATCH: pattern,
        COUNT: 100,
      });
      cursor = Number(reply.cursor) || 0;
      if (reply.keys.length > 0) {
        await redisClient.del(reply.keys);
        deleted += reply.keys.length;
      }
    } while (cursor !== 0);

    if (deleted > 0) {
      logger.info("Cache invalidated", { pattern, keys: deleted });
    }
  } catch (err) {
    logger.warn("Cache invalidation failed", { pattern, error: err.message });
  }
};

/**
 * Invalidate a single cache key.
 */
const invalidateCacheKey = async (key) => {
  if (!clientReady()) return;

  try {
    await redisClient.del(key);
  } catch (err) {
    logger.warn("Cache key invalidation failed", { key, error: err.message });
  }
};

/**
 * Get Redis client (useful for custom caching logic).
 */
const getRedisClient = () => redisClient;

/**
 * Check whether Redis is actually connected and ready.
 */
const isRedisConnected = () => clientReady();

/**
 * Close the Redis connection during graceful shutdown.
 */
const closeRedis = async () => {
  if (!redisClient) return;
  try {
    if (redisClient.isOpen) {
      await redisClient.quit();
    }
  } catch {
    try {
      await redisClient.disconnect();
    } catch {
      // Ignore shutdown errors.
    }
  } finally {
    connected = false;
  }
};

module.exports = {
  cacheMiddleware,
  invalidateCache,
  invalidateCacheKey,
  getRedisClient,
  isRedisConnected,
  closeRedis,
};
