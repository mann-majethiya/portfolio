import { eq } from 'drizzle-orm';
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { adminUsers } from '@/db/schema';
import { authConfig } from '@/lib/auth.config';
import { getDummyPasswordHash, verifyPassword } from '@/lib/password';
import { checkAndIncrementRateLimit, getClientIpFromHeaders, hashClientIp } from '@/lib/rate-limit';

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
export const GENERIC_LOGIN_ERROR = 'Invalid email or password, or account temporarily locked.';

const loginCredentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: 'Admin Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(rawCredentials, request) {
        // Per-IP login rate limit (10 attempts / 15 min) BEFORE any password check
        const ip = getClientIpFromHeaders(request?.headers);
        const rateLimitKey = hashClientIp(ip, 'login');
        const rateCheck = await checkAndIncrementRateLimit(rateLimitKey);
        if (!rateCheck.allowed) {
          return null;
        }

        const parsed = loginCredentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;
        const db = getDb();
        const now = new Date();

        const [user] = await db
          .select({
            id: adminUsers.id,
            email: adminUsers.email,
            passwordHash: adminUsers.passwordHash,
            failedAttempts: adminUsers.failedAttempts,
            lockedUntil: adminUsers.lockedUntil,
          })
          .from(adminUsers)
          .where(eq(adminUsers.email, email))
          .limit(1);

        // Equalize timing when account does not exist
        if (!user) {
          const dummyHash = await getDummyPasswordHash();
          await verifyPassword(dummyHash, password);
          return null;
        }

        // Reject while locked out, still running argon2 verify for timing parity
        if (user.lockedUntil && user.lockedUntil.getTime() > now.getTime()) {
          await verifyPassword(user.passwordHash, password);
          return null;
        }

        const valid = await verifyPassword(user.passwordHash, password);
        if (!valid) {
          const nextAttempts =
            user.lockedUntil && user.lockedUntil.getTime() <= now.getTime()
              ? 1
              : user.failedAttempts + 1;
          const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;

          await db
            .update(adminUsers)
            .set({
              failedAttempts: nextAttempts,
              lockedUntil: shouldLock ? new Date(now.getTime() + LOCKOUT_DURATION_MS) : null,
            })
            .where(eq(adminUsers.id, user.id));

          return null;
        }

        await db
          .update(adminUsers)
          .set({
            failedAttempts: 0,
            lockedUntil: null,
            lastLoginAt: now,
          })
          .where(eq(adminUsers.id, user.id));

        return {
          id: user.id,
          email: user.email,
        };
      },
    }),
  ],
});
