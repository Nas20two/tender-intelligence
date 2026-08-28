/**
 * TE Evaluation Store
 *
 * Production: Vercel KV (Upstash Redis)
 * Local dev: in-memory fallback
 *
 * The evaluation session is serialised as JSON so it can survive
 * serverless cold starts in production.
 */

import { Redis } from '@upstash/redis';

const memoryStore = new Map<string, unknown>();

function hasRedisEnv(): boolean {
  return !!(
    (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
    (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
  );
}

function createRedis(): Redis | null {
  if (!hasRedisEnv()) return null;
  try {
    // Redis.fromEnv() supports both Upstash and Vercel KV env vars:
    // UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
    // KV_REST_API_URL / KV_REST_API_TOKEN
    return Redis.fromEnv();
  } catch {
    return null;
  }
}

const redis = createRedis();

function key(id: string): string {
  return `te:eval:${id}`;
}

/**
 * Read an evaluation session by id. Returns null if not found.
 */
export async function getEvaluation(id: string): Promise<unknown | null> {
  const k = key(id);

  if (redis) {
    const value = await redis.get<string>(k);
    if (value === null || value === undefined) return null;
    return JSON.parse(value);
  }

  return memoryStore.get(k) ?? null;
}

/**
 * Write an evaluation session by id.
 */
export async function setEvaluation(id: string, value: unknown): Promise<void> {
  const k = key(id);

  if (redis) {
    await redis.set(k, JSON.stringify(value));
  } else {
    memoryStore.set(k, value);
  }
}
