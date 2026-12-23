// Simple in-memory rate limiter
// Note: This resets on server restart and doesn't work across multiple instances
// For production at scale, consider using Redis-based rate limiting

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Clean up old entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt < now) {
      store.delete(key);
    }
  }
}, 60000); // Clean every minute

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

export function rateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now();
  const key = identifier;

  let entry = store.get(key);

  // If no entry or window expired, create new entry
  if (!entry || entry.resetAt < now) {
    entry = {
      count: 1,
      resetAt: now + config.windowMs,
    };
    store.set(key, entry);
    return {
      success: true,
      remaining: config.maxRequests - 1,
      resetAt: entry.resetAt,
    };
  }

  // Increment count
  entry.count++;

  if (entry.count > config.maxRequests) {
    return {
      success: false,
      remaining: 0,
      resetAt: entry.resetAt,
    };
  }

  return {
    success: true,
    remaining: config.maxRequests - entry.count,
    resetAt: entry.resetAt,
  };
}

// Get the client IP as seen by our reverse proxy.
// Apache and nginx APPEND the connecting address to X-Forwarded-For, so only the
// last entry is trustworthy; everything before it, and X-Real-IP (which our
// proxies don't set), is whatever the client sent.
// Behind a CDN the last entry is the CDN's address unless the proxy restores the
// real one (mod_remoteip / ngx_http_realip_module) - see README.
export function getClientIp(request: { headers: Pick<Headers, "get"> }): string {
  return request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}
