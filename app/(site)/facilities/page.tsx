import { AccreditationLogos } from '@/components/ui/AccreditationBadge'
import { Icon } from '@/components/icons/Icon'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { CtaBand } from '@/components/page/CtaBand'
import { HeroPhoto } from '@/components/page/HeroPhoto'
import { InfoSections } from '@/components/page/InfoSections'
import { LogoWall } from '@/components/page/LogoWall'
import { PageHero } from '@/components/page/PageHero'
import { PillLinks } from '@/components/page/PillLinks'
import { Button } from '@/components/ui/Button'
import { ContentImage } from '@/components/ui/ContentImage'
import { SectionHead } from '@/components/ui/SectionHead'
import { SmartLink } from '@/components/ui/SmartLink'
import { getFacilitiesPage, getServicePage, getSiteSettings, TONES } from '@/lib/content'
import { fill } from '@/lib/content/format'
import { buildPageMetadata } from '@/lib/seo'

export async function generateMetadata() {
  const page = await getFacilitiesPage()
  return buildPageMetadata(page.seo, '/facilities')
}

export default async function FacilitiesPage() {
  const [site, page, insurancePage] = await Promise.all([
    getSiteSettings(),
    getFacilitiesPage(),
    getServicePage('insurance'),
  ])
  const { hero, ambulance, critical, dialysis, insurance, canteen } = page
  // one list of insurers and TPAs, kept on the Insurance page
  const insurerLogos = insurancePage.sections.flatMap((section) => section.logos)
  const { callLabel } = site.emergency

  return (
    <main>
      <PageHero
        crumbs={hero.crumbs}
        title={hero.title}
        lead={hero.lead}
        aside={hero.image && <HeroPhoto image={hero.image} />}
      >
        <PillLinks links={hero.links} active={-1} className="page-hero__links" />
      </PageHero>

      <InfoSections sections={page.intro} site={site} />

      {ambulance.heading && (
        <section className="section section--tight" id="ambulance">
          <div className="fac-ambulance">
            {ambulance.image && (
              <div className="fac-ambulance__art">
                <ContentImage
                  image={ambulance.image}
                  sizes="(max-width: 960px) 100vw, 45vw"
                  className="art-photo"
                />
              </div>
            )}
            <div className="fac-ambulance__body">
              {ambulance.tag && <span className="tag tag--lime">{ambulance.tag}</span>}
              <h2>{ambulance.heading}</h2>
              {ambulance.subheading && <p className="fac-ambulance__sub">{ambulance.subheading}</p>}
              <p>{ambulance.body}</p>
              {ambulance.features.length > 0 && (
                <div className="fac-ambulance__features">
                  {ambulance.featuresLabel && <strong>{ambulance.featuresLabel}</strong>}
                  <ul>
                    {ambulance.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </div>
              )}
              {ambulance.facts.length > 0 && (
                <dl className="fac-ambulance__facts">
                  {ambulance.facts.map((fact) => (
                    <div key={fact.label}>
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="btn-row">
                {site.emergency.ambulance.tel && (
                  <Button href={`tel:${site.emergency.ambulance.tel}`} variant="red">
                    {fill(callLabel, { phone: site.emergency.ambulance.display })}
                  </Button>
                )}
                {ambulance.link.label && (
                  <Button href={ambulance.link.href} variant="outline">
                    {ambulance.link.label}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {critical.items.length > 0 && (
        <section className="section" id="emergency">
          <SectionHead head={critical.head} />
          <div className="critical" data-reveal="">
            {critical.items.map((item) => (
              <SmartLink
                key={item.title}
                href={item.link.href}
                className={`critical__card critical__card--${item.tone}`}
              >
                {/* banded card: coloured header with the title, white body */}
                <span className="critical__band">
                  <h3>{item.title}</h3>
                  {item.subtitle && <span className="critical__sub">{item.subtitle}</span>}
                </span>
                <span className="critical__body">
                  <p>{item.body}</p>
                  {item.note && <p className="critical__note">{item.note}</p>}
                  {item.link.href !== '#' && (
                    <span className="critical__link">
                      {item.link.label.replace(/\s*→$/, '')} <Icon name="arrow" />
                    </span>
                  )}
                </span>
              </SmartLink>
            ))}
          </div>
        </section>
      )}

      {dialysis.heading && (
        <section className="section" id="dialysis">
          <div className="fac-dialysis" data-reveal="">
            <div className="fac-dialysis__body">
              {dialysis.tag && <span className="tag tag--white">{dialysis.tag}</span>}
              <h2 className="h2 h2--sm">{dialysis.heading}</h2>
              <p>{dialysis.body}</p>
              <div className="btn-row">
                {dialysis.ctas.map((cta) => (
                  <Button key={cta.label} href={cta.href} variant={cta.style}>
                    {cta.label}
                  </Button>
                ))}
              </div>
            </div>
            {dialysis.image && (
              <div className="fac-dialysis__art">
                <ContentImage
                  image={dialysis.image}
                  sizes="(max-width: 960px) 100vw, 40vw"
                  className="art-photo"
                />
              </div>
            )}
          </div>
        </section>
      )}

      <InfoSections sections={page.services} site={site} />

      {insurance.steps.length > 0 && (
        <section className="section" id="insurance">
          <SectionHead head={insurance.head} />
          <ol className="tpa-steps" data-reveal="">
            {insurance.steps.map((step, i) => (
              <li key={step.title}>
                <span
                  className={`tpa-steps__no tpa-steps__no--${i === insurance.steps.length - 1 ? 'lime' : TONES[i % TONES.length]}`}
                >
                  {i + 1}
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          {insurance.desk.label && (
            <div className="tpa-desk" data-reveal="">
              <span className="tpa-desk__icon" aria-hidden="true">
                <Icon name="phone" />
              </span>
              <span className="tpa-desk__text">
                <strong>{insurance.desk.label}</strong>
                <span>{insurance.desk.body}</span>
              </span>
              {insurance.desk.tel ? (
                <a href={`tel:${insurance.desk.tel}`} className="tpa-desk__number">
                  {insurance.desk.display}
                </a>
              ) : (
                <span className="tpa-desk__number">{insurance.desk.display}</span>
              )}
            </div>
          )}
          {insurance.note && (
            <p className="tpa-note" data-reveal="">
              {insurance.note}
            </p>
          )}
          {(insurance.partners.length > 0 || insurance.badge || insurerLogos.length > 0) && (
            <div className="tpa-partners" data-reveal="">
              <div className="tpa-partners__head">
                <strong>{insurance.partnersLabel}</strong>
                {insurance.partnersLink.label && (
                  <SmartLink href={insurance.partnersLink.href} className="tpa-partners__more">
                    {insurance.partnersLink.label} →
                  </SmartLink>
                )}
              </div>
              <LogoWall logos={insurerLogos} className="logo-wall logo-wall--compact" />
              <ul>
                {insurance.partners.map((partner, i) => (
                  <li key={i}>{partner}</li>
                ))}
                {insurance.badge && (
                  <li className="tpa-partners__badge">
                    <AccreditationLogos label={insurance.badge} height={26} />
                    {insurance.badge}
                  </li>
                )}
              </ul>
            </div>
          )}
        </section>
      )}

      {canteen.heading && (
        <section className="section section--tight" id="canteen">
          <div className="fac-canteen" data-reveal="">
            <div className="fac-canteen__intro">
              {canteen.tag && <span className="tag tag--white">{canteen.tag}</span>}
              <h2 className="h2 h2--sm">{canteen.heading}</h2>
              <p>{canteen.body}</p>
            </div>
            {canteen.details.label && (
              <details className="fac-canteen__details">
                <summary>
                  {canteen.details.label}
                  <Icon name="arrow" />
                </summary>
                <div className="fac-canteen__info">
                  {canteen.details.location.length > 0 && (
                    <div>
                      <h3>{canteen.details.locationLabel}</h3>
                      {canteen.details.location.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  )}
                  {canteen.details.timings.length > 0 && (
                    <div>
                      <h3>{canteen.details.timingsLabel}</h3>
                      <dl>
                        {canteen.details.timings.map((row) => (
                          <div key={row.label}>
                            <dt>{row.label}</dt>
                            <dd>{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>
              </details>
            )}
          </div>
        </section>
      )}

      <InfoSections sections={page.more} site={site} />

      <CtaBand heading={page.cta.heading} site={site} link={page.cta.link} />
      <RevealOnScroll />
    </main>
  )
}
