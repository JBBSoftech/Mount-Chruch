const rateLimit = require('express-rate-limit');
const { MemoryStore } = require('express-rate-limit');
// rate-limit-redis v3+ exports { RedisStore } (named export), not a default
// export — `require('rate-limit-redis')` alone gives you an object, not the
// class, which is what threw "RedisStore is not a constructor".
const { RedisStore } = require('rate-limit-redis');
const { getRedisClient } = require('../config/redis');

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
    this.redisStore = new RedisStore({
      sendCommand: (...args) => {
        const client = getRedisClient();
        if (!client || !client.isReady) {
          throw new Error('Redis not ready');
        }
        return client.sendCommand(args);
      },
      prefix,
    });
    this.memoryStore = new MemoryStore();
  }

  // express-rate-limit calls this once per limiter with the resolved options.
  // RedisStore.init() does async setup (loading a Lua script into Redis) and
  // express-rate-limit does NOT await this call — so if Redis isn't ready yet
  // (true at startup here, since this file loads before connectRedis() runs),
  // RedisStore.init() throws/rejects with nothing to catch it, crashing the
  // process. We swallow that here; increment()/decrement() already re-check
  // readiness on every call and fall back to memory, and RedisStore will
  // re-attempt its script load lazily once Redis is actually reachable.
  init(options) {
    this._options = options;
    try {
      const result = this.redisStore.init(options);
      if (result && typeof result.then === 'function') {
        result.catch(() => {
          // Redis not ready at init time — safe to ignore, per-request
          // increment()/decrement() calls handle the live fallback.
        });
      }
    } catch (err) {
      // Same reasoning as above for the synchronous-throw case.
    }
    if (typeof this.memoryStore.init === 'function') this.memoryStore.init(options);
  }

  _redisReady() {
    const client = getRedisClient();
    return !!(client && client.isReady);
  }

  async increment(key) {
    if (this._redisReady()) {
      try {
        return await this.redisStore.increment(key);
      } catch (err) {
        // Redis flaked mid-request — fail over to memory for this hit
        return this.memoryStore.increment(key);
      }
    }
    return this.memoryStore.increment(key);
  }

  async decrement(key) {
    if (this._redisReady()) {
      try {
        return await this.redisStore.decrement(key);
      } catch (err) {
        /* fall through to memory */
      }
    }
    return this.memoryStore.decrement(key);
  }

  async resetKey(key) {
    if (this._redisReady()) {
      try {
        await this.redisStore.resetKey(key);
      } catch (err) {
        /* ignore, still reset memory below */
      }
    }
    return this.memoryStore.resetKey(key);
  }

  async resetAll() {
    if (this._redisReady() && typeof this.redisStore.resetAll === 'function') {
      try {
        await this.redisStore.resetAll();
      } catch (err) {
        /* ignore */
      }
    }
    if (typeof this.memoryStore.resetAll === 'function') {
      return this.memoryStore.resetAll();
    }
  }
}

function createStore(prefix) {
  return new HybridStore(prefix);
}

// General API rate limit - 100 requests per 15 minutes per IP
const generalLimiter = rateLimit({
  store: createStore('rl:general:'),
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter rate limit for authentication endpoints - 20 requests per 15 minutes
const authLimiter = rateLimit({
  store: createStore('rl:auth:'),
  windowMs: 15 * 60 * 1000,
  max: 20, // kept strict on purpose — this is your brute-force defense
  message: {
    error: 'Too many authentication attempts, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit for form submissions - 100 requests per 15 minutes
const formLimiter = rateLimit({
  store: createStore('rl:form:'),
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    error: 'Too many form submissions, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit for file uploads - 10 requests per 15 minutes
const uploadLimiter = rateLimit({
  store: createStore('rl:upload:'),
  windowMs: 15 * 60 * 1000,
  max: 10, // fixed to match intent — uploads are expensive, keep tight
  message: {
    error: 'Too many file uploads, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  generalLimiter,
  authLimiter,
  formLimiter,
  uploadLimiter
};