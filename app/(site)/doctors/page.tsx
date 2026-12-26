import { deptOptions } from '@/lib/content/format'
import { DoctorDirectory } from '@/components/doctors/DoctorDirectory'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { CtaBand } from '@/components/page/CtaBand'
import { HeroPhoto } from '@/components/page/HeroPhoto'
import { PageHero } from '@/components/page/PageHero'
import {
  getDoctors,
  getDoctorsPage,
  getLibrary,
  getSiteSettings,
  getSpecialities,
} from '@/lib/content'
import { searchKey } from '@/lib/content/format'
import { buildPageMetadata } from '@/lib/seo'

export async function generateMetadata() {
  const page = await getDoctorsPage()
  return buildPageMetadata(page.seo, '/doctors')
}

/** Doctor directory: search, speciality chips and filters, profile cards. */
export default async function DoctorsPage() {
  const [site, page, doctors, library, specialities] = await Promise.all([
    getSiteSettings(),
    getDoctorsPage(),
    getDoctors(),
    getLibrary(),
    getSpecialities(),
  ])
  // how many Wellness Library articles each doctor wrote
  const blogCounts: Record<string, number> = {}
  for (const article of library.articles)
    if (article.doctor)
      blogCounts[searchKey(article.doctor)] = (blogCounts[searchKey(article.doctor)] ?? 0) + 1
  const { hero } = page

  return (
    <main>
      <PageHero
        crumbs={hero.crumbs}
        title={hero.title}
        lead={hero.lead}
        leadPlacement={hero.image ? 'below' : 'side'}
        aside={hero.image && <HeroPhoto image={hero.image} />}
      />
      <DoctorDirectory
        copy={page.directory}
        labels={page.card}
        doctors={doctors.items}
        specialities={deptOptions(specialities.departments)}
        bookingHref={site.booking.href}
        blogCounts={blogCounts}
      />
      <CtaBand heading={page.cta.heading} site={site} />
      <RevealOnScroll />
    </main>
  )
}
