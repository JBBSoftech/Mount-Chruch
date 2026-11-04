// Simple in-memory cache for frequently accessed data
const cache = new Map();

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds

const cacheMiddleware = (req, res, next) => {
  // Add cache methods to response object
  res.cache = {
    get: (key) => {
      const cached = cache.get(key);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.data;
      }
      cache.delete(key);
      return null;
    },
    set: (key, data) => {
      cache.set(key, {
        data,
        timestamp: Date.now()
      });
    },
    clear: (key) => {
      if (key) {
        cache.delete(key);
      } else {
        cache.clear();
      }
    }
  };

  next();
};

// Clean up expired cache every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of cache.entries()) {
    if (now - value.timestamp >= CACHE_TTL) {
      cache.delete(key);
    }
  }
}, 10 * 60 * 1000); // 10 minutes

module.exports = cacheMiddleware;
