import NextAuth from 'next-auth';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { sql } from 'drizzle-orm';
import { authConfig } from '@/lib/auth.config';
import { getDb } from '@/db/client';

const { auth } = NextAuth(authConfig);

const STATIC_PUBLIC_PATHS = new Set([
  '/favicon.ico',
  '/icon',
  '/apple-icon',
  '/opengraph-image',
  '/sitemap.xml',
  '/robots.txt',
  '/admin-icon.svg',
]);

const SINGLE_SEGMENT_RE = /^\/([^/]+)$/;
const FILE_EXT_RE = /\.[a-z0-9]+$/i;

function applyAdminHeaders(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store, max-age=0');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Content-Security-Policy', "frame-ancestors 'none'");
  return response;
}

function buildNotFoundResponse(): NextResponse {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="theme-color" content="#0c0c0c" />
  <title>404 — Page Not Found</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: #0c0c0c; color: #e9e4da; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    main { min-height: 100vh; display: flex; align-items: center; padding: 72px 24px; }
    .wrap { width: 100%; max-width: 1328px; margin: 0 auto; display: flex; flex-direction: column; align-items: flex-start; gap: 24px; }
    .eyebrow { color: #f04a1e; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; }
    h1 { margin: 0; font-family: Impact, "Arial Narrow", sans-serif; font-size: clamp(48px, 10vw, 120px); line-height: 0.92; font-weight: 400; letter-spacing: -0.01em; text-transform: uppercase; }
    p { margin: 0; color: #8f8a80; font-size: 16px; line-height: 1.7; max-width: 648px; }
    a { display: inline-flex; align-items: center; background: #f04a1e; color: #0c0c0c; text-decoration: none; font-size: 13px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; padding: 14px 24px; border-radius: 2px; }
    a:focus-visible { outline: 2px solid #f04a1e; outline-offset: 3px; }
  </style>
</head>
<body>
  <main>
    <div class="wrap">
      <div class="eyebrow">404 — NOT FOUND</div>
      <h1>PAGE NOT FOUND</h1>
      <p>This page doesn&rsquo;t exist or has moved.</p>
      <a href="/">BACK TO HOME &rarr;</a>
    </div>
  </main>
</body>
</html>`;

  return new NextResponse(html, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

async function isPublishedPublicSlug(slug: string): Promise<boolean> {
  if (!process.env.DATABASE_URL) return true;
  const db = getDb();
  const result = await db.execute(sql`
    SELECT 1 AS ok
    FROM disciplines
    WHERE slug = ${slug} AND visible = true
    UNION ALL
    SELECT 1 AS ok
    FROM pages
    WHERE slug = ${slug} AND status = 'published'
    LIMIT 1
  `);
  return result.rows.length > 0;
}

/**
 * Auth.js wrapper protecting `/admin/**` and `/preview/**`.
 * `/admin/login` stays accessible; `/api/auth/**` is outside the matcher.
 * Note: Proxy is Layer 1 only — every panel layout, Server Action, and Route Handler
 * also calls `requireAdmin()` / `requireAdminSession()` directly.
 */
const authProxy = auth((req) => {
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

/**
 * Next.js 16 proxy layer:
 * 1. Protects `/admin/**` and `/preview/**` with Auth.js + strict admin headers.
 * 2. Redirects trailing slashes and uppercase public slugs to canonical lowercase with 308.
 * 3. Returns a real first-hit HTTP 404 (with noindex) for unknown/draft/unpublished
 *    single-segment slugs so `cacheComponents` never serves a soft-404 on first request.
 */
export async function proxy(req: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = req.nextUrl;

  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    STATIC_PUBLIC_PATHS.has(pathname) ||
    FILE_EXT_RE.test(pathname)
  ) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/admin') || pathname.startsWith('/preview')) {
    return authProxy(req, event as unknown as { params: Promise<Record<string, string>> });
  }

  // Canonical 308 redirect for trailing slashes (except root) and uppercase slugs.
  let canonicalPath = pathname;
  if (canonicalPath.length > 1 && canonicalPath.endsWith('/')) {
    canonicalPath = canonicalPath.replace(/\/+$/, '') || '/';
  }
  const loweredPath = canonicalPath.toLowerCase();
  if (loweredPath !== pathname) {
    const target = req.nextUrl.clone();
    target.pathname = loweredPath;
    target.search = search;
    return NextResponse.redirect(target, 308);
  }

  // Block removed /styleguide route immediately with a strict 404.
  if (canonicalPath === '/styleguide' || canonicalPath.startsWith('/styleguide/')) {
    return buildNotFoundResponse();
  }

  // For single-segment public slugs, confirm existence in Postgres before streaming
  // so brand-new unknown/draft slugs return HTTP 404 on the very first request.
  const singleSegment = SINGLE_SEGMENT_RE.exec(canonicalPath);
  if (singleSegment && (req.method === 'GET' || req.method === 'HEAD')) {
    const slug = decodeURIComponent(singleSegment[1]!);
    try {
      const exists = await isPublishedPublicSlug(slug);
      if (!exists) {
        return buildNotFoundResponse();
      }
    } catch {
      // Fail open on unexpected transient DB error so valid cached pages keep serving.
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api/|_next/static|_next/image).*)'],
};
