import type { NextConfig } from 'next';

const cspEnforce = process.env.CSP_ENFORCE === 'true';
const cspHeaderName = cspEnforce
  ? 'Content-Security-Policy'
  : 'Content-Security-Policy-Report-Only';

const baseCspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com https://i.ytimg.com",
  "media-src 'self' https://*.public.blob.vercel-storage.com",
  'frame-src https://www.youtube-nocookie.com',
  "font-src 'self' data:",
  "connect-src 'self' https://*.public.blob.vercel-storage.com https://vercel.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
];

const globalCsp = [...baseCspDirectives, "frame-ancestors 'self'"].join('; ');
const restrictedCsp = [...baseCspDirectives, "frame-ancestors 'none'"].join('; ');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['@node-rs/argon2'],
  // Official Next.js 16 Cache Components configuration for `'use cache'` + `cacheTag()`.
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'kdg178cqpd5hfixp.public.blob.vercel-storage.com',
      },
      {
        protocol: 'https',
        hostname: '*.public.blob.vercel-storage.com',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
          { key: cspHeaderName, value: globalCsp },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: cspHeaderName, value: restrictedCsp },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
      {
        source: '/preview/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: cspHeaderName, value: restrictedCsp },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
      {
        source: '/styleguide',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/styleguide/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
};

export default nextConfig;
