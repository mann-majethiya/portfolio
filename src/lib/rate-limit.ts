import crypto from 'node:crypto';
import { lt, sql } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { rateLimits } from '@/db/schema';

export const LOGIN_RATE_LIMIT_MAX = 10;
export const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Extract the client IP safely from Vercel/proxy headers.
 * Falls back to `'unknown'` when headers are absent (e.g. direct local invocation).
 */
export function getClientIpFromHeaders(headers?: Headers | null): string {
  if (!headers) return 'unknown';
  const vercelIp = headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  if (vercelIp) return vercelIp;
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}

/**
 * Hash the client IP with `AUTH_SECRET` so raw IP addresses are never stored in Postgres.
 */
export function hashClientIp(ip: string, scope = 'login'): string {
  const secret = process.env.AUTH_SECRET || 'fallback-rate-limit-key-missing-auth-secret';
  const digest = crypto.createHmac('sha256', secret).update(`${scope}:${ip}`).digest('hex');
  return `${scope}:${digest}`;
}

/**
 * Atomic Postgres fixed-window rate limiter (`INSERT ... ON CONFLICT DO UPDATE`).
 * Also cleans up expired rows opportunistically.
 */
export async function checkAndIncrementRateLimit(
  key: string,
  options?: { max?: number; windowMs?: number; now?: Date },
): Promise<{ allowed: boolean; count: number; resetAt: Date }> {
  const max = options?.max ?? LOGIN_RATE_LIMIT_MAX;
  const windowMs = options?.windowMs ?? LOGIN_RATE_LIMIT_WINDOW_MS;
  const now = options?.now ?? new Date();
  const nextReset = new Date(now.getTime() + windowMs);

  const db = getDb();

  // Cleanup expired rows first (keep table tiny)
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));

  const [row] = await db
    .insert(rateLimits)
    .values({
      key,
      count: 1,
      resetAt: nextReset,
    })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN ${nextReset} ELSE ${rateLimits.resetAt} END`,
      },
    })
    .returning();

  const count = row?.count ?? 1;
  const resetAt = row?.resetAt ?? nextReset;
  return {
    allowed: count <= max,
    count,
    resetAt,
  };
}
