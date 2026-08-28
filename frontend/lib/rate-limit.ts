/**
 * Shared rate limiter for Tender Intelligence API endpoints.
 *
 * Simple in-memory rate limiter per-IP. On Vercel's serverless
 * architecture this is per-instance, not global — but it's still
 * better than nothing.
 *
 * Usage:
 *   import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';
 *   const key = getRateLimitKey(req);
 *   const { allowed, remaining } = checkRateLimit(key, { maxRequests: 10, windowMs: 60000 });
 *   if (!allowed) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
 */

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const DEFAULT_CONFIG: RateLimitConfig = {
  maxRequests: 10,      // 10 requests per window
  windowMs: 60_000,     // 1 minute window
};

// Per-IP hit map: Map<ip, { count, resetAt }>
const hitMap = new Map<string, { count: number; resetAt: number }>();

// Cleanup counter — purge stale entries every 100 writes
let cleanupCounter = 0;

function cleanup() {
  cleanupCounter++;
  if (cleanupCounter % 100 !== 0) return;
  const now = Date.now();
  for (const [key, entry] of hitMap) {
    if (now > entry.resetAt) hitMap.delete(key);
  }
}

/**
 * Extract the client IP from a Request object.
 */
export function getRateLimitKey(req: Request): string {
  // In Vercel, x-forwarded-for is set by the edge network
  const forwarded = (req.headers.get('x-forwarded-for') || '').split(',')[0]?.trim();
  return forwarded || 'unknown';
}

/**
 * Check if a request is within rate limits.
 * Returns { allowed, remaining, resetAt }.
 */
export function checkRateLimit(
  key: string,
  config: Partial<RateLimitConfig> = {}
): RateLimitResult {
  const { maxRequests, windowMs } = { ...DEFAULT_CONFIG, ...config };
  const now = Date.now();
  const entry = hitMap.get(key);

  if (!entry || now > entry.resetAt) {
    // First request or window expired — reset
    hitMap.set(key, { count: 1, resetAt: now + windowMs });
    cleanup();
    return { allowed: true, remaining: maxRequests - 1, resetAt: now + windowMs };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count++;
  return { allowed: true, remaining: maxRequests - entry.count, resetAt: entry.resetAt };
}