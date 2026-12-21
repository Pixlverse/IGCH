import type { MetadataRoute } from 'next'

import {
  getDepartmentPages,
  getDoctors,
  getLibrary,
  getNewsItems,
  getSiteSettings,
  SERVICE_PAGES,
} from '@/lib/content'

const PAGES = [
  '/about',
  '/specialities',
  '/doctors',
  '/facilities',
  '/news',
  '/wellness-library',
  '/careers',
  '/faq',
  ...Object.values(SERVICE_PAGES),
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [site, news, library, doctors, departments] = await Promise.all([
    getSiteSettings(),
    getNewsItems(),
    getLibrary(),
    getDoctors(),
    getDepartmentPages(),
  ])
  const url = process.env.NEXT_PUBLIC_SITE_URL || site.seo.siteUrl
  const abs = (path: string) => new URL(path, url).toString()
  const departmentPages = departments.map((page) => `/specialities/${page.slug}`)
  // items with a full story / article text have their own page
  const stories = [...news, ...library.articles]
    .map((item) => item.href)
    .filter((href) => href.startsWith('/news/') || href.startsWith('/wellness-library/'))
  const profiles = doctors.items
    .map((doctor) => doctor.href)
    .filter((href) => href.startsWith('/doctors/'))
  return [
    { url: abs('/'), changeFrequency: 'weekly', priority: 1 },
    ...[...PAGES, ...departmentPages, ...stories, ...profiles].map((path) => ({
      url: abs(path),
      changeFrequency: path === '/news' ? ('weekly' as const) : ('monthly' as const),
      priority: 0.8,
    })),
  ]
}
