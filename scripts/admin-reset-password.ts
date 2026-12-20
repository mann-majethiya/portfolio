import 'dotenv/config';
import { config as loadEnv } from 'dotenv';
import { neon } from '@neondatabase/serverless';
import { eq } from 'drizzle-orm';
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

  const rawEmail = await promptText('Admin email: ');
  const parsedEmail = emailSchema.safeParse(rawEmail);
  if (!parsedEmail.success) {
    console.error(`Error: ${parsedEmail.error.issues[0]?.message ?? 'Invalid email.'}`);
    process.exit(1);
  }

  const sql = neon(connectionString);
  const db = drizzle(sql);

  const [user] = await db
    .select({ id: adminUsers.id, email: adminUsers.email })
    .from(adminUsers)
    .where(eq(adminUsers.email, parsedEmail.data))
    .limit(1);

  if (!user) {
    console.error(`Error: No admin account found for ${parsedEmail.data}.`);
    process.exit(1);
  }

  const password = await promptHidden(`New password (min ${MIN_PASSWORD_LENGTH} characters): `);
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Error: Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    process.exit(1);
  }

  const confirm = await promptHidden('Confirm new password: ');
  if (password !== confirm) {
    console.error('Error: Passwords do not match.');
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  await db
    .update(adminUsers)
    .set({
      passwordHash,
      failedAttempts: 0,
      lockedUntil: null,
    })
    .where(eq(adminUsers.id, user.id));

  console.log(`Password updated and lockout cleared for ${user.email}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : 'Failed to reset password.');
  process.exit(1);
});
