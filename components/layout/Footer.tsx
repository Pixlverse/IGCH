import NextImage from 'next/image'
import { AccreditationLogos, logosFor } from '@/components/ui/AccreditationBadge'
import { Button } from '@/components/ui/Button'
import { ContentImage } from '@/components/ui/ContentImage'
import { SmartLink } from '@/components/ui/SmartLink'
import type { Navigation, SiteSettings } from '@/lib/content/schemas'

export function Footer({ site, nav }: { site: SiteSettings; nav: Navigation }) {
  const { emergency, booking } = site
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <div className="footer__identity">
            <ContentImage
              image={site.logo}
              sizes="56px"
              width={56}
              height={59}
              alt=""
              className="footer__logo"
            />
            <p className="footer__name">{site.name}</p>
          </div>
          <address>{site.address.full}</address>
          {site.unitLine && <p className="unit">{site.unitLine}</p>}
          {/* NABH, CGHS, ECHS marks: one white chip each */}
          {site.accreditations.some((a) => logosFor(a).length > 0) && (
            <ul className="footer__accreds">
              {site.accreditations
                .filter((a) => logosFor(a).length > 0)
                .map((a) => (
                  <li key={a} className="footer__nabh">
                    <AccreditationLogos label={a} height={34} />
                    <span>{a}</span>
                  </li>
                ))}
            </ul>
          )}
        </div>

        <div className="footer__emergency">
          <div>
            <h3>{emergency.footerLabel}</h3>
            <a href={`tel:${emergency.phone.tel}`} className="phone">
              {emergency.phone.display}
            </a>
            {emergency.ambulance.tel && emergency.ambulance.tel !== emergency.phone.tel && (
              <a href={`tel:${emergency.ambulance.tel}`} className="footer__ambulance">
                <span>{emergency.ambulance.label}</span>
                <strong>{emergency.ambulance.display}</strong>
              </a>
            )}
            <p className="open">{emergency.hours}</p>
          </div>
          <div className="footer__ctas">
            {booking.label && (
              <Button href={booking.href} variant="lime">
                {booking.label}
              </Button>
            )}
            <Button href={`tel:${emergency.phone.tel}`} variant="outline">
              {emergency.callNowLabel}
            </Button>
          </div>
        </div>
      </div>

      {(nav.footer.length > 0 || nav.footerCta.title) && (
        <nav className="footer__links" aria-label="Footer">
          {nav.footer.map((column) => (
            <div key={column.heading} className="footer__col">
              <h3>{column.heading}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <SmartLink href={link.href}>{link.label}</SmartLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {nav.footerCta.title && (
            <SmartLink href={nav.footerCta.link.href} className="footer__cta-box">
              {nav.footerCta.eyebrow && <small>{nav.footerCta.eyebrow}</small>}
              <strong>{nav.footerCta.title}</strong>
              {nav.footerCta.body && <span>{nav.footerCta.body}</span>}
              {nav.footerCta.link.label && (
                <span className="footer__cta-link">{nav.footerCta.link.label} →</span>
              )}
            </SmartLink>
          )}
        </nav>
      )}

      <div className="footer__bottom">
        <p className="footer__copy">{site.copyright}</p>
        <div className="footer__meta">
          {site.social.some((link) => link.href !== '#') && (
            <div className="footer__social">
              {site.social
                .filter((link) => link.href !== '#')
                .map((link) => (
                  <SmartLink key={link.label} href={link.href}>
                    {link.label}
                  </SmartLink>
                ))}
            </div>
          )}
          <p className="footer__credit">
            <span>Developed by</span>
            <a href="https://betweenglobal.com/" target="_blank" rel="noopener noreferrer">
              <NextImage
                src="/images/between-global-logo.webp"
                alt="Between Global"
                width={119}
                height={28}
              />
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
