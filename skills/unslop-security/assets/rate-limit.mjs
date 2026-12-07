// rate-limit: a small sliding-window rate limiter to copy into a Node server.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies. It keeps counts in memory, which is right for one process.
// With several processes or servers, keep the same logic and store the hits in Redis,
// or limit at the proxy or CDN instead (see rate-limits.md).

export function createLimiter({ limit, windowMs, now = Date.now }) {
  if (!(limit > 0) || !(windowMs > 0)) throw new Error("limit and windowMs must be positive");
  const hits = new Map(); // key -> timestamps of recent hits, oldest first

  function recent(key, time) {
    const list = (hits.get(key) || []).filter((stamp) => stamp > time - windowMs);
    if (list.length) hits.set(key, list);
    else hits.delete(key);
    return list;
  }

  return {
    // Counts one attempt for `key` and says whether it is allowed.
    check(key) {
      const time = now();
      const list = recent(key, time);
      if (list.length >= limit) {
        return { allowed: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil((list[0] + windowMs - time) / 1000)) };
      }
      list.push(time);
      hits.set(key, list);
      return { allowed: true, remaining: limit - list.length, retryAfterSeconds: 0 };
    },
    // Clears the count, for example after a successful sign-in.
    reset(key) {
      hits.delete(key);
    },
    // Drops expired keys. Call it on a timer so the map cannot grow without bound.
    sweep() {
      const time = now();
      for (const key of [...hits.keys()]) recent(key, time);
      return hits.size;
    },
  };
}

// Express-style middleware. `keyFor` picks what to count: the IP for anonymous routes,
// the account for sign-in, or both by calling this twice with two limiters.
export function rateLimit(limiter, keyFor = (req) => req.ip) {
  return (req, res, next) => {
    const result = limiter.check(String(keyFor(req)));
    if (result.allowed) return next();
    res.statusCode = 429;
    res.setHeader("Retry-After", String(result.retryAfterSeconds));
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Too many attempts. Try again later." }));
  };
}
