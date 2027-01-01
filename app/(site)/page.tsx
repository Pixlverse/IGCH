import { Suspense } from 'react'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { Blogs } from '@/components/sections/Blogs'
import { Centres } from '@/components/sections/Centres'
import { Coop } from '@/components/sections/Coop'
import { Doctors } from '@/components/sections/Doctors'
import { Facilities } from '@/components/sections/Facilities'
import { Guide } from '@/components/sections/Guide'
import { Hero } from '@/components/sections/Hero'
import { NewsCards } from '@/components/sections/NewsCards'
import { Specialities } from '@/components/sections/Specialities'
import { Stats } from '@/components/sections/Stats'
import {
  getBlogs,
  getCentres,
  getDoctors,
  getFacilities,
  getGuide,
  getHomePage,
  getNews,
  getNotices,
  getSiteSettings,
  getSpecialities,
} from '@/lib/content'
import { searchEntries } from '@/lib/content/search'
import { buildHomeMetadata, buildJsonLd } from '@/lib/seo'
import { Testimonials } from '@/components/sections/Testimonials'

export const generateMetadata = buildHomeMetadata

export default async function HomePage() {
  const [site, home, centres, specialities, doctors, guide, facilities, news, notices, blogs] =
    await Promise.all([
      getSiteSettings(),
      getHomePage(),
      getCentres(),
      getSpecialities(),
      getDoctors(),
      getGuide(),
      getFacilities(),
      getNews(),
      getNotices(),
      getBlogs(),
    ])

  const jsonLd = buildJsonLd({
    site,
    faqs: [],
    specialities: specialities.departments.map((d) => d.name),
  })

  return (
    <main>
      <Hero hero={home.hero} site={site} entries={searchEntries(specialities, doctors)} />
      <Stats stats={home.stats} />
      <Centres head={home.centres.head} centres={centres} />
      <Specialities copy={home.specialities} specialities={specialities} site={site} />
      <Doctors
        head={home.doctors.head}
        doctors={{ items: doctors.items.filter((doctor) => doctor.featured) }}
      />
      <Guide head={home.guide.head} guide={guide} walkthrough={home.walkthrough} />
      <Facilities copy={home.facilities} facilities={facilities} site={site} />
      <Coop coop={home.coop} />
      <Suspense fallback={null}>
        <Testimonials copy={home.testimonials} />
      </Suspense>
      <NewsCards copy={home.news} news={news} notices={notices} />
      <Blogs head={home.blogs.head} blogs={blogs} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      {/* Inside the page so it runs only after these sections have hydrated */}
      <RevealOnScroll />
    </main>
  )
}
