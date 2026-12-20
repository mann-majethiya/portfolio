import type { NextAuthConfig } from 'next-auth';

export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60; // 8 hours

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Edge/proxy-safe Auth.js v5 base configuration (no DB driver or argon2 imports).
 */
export const authConfig = {
  pages: {
    signIn: '/admin/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: SESSION_MAX_AGE_SECONDS,
  },
  trustHost: process.env.AUTH_TRUST_HOST === 'true' || process.env.VERCEL === '1',
  cookies: {
    sessionToken: {
      name: isProduction ? '__Secure-authjs.session-token' : 'authjs.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: isProduction,
      },
    },
  },
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
      }
      if (user?.email) {
        token.email = user.email;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        if (typeof token.id === 'string') {
          session.user.id = token.id;
        }
        if (typeof token.email === 'string') {
          session.user.email = token.email;
        }
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
