
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development",
  customWorkerDir: "worker",
  workboxOptions: {
    disableDevLogs: true,
    cleanupOutdatedCaches: true,
    clientsClaim: true,
    skipWaiting: true,
    runtimeCaching: [
      {
        // Critical APIs: NetworkFirst with 3s timeout
        urlPattern: /\/api\/v1\/(routine|announcements)/i,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'api-critical-cache',
          expiration: { maxEntries: 32, maxAgeSeconds: 24 * 60 * 60 }, // 24 hours
          networkTimeoutSeconds: 3, 
        },
      },
      {
        // Binaries and Realtime APIs: NetworkOnly
        urlPattern: /\/api\/v1\/(files|auth)/i,
        handler: 'NetworkOnly',
      },
      {
        // All other APIs: NetworkFirst with 5s timeout
        urlPattern: /\/api\/v1\/.*/i,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'api-general-cache',
          expiration: { maxEntries: 64, maxAgeSeconds: 24 * 60 * 60 },
          networkTimeoutSeconds: 5,
        },
      },
    ],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client', 'otplib', '@otplib/core', '@otplib/preset-default'],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      // ── 1. Security Headers (all routes) ──────────────────────────────
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },

      // ── 2. Static Assets (JS, CSS, Fonts) → Immutable 1 year ──────────
      // Next.js adds content hash to filenames; if content changes, filename changes
      {
        source: '/_next/static/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },

      // ── 3. Service Worker & Manifests: Never cache so updates take effect instantly ──
      {
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, max-age=0, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/firebase-messaging-sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, max-age=0, must-revalidate' },
        ],
      },
      {
        source: '/worker-:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, max-age=0, must-revalidate' },
        ],
      },
      {
        source: '/swe-worker-:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, max-age=0, must-revalidate' },
        ],
      },
      {
        source: '/manifest.webmanifest',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
        ],
      },
      {
        source: '/manifest.json',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
        ],
      },

      // ── 4. HTML Pages → Validate freshness (304 Not Modified) ─────────
      {
        source: '/((?!_next|api).*)',
        headers: [
          { key: 'Cache-Control', value: 'public, no-cache, must-revalidate' },
        ],
      },

      // ── 5. API: Auth / User / Push (sensitive, no cache) ──────────────
      {
        source: '/api/v1/auth/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
      {
        source: '/api/v1/profile/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
      {
        source: '/api/v1/push/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },

      // ── 6. API: Admin routes (no cache — mutations frequent) ──────────
      {
        source: '/api/v1/admin/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },

      // ── 7. API: Routine (changes rarely — 5 min cache + 1 hr stale) ───
      {
        source: '/api/v1/routine/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'public, max-age=300, stale-while-revalidate=3600' },
        ],
      },
      {
        source: '/api/v1/routine-weeks/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'public, max-age=300, stale-while-revalidate=3600' },
        ],
      },

      // ── 8. API: Announcements (1 min cache + 5 min stale) ─────────────
      {
        source: '/api/v1/announcements/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'public, max-age=60, stale-while-revalidate=300' },
        ],
      },

      // ── 9. API: Files / Exams (15 min cache + 1 hr stale) ─────────────
      {
        source: '/api/v1/files/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'public, max-age=900, stale-while-revalidate=3600' },
        ],
      },
      {
        source: '/api/v1/exams/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'public, max-age=900, stale-while-revalidate=3600' },
        ],
      },
      {
        source: '/api/v1/shared-drives/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'public, max-age=900, stale-while-revalidate=3600' },
        ],
      },

      // ── 10. API: Polls / Study Groups (5 min cache) ───────────────────
      {
        source: '/api/v1/polls/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'public, max-age=300, stale-while-revalidate=600' },
        ],
      },
      {
        source: '/api/v1/study-groups/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'public, max-age=300, stale-while-revalidate=600' },
        ],
      },

      // ── 11. API: Fallback (any unmatched API route → no cache) ────────
      {
        source: '/api/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
        ],
      },
    ]
  },
}

export default withPWA(nextConfig);

