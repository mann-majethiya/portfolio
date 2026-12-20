import 'dotenv/config';
import { config as loadEnv } from 'dotenv';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { z } from 'zod';
import { adminUsers } from '../src/db/schema';
import { hashPassword, MIN_PASSWORD_LENGTH } from '../src/lib/password';
import { promptHidden, promptText } from './_prompt';

loadEnv({ path: '.env.local', override: false });

const emailSchema = z.string().trim().toLowerCase().email('Please enter a valid email address.');

async function main() {
  const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('Error: DATABASE_URL_UNPOOLED (or DATABASE_URL) is not set.');
    process.exit(1);
  }

  const sql = neon(connectionString);
  const db = drizzle(sql);

  // Refuse if an admin account already exists (single-admin policy).
  const existing = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
  if (existing.length > 0) {
    console.error(
      'Error: An admin account already exists. Use `pnpm admin:reset-password` to update it.',
    );
    process.exit(1);
  }

  const rawEmail = process.env.ADMIN_EMAIL?.trim() || (await promptText('Admin email: '));
  const parsedEmail = emailSchema.safeParse(rawEmail);
  if (!parsedEmail.success) {
    console.error(`Error: ${parsedEmail.error.issues[0]?.message ?? 'Invalid email.'}`);
    process.exit(1);
  }

  const password = await promptHidden(`Password (min ${MIN_PASSWORD_LENGTH} characters): `);
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Error: Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    process.exit(1);
  }

  const confirm = await promptHidden('Confirm password: ');
  if (password !== confirm) {
    console.error('Error: Passwords do not match.');
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  await db.insert(adminUsers).values({
    email: parsedEmail.data,
    passwordHash,
    failedAttempts: 0,
    lockedUntil: null,
  });

  console.log(`Admin account created for ${parsedEmail.data}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'Failed to create admin account.');
  process.exit(1);
});
