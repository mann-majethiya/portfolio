import NextAuth from 'next-auth';
import { NextResponse } from 'next/server';
import { authConfig } from '@/lib/auth.config';

const { auth } = NextAuth(authConfig);

function applyAdminHeaders(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store, max-age=0');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  return response;
}

/**
 * Next.js 16 proxy layer protecting `/admin/**`.
 * `/admin/login` stays accessible; `/api/auth/**` is outside the matcher.
 * Note: Proxy is Layer 1 only — every panel layout, Server Action, and Route Handler
 * also calls `requireAdmin()` / `requireAdminSession()` directly.
 */
export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const isLoginPage = pathname === '/admin/login';

  if (isLoginPage) {
    return applyAdminHeaders(NextResponse.next());
  }

  if (!req.auth?.user?.email) {
    const loginUrl = new URL('/admin/login', req.nextUrl.origin);
    const nextPath = `${pathname}${search}`;
    if (
      (nextPath.startsWith('/admin') || nextPath.startsWith('/preview')) &&
      !nextPath.startsWith('//')
    ) {
      loginUrl.searchParams.set('next', nextPath);
    }
    return applyAdminHeaders(NextResponse.redirect(loginUrl));
  }

  return applyAdminHeaders(NextResponse.next());
});

export const config = {
  matcher: ['/admin/:path*', '/preview/:path*'],
};
