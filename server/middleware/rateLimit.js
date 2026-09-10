const ApiError = require('../utils/ApiError');

const stores = new Map();

function prune(store, now) {
  if (store.size < 200) return;
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

/**
 * Lightweight in-memory rate limiter. Suitable for a single Node process.
 * Skipped in tests unless TEST_RATE_LIMIT=1 so auth specs can exercise the flow.
 */
function rateLimit({ windowMs, max, keyFn, message, code = 'RATE_LIMITED' }) {
  const store = new Map();
  const id = `${windowMs}:${max}:${message}`;
  stores.set(id, store);

  return function rateLimitMiddleware(req, res, next) {
    if (process.env.NODE_ENV === 'test' && process.env.TEST_RATE_LIMIT !== '1') {
      return next();
    }

    const now = Date.now();
    prune(store, now);
    const key = keyFn(req);
    let entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      store.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfter));
      return next(new ApiError(429, message || 'Too many requests. Please try again later.', undefined, code));
    }

    next();
  };
}

function clientKey(req) {
  return req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
}

function emailFromBody(req) {
  return String(req.body?.email || '')
    .trim()
    .toLowerCase();
}

function resetRateLimitStores() {
  for (const store of stores.values()) store.clear();
}

module.exports = { rateLimit, clientKey, emailFromBody, resetRateLimitStores };
