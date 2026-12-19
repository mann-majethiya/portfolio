import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export type DbClient = NeonHttpDatabase<typeof schema>;

let cachedDb: DbClient | null = null;

/**
 * Lazy runtime database getter using Neon's serverless HTTP driver (`DATABASE_URL`).
 *
 * IMPORTANT: `neon-http` does NOT support `db.transaction()`.
 * - Use `getDb()` for reads and single-statement writes.
 * - For atomic multi-statement writes, use `db.batch([...])` or switch to Neon's WebSocket driver.
 */
export function getDb(): DbClient {
  if (cachedDb) return cachedDb;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not configured. Add it to .env.local or Vercel env vars.');
  }

  const sql = neon(url);
  cachedDb = drizzle({ client: sql, schema });
  return cachedDb;
}
