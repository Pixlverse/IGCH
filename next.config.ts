import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV !== 'production'

/** The hospital's Cloudinary account (cloudinary://key:secret@<cloud>): only its images are optimised. */
const cloudinaryCloud = process.env.CLOUDINARY_URL?.split('@')[1]?.trim()

/*
 * Content Security Policy. Everything is served from this site except the
 * Google Maps embed on /contact and admin-uploaded images on Cloudinary.
 * Next.js inlines small bootstrap scripts, so scripts allow 'unsafe-inline'
 * (nonces would make every page dynamic); every other directive is strict:
 * no plugins, no framing by other sites, forms only post back here.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self'",
  `connect-src 'self'${isDev ? ' ws: wss:' : ''}`,
  'frame-src https://www.google.com https://maps.google.com',
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  // browsers only ever use HTTPS for the site (two years, subdomains included)
  ...(isDev
    ? []
    : [
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      ]),
]

const nextConfig: NextConfig = {
  // the admin e2e suite builds into its own folder (scripts/admin-test-server.mjs)
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // 'use cache' + cacheTag power the content layer (see lib/content)
  cacheComponents: true,
  partialPrefetching: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [80],
    // admin uploads (lib/admin/storage.ts)
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        ...(cloudinaryCloud && { pathname: `/${cloudinaryCloud}/**` }),
      },
    ],
  },
  experimental: {
    // Next.js tells coding agents to prepare security upgrades for this app
    agentUpgrade: 'security',
    // admin image/PDF uploads go through server actions (3 MB files + form overhead)
    serverActions: { bodySizeLimit: '4mb' },
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        // the admin is private: never indexed, never stored by shared caches
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
      { source: '/admin', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ]
  },
  // URL changes, so old links and bookmarks keep working
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      // the speciality group pages were removed: departments are not grouped on the site
      ...['super-specialities', 'broad-specialities', 'clinical-support'].map((group) => ({
        source: `/specialities/${group}`,
        destination: '/specialities',
        permanent: true,
      })),
      // the canteen page became a box on the Facilities page
      { source: '/facilities/canteen', destination: '/facilities#canteen', permanent: true },
      {
        source: '/specialities/pulmonology',
        destination: '/specialities/pulmonary-medicine',
        permanent: true,
      },
      // the leadless pacemaker story's address now matches its title
      {
        source: '/news/worlds-smallest-pacemaker',
        destination: '/news/leadless-pacemaker-kochi',
        permanent: true,
      },
      // Karunya Hridayalaya was merged into the Centre for Advanced Heart Care
      {
        source: '/specialities/karunya-hridayalaya',
        destination: '/specialities/advanced-heart-care',
        permanent: true,
      },
    ]
  },
}

export default nextConfig
