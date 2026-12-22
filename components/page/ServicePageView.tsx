import { DoctorProfileCard } from '@/components/doctors/DoctorProfileCard'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { Button } from '@/components/ui/Button'
import {
  getDoctors,
  getDoctorsPage,
  getServicePage,
  getSiteSettings,
  SERVICE_PAGES,
  type ServicePage,
  type ServicePageKey,
} from '@/lib/content'
import { buildPageMetadata } from '@/lib/seo'

import { CtaBand } from './CtaBand'
import { FeatureHero } from './FeatureHero'
import { HeroPhoto } from './HeroPhoto'
import { InfoSections, resolveHref } from './InfoSections'
import { PageHero } from './PageHero'

export async function buildServiceMetadata(key: ServicePageKey) {
  const page = await getServicePage(key)
  return buildPageMetadata(page.seo, SERVICE_PAGES[key])
}

/**
 * Standalone service pages (Centre for Advanced Heart Care, Dialysis, Insurance, Canteen,
 * College of Nursing): hero, text sections from /content, closing band.
 */
export async function ServicePageView({ pageKey }: { pageKey: ServicePageKey }) {
  return <ServicePageBody page={await getServicePage(pageKey)} />
}

/**
 * Shared body of service and department pages. Sections listing doctors are
 * dropped when no doctor matches (and so are buttons jumping to them).
 */
export async function ServicePageBody({ page }: { page: ServicePage }) {
  const [site, doctors, doctorsPage] = await Promise.all([
    getSiteSettings(),
    getDoctors(),
    getDoctorsPage(),
  ])
  const teamOf = (departments: string[]) =>
    doctors.items.filter((doctor) => departments.includes(doctor.department))
  const sections = page.sections.filter(
    (section) =>
      section.doctors.length === 0 ||
      teamOf(section.doctors).length > 0 ||
      section.cards.length > 0 ||
      section.faqs.length > 0,
  )
  const anchors = new Set(sections.map((section) => section.id && `#${section.id}`))
  const hero = {
    ...page.hero,
    ctas: page.hero.ctas.filter((cta) => !cta.href.startsWith('#') || anchors.has(cta.href)),
  }

  const heroLinks = hero.ctas.length > 0 && (
    <div className="btn-row page-hero__links">
      {hero.ctas.map((cta) => (
        <Button key={cta.label} href={resolveHref(cta.href, site)} variant={cta.style}>
          {cta.label}
        </Button>
      ))}
    </div>
  )

  const renderDoctors = (departments: string[]) => {
    const team = teamOf(departments)
    if (team.length === 0) return null
    return (
      <div className="doc-grid doc-grid--inline">
        {team.map((doctor) => (
          <DoctorProfileCard
            key={`${doctor.name}|${doctor.department}`}
            doctor={doctor}
            labels={doctorsPage.card}
            bookingHref={site.booking.href}
          />
        ))}
      </div>
    )
  }

  return (
    <main>
      {hero.variant === 'feature' ? (
        <FeatureHero
          crumbs={hero.crumbs}
          tag={hero.tag}
          title={hero.title}
          lead={hero.lead}
          image={hero.image}
          highlights={hero.highlights}
        >
          {heroLinks}
        </FeatureHero>
      ) : (
        <PageHero
          crumbs={hero.crumbs}
          tag={hero.tag}
          title={hero.title}
          lead={hero.lead}
          aside={hero.image && <HeroPhoto image={hero.image} />}
        >
          {heroLinks}
        </PageHero>
      )}

      <InfoSections
        sections={sections}
        site={site}
        renderDoctors={renderDoctors}
        countDoctors={(departments) => teamOf(departments).length}
      />

      <CtaBand
        heading={page.cta.heading}
        site={site}
        link={page.cta.link.label ? page.cta.link : undefined}
      />
      <RevealOnScroll />
    </main>
  )
}
