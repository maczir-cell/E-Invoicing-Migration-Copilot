/**
 * Rate Limiting
 * Uses Upstash Redis in production, in-memory fallback for development
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { isUpstashEnabled } from "./config";
import logger from "./logger";

// In-memory storage for development
const inMemoryStore = new Map<
  string,
  { count: number; resetTime: number }
>();

// Clean up expired entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of inMemoryStore.entries()) {
    if (value.resetTime < now) {
      inMemoryStore.delete(key);
    }
  }
}, 60000); // Clean every minute

// Rate limit configurations
export const rateLimitConfigs = {
  // API routes
  api: { requests: 100, window: "1m" as const },
  // Auth routes (login/signup)
  auth: { requests: 10, window: "1m" as const },
  // Import operations (expensive)
  import: { requests: 10, window: "5m" as const },
  // Export operations (expensive)
  export: { requests: 20, window: "5m" as const },
  // Webhook endpoints
  webhook: { requests: 100, window: "1m" as const },
};

export type RateLimitType = keyof typeof rateLimitConfigs;

// Create Upstash rate limiter if configured
function createUpstashRateLimiter(type: RateLimitType) {
  if (!isUpstashEnabled()) {
    return null;
  }

  const config = rateLimitConfigs[type];
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });

  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(config.requests, config.window),
    analytics: true,
    prefix: `ratelimit:${type}`,
  });
}

// In-memory rate limiter fallback
async function inMemoryRateLimit(
  identifier: string,
  type: RateLimitType
): Promise<{ success: boolean; remaining: number; reset: number }> {
  const config = rateLimitConfigs[type];
  const key = `${type}:${identifier}`;
  const now = Date.now();
  const windowMs = parseWindow(config.window);

  const existing = inMemoryStore.get(key);

  if (!existing || existing.resetTime < now) {
    // New window
    inMemoryStore.set(key, {
      count: 1,
      resetTime: now + windowMs,
    });
    return {
      success: true,
      remaining: config.requests - 1,
      reset: now + windowMs,
    };
  }

  if (existing.count >= config.requests) {
    return {
      success: false,
      remaining: 0,
      reset: existing.resetTime,
    };
  }

  existing.count++;
  return {
    success: true,
    remaining: config.requests - existing.count,
    reset: existing.resetTime,
  };
}

function parseWindow(window: string): number {
  const match = window.match(/^(\d+)([smhd])$/);
  if (!match) return 60000; // Default 1 minute

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    case "d":
      return value * 24 * 60 * 60 * 1000;
    default:
      return 60000;
  }
}

// Cache for Upstash rate limiters
const rateLimiterCache = new Map<RateLimitType, Ratelimit | null>();

function getRateLimiter(type: RateLimitType): Ratelimit | null {
  if (!rateLimiterCache.has(type)) {
    rateLimiterCache.set(type, createUpstashRateLimiter(type));
  }
  return rateLimiterCache.get(type)!;
}

/**
 * Check rate limit for an identifier
 * Returns success status, remaining requests, and reset time
 */
export async function checkRateLimit(
  identifier: string,
  type: RateLimitType = "api"
): Promise<{
  success: boolean;
  remaining: number;
  reset: number;
  limit: number;
}> {
  const config = rateLimitConfigs[type];

  try {
    const upstashLimiter = getRateLimiter(type);

    if (upstashLimiter) {
      const result = await upstashLimiter.limit(identifier);
      return {
        success: result.success,
        remaining: result.remaining,
        reset: result.reset,
        limit: config.requests,
      };
    }

    // Fallback to in-memory
    const result = await inMemoryRateLimit(identifier, type);
    return {
      ...result,
      limit: config.requests,
    };
  } catch (error) {
    // On error, allow the request but log the issue
    logger.error({ error, identifier, type }, "Rate limit check failed");
    return {
      success: true,
      remaining: config.requests,
      reset: Date.now() + 60000,
      limit: config.requests,
    };
  }
}

/**
 * Rate limit headers for HTTP responses
 */
export function rateLimitHeaders(result: {
  remaining: number;
  reset: number;
  limit: number;
}): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.reset / 1000)),
  };
}

/**
 * Get identifier from request (IP or user ID)
 */
export function getIdentifier(
  request: Request,
  userId?: string
): string {
  if (userId) {
    return `user:${userId}`;
  }

  // Try to get IP from various headers
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return `ip:${forwarded.split(",")[0].trim()}`;
  }

  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return `ip:${realIp}`;
  }

  // Fallback to a generic identifier
  return "ip:unknown";
}
