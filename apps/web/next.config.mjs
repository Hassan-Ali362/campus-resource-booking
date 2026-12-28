import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Set only by the E2E build, where `npm run typecheck` and `npm run lint` run as their own steps.
const skipChecks = process.env.SKIP_BUILD_CHECKS === '1';
const here = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets the E2E build live next to a running dev server.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  transpilePackages: ['@campus/shared'],
  outputFileTracingRoot: path.join(here, '../..'),
  poweredByHeader: false,
  typescript: { ignoreBuildErrors: skipChecks },
  eslint: { ignoreDuringBuilds: skipChecks },
  // Keeps the build within small machines and free hosting tiers.
  experimental: { cpus: 1, webpackMemoryOptimizations: true },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
};

export default nextConfig;
