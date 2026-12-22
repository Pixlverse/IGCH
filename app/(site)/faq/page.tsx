import { inline } from '@/components/page/StoryBlocks'
import { PageHero } from '@/components/page/PageHero'
import { getFaqs, getHomePage, getSiteSettings } from '@/lib/content'
import { buildJsonLd, buildPageMetadata } from '@/lib/seo'

export async function generateMetadata() {
  const home = await getHomePage()
  return buildPageMetadata(home.faq.page, '/faq')
}

/** Common questions (moved off the home page), with FAQPage structured data. */
export default async function FaqPage() {
  const [site, home, faqs] = await Promise.all([getSiteSettings(), getHomePage(), getFaqs()])
  const { page } = home.faq
  const jsonLd = buildJsonLd({ site, faqs: faqs.items, specialities: [] })
  return (
    <main>
      <PageHero crumbs={page.crumbs} title={page.heading} lead={page.lead} tag={home.faq.tag} />
      <section className="section section--tight">
        <div className="faq faq--page">
          <h2 className="h2 h2--sm">{home.faq.heading}</h2>
          <div className="faq__list">
            {faqs.items.map((item) => (
              <details key={item.question} name="faq" open={item.open || undefined}>
                <summary>{item.question}</summary>
                {item.answer.map((paragraph, i) => (
                  <p key={i}>{inline(paragraph)}</p>
                ))}
              </details>
            ))}
          </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </main>
  )
}
