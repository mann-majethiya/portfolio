import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Official Next.js 16 Cache Components configuration for `'use cache'` + `cacheTag()`.
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
