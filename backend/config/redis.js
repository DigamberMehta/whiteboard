import Redis from "ioredis";

// Only use Redis if explicitly configured; otherwise null
const REDIS_URL = process.env.REDIS_URL || null;

let client = null;
let _isConnected = false;

/**
 * Returns a singleton ioredis client.
 * Connects lazily; if Redis is unavailable the app keeps working with
 * in-memory fallbacks throughout the codebase.
 */
export function getRedisClient() {
  if (client) return client;

  // If Redis is not configured, return null
  if (!REDIS_URL) {
    console.log("ℹ️  Redis not configured, using in-memory storage");
    return null;
  }

  client = new Redis(REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false, // don't queue commands when disconnected
    retryStrategy: (times) => {
      if (times > 5) return null; // give up after 5 retries
      return Math.min(times * 200, 3000);
    },
  });

  client.on("connect", () => {
    _isConnected = true;
    console.log("✅ Redis connected");
  });

  client.on("ready", () => {
    _isConnected = true;
  });

  client.on("error", (err) => {
    if (_isConnected) {
      console.warn("⚠️  Redis error:", err.message);
    }
    _isConnected = false;
  });

  client.on("close", () => {
    _isConnected = false;
  });

  // Non-blocking connect — app works even if Redis is down
  client.connect().catch((err) => {
    console.warn(
      "⚠️  Redis unavailable, using in-memory fallbacks:",
      err.message,
    );
  });

  return client;
}

export function isRedisReady() {
  return client && _isConnected;
}

/**
 * Helper: get a JSON value from Redis.
 * Returns null if Redis is down or key doesn't exist.
 */
export async function redisGet(key) {
  if (!isRedisReady()) return null;
  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Helper: set a JSON value in Redis with an optional TTL (seconds).
 */
export async function redisSet(key, value, ttlSeconds = 0) {
  if (!isRedisReady()) return;
  try {
    const serialized = JSON.stringify(value);
    if (ttlSeconds > 0) {
      await client.setex(key, ttlSeconds, serialized);
    } else {
      await client.set(key, serialized);
    }
  } catch {
    // Silently ignore — Redis is optional
  }
}

/**
 * Helper: delete one or more keys from Redis.
 */
export async function redisDel(...keys) {
  if (!isRedisReady() || keys.length === 0) return;
  try {
    await client.del(...keys);
  } catch {
    // Silently ignore
  }
}

export default getRedisClient;
