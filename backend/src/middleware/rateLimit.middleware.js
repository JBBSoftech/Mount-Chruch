const rateLimit = require("express-rate-limit");
const { MemoryStore } = require("express-rate-limit");
// rate-limit-redis v3+ exports { RedisStore } (named export), not a default
// export — `require('rate-limit-redis')` alone gives you an object, not the
// class, which is what threw "RedisStore is not a constructor".
const { RedisStore } = require("rate-limit-redis");
const { getRedisClient } = require("../config/redis");

/**
 * HybridStore
 * -----------
 * Wraps a RedisStore + MemoryStore pair and picks between them on EVERY
 * request by calling getRedisClient() fresh each time (never cached).
 *
 * This fixes a real timing bug in this project: rateLimit.middleware.js is
 * require()'d at the top of server.js, which runs synchronously BEFORE
 * connectRedis() is awaited inside startServer(). Any "check Redis once at
 * module load" approach would permanently lock these limiters to in-memory
 * mode, even after Redis successfully connects a moment later.
 *
 * With HybridStore, readiness is re-checked per request, so:
 *  - During startup (before Redis connects) -> falls back to MemoryStore.
 *  - Once Redis connects -> automatically switches to RedisStore.
 *  - If Redis drops later -> automatically falls back again.
 *
 * Trade-off: counts made while on the "wrong" store aren't shared across
 * instances until Redis is ready. This is acceptable for a few seconds at
 * boot, but means: don't run multiple instances/pods without Redis actually
 * being up, or per-instance memory counts will let more traffic through
 * than intended (see note in the main server.js comments).
 */
class HybridStore {
  constructor(prefix) {
    this.prefix = prefix;
    this.memoryStore = new MemoryStore();
    this._redisStore = null;
    this._options = null;
    this._lastWarn = 0;
  }

  init(options) {
    this._options = options;
    this.memoryStore.init?.(options);
    // RedisStore is created lazily in _redis(), once Redis is connected.
  }

  _ready() {
    const client = getRedisClient();
    return !!(client && client.isReady);
  }

  // Returns a RedisStore if Redis is ready, otherwise null.
  _redis() {
    if (!this._ready()) return null;
    if (!this._redisStore) {
      this._redisStore = new RedisStore({
        prefix: this.prefix,
        sendCommand: (...args) => getRedisClient().sendCommand(args),
      });
      this._redisStore.init?.(this._options); // pass windowMs etc.
    }
    return this._redisStore;
  }

  _warnFallback(err) {
    const now = Date.now();
    if (now - this._lastWarn > 60_000) {
      // at most once a minute
      this._lastWarn = now;
      console.warn(
        `[rate-limit] ${this.prefix} using in-memory store (Redis unavailable)` +
          (err ? `: ${err.message}` : ""),
      );
    }
  }

  async increment(key) {
    const redis = this._redis();
    if (redis) {
      try {
        return await redis.increment(key);
      } catch (err) {
        this._warnFallback(err);
      }
    } else {
      this._warnFallback();
    }
    return this.memoryStore.increment(key);
  }

  async decrement(key) {
    const redis = this._redis();
    if (redis) {
      try {
        return await redis.decrement(key);
      } catch {
        /* fall through */
      }
    }
    return this.memoryStore.decrement(key);
  }

  async resetKey(key) {
    const redis = this._redis();
    if (redis) {
      try {
        await redis.resetKey(key);
      } catch {
        /* ignore */
      }
    }
    return this.memoryStore.resetKey(key);
  }

  async resetAll() {
    const redis = this._redis();
    if (redis?.resetAll) {
      try {
        await redis.resetAll();
      } catch {
        /* ignore */
      }
    }
    return this.memoryStore.resetAll?.();
  }
}

function createStore(prefix) {
  return new HybridStore(prefix);
}

// Skip rate limits only for local Playwright tests.
// Production rate limits are never bypassed.
function skipRateLimit(req) {
  const isPlaywrightTest =
    process.env.NODE_ENV === "development" &&
    process.env.PLAYWRIGHT_TEST_MODE === "true";

  const ip = req.ip || "";

  const isLoopback = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip);

  return isPlaywrightTest && isLoopback;
}

// General API rate limit - 100 requests per 15 minutes per IP
const generalLimiter = rateLimit({
  store: createStore("rl:general:"),
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  skip: (req) =>
    skipRateLimit(req) || ["GET", "HEAD", "OPTIONS"].includes(req.method),
  message: {
    error: "Too many requests from this IP, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter rate limit for authentication endpoints - 20 requests per 15 minutes
const authLimiter = rateLimit({
  store: createStore("rl:auth:"),
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  skip: (req) =>
    skipRateLimit(req) || ["GET", "HEAD", "OPTIONS"].includes(req.method),
  message: {
    error: "Too many authentication attempts, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit for form submissions - 100 requests per 15 minutes
const formLimiter = rateLimit({
  store: createStore("rl:form:"),
  windowMs: 15 * 60 * 1000,
  max: 100,
  skip: (req) =>
    skipRateLimit(req) || ["GET", "HEAD", "OPTIONS"].includes(req.method),
  message: {
    error: "Too many form submissions, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit for read-only API requests - 300 requests per 15 minutes
const isProd = process.env.NODE_ENV === "production";

const readLimiter = rateLimit({
  store: createStore("rl:read:"),
  windowMs: 15 * 60 * 1000,
  limit: 1500, // `limit` replaces `max` in express-rate-limit v7+
  skip: (req) =>
    !isProd || // no read limiting in dev
    skipRateLimit(req) ||
    !["GET", "HEAD"].includes(req.method),
  message: {
    error: "Too many read requests, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit for file uploads - 10 requests per 15 minutes
const uploadLimiter = rateLimit({
  store: createStore("rl:upload:"),
  windowMs: 15 * 60 * 1000,
  limit: 60,
  skip: (req) =>
    skipRateLimit(req) || ["GET", "HEAD", "OPTIONS"].includes(req.method),
  message: {
    error: "Too many file uploads, please try again later.",
    retryAfter: "15 minutes",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  generalLimiter,
  authLimiter,
  formLimiter,
  readLimiter,
  uploadLimiter,
};
