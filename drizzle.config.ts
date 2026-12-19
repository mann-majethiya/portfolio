import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

// Load local env vars when running CLI commands (no-op if .env.local does not exist).
loadEnv({ path: '.env.local' });

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    // Migrations require Neon's direct (unpooled) connection string.
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? '',
  },
});
