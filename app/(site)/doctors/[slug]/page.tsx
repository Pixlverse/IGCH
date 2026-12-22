import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { opdText } from '@/components/doctors/DoctorProfileCard'
import { OpdSchedule } from '@/components/doctors/OpdSchedule'
import { ProfileToc } from '@/components/doctors/ProfileToc'
import { RichBlocks } from '@/components/doctors/RichBlocks'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { Breadcrumbs } from '@/components/page/Breadcrumbs'
import { CtaBand } from '@/components/page/CtaBand'
import { Button } from '@/components/ui/Button'
import { ContentImage } from '@/components/ui/ContentImage'
import { Initials } from '@/components/ui/Initials'
import { getDoctor, getDoctorsPage, getLibrary, getSiteSettings } from '@/lib/content'
import { searchKey } from '@/lib/content/format'
import { buildPageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const doctor = await getDoctor(slug)
  const role = [doctor?.title || doctor?.department, 'IGCH, Kochi'].filter(Boolean).join(' at ')
  return buildPageMetadata(
    {
      title: doctor ? `${doctor.name} | ${role}` : '',
      description: doctor?.intro[0] ?? '',
    },
    `/doctors/${slug}`,
  )
}

/** A doctor's profile page (written in /admin → Doctors). */
export default function DoctorProfilePage({ params }: Props) {
  return (
    <main>
      <Suspense fallback={<div className="profile profile--loading" />}>
        <Profile params={params} />
      </Suspense>
      <RevealOnScroll />
    </main>
  )
}

async function Profile({ params }: Props) {
  const { slug } = await params
  const [doctor, page, site, library] = await Promise.all([
    getDoctor(slug),
    getDoctorsPage(),
    getSiteSettings(),
    getLibrary(),
  ])
  if (!doctor) notFound()
  // their Wellness Library articles ("View blogs")
  const blogCount = library.articles.filter(
    (article) => article.doctor && searchKey(article.doctor) === searchKey(doctor.name),
  ).length

  const { card, profile } = page
  const crumbs = [...page.hero.crumbs, { label: doctor.name, href: `/doctors/${slug}` }]
  const sections = profile.sections.filter((section) => doctor[section.key].length > 0)
  const facts = [
    { label: profile.designation, value: doctor.designation },
    { label: card.experience, value: doctor.experience },
    { label: card.languages, value: doctor.languages },
  ].filter((fact) => fact.value)
  const hasOpd = opdText(doctor, '') !== ''
  const { phone } = site.emergency

  return (
    <>
      <section className="profile-hero">
        <div className="profile-hero__photo">
          {doctor.image ? (
            <ContentImage
              image={doctor.image}
              sizes="(max-width: 960px) 100vw, 420px"
              priority
              className="cover-img"
            />
          ) : (
            <Initials name={doctor.name} />
          )}
        </div>
        <div className="profile-hero__main">
          <Breadcrumbs crumbs={crumbs} />
          {(doctor.department || doctor.highlight) && (
            <p className="profile-hero__tags">
              {doctor.department && (
                <span className="tag profile-hero__dept">{doctor.department}</span>
              )}
              {doctor.highlight && card.featured && (
                <span className="tag tag--yellow profile-hero__featured">{card.featured}</span>
              )}
            </p>
          )}
          <h1 className="profile-hero__name">{doctor.name}</h1>
          {doctor.title && <p className="profile-hero__title">{doctor.title}</p>}
          {doctor.qualifications && <p className="profile-hero__quals">{doctor.qualifications}</p>}
          <dl className="profile-hero__facts">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
            {card.opd && (
              <div className="profile-hero__opd">
                <dt>{card.opd}</dt>
                <dd>{hasOpd ? <OpdSchedule doctor={doctor} /> : card.opdFallback}</dd>
              </div>
            )}
          </dl>
          <div className="btn-row">
            {card.book && (
              <Button href={site.booking.href} variant="primary">
                {card.book}
              </Button>
            )}
            {/* only when the doctor has articles here or a blog of their own */}
            {profile.blogsLabel && (blogCount > 0 || doctor.blogUrl) && (
              <Button
                href={
                  blogCount > 0
                    ? `/wellness-library?doctor=${encodeURIComponent(doctor.name)}`
                    : doctor.blogUrl
                }
                variant="dark"
              >
                {profile.blogsLabel}
                {blogCount > 0 && ` (${blogCount})`}
              </Button>
            )}
            {phone.tel && profile.callLabel && (
              <Button href={`tel:${phone.tel}`} variant="light">
                {profile.callLabel}
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="profile">
          {sections.length > 1 && (
            <ProfileToc
              label={profile.tocLabel}
              sections={sections.map(({ key, heading }) => ({ key, heading }))}
            />
          )}
          <div className="profile__body">
            {doctor.intro.length > 0 && (
              <div className="profile__intro" data-reveal="">
                <RichBlocks blocks={doctor.intro} />
              </div>
            )}
            {sections.map((section) => (
              <section
                key={section.key}
                id={section.key}
                className="profile__section"
                data-reveal=""
              >
                <h2>{section.heading}</h2>
                <RichBlocks blocks={doctor[section.key]} />
              </section>
            ))}
            {profile.note && <p className="profile__note">{profile.note}</p>}
            <Button href={page.hero.crumbs.at(-1)?.href ?? '/doctors'} variant="light">
              ← {profile.backLabel}
            </Button>
          </div>
        </div>
      </section>

      <CtaBand heading={page.cta.heading} site={site} />
    </>
  )
}
