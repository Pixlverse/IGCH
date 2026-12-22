import type { NextConfig } from 'next'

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
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
  },
  experimental: {
    // admin image/PDF uploads go through server actions (3 MB files + form overhead)
    serverActions: { bodySizeLimit: '4mb' },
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
      { source: '/specialities/pulmonology', destination: '/specialities/pulmonary-medicine', permanent: true },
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
