import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { ServicePageBody } from '@/components/page/ServicePageView'
import { getDepartmentPage, getDepartmentPages } from '@/lib/content'
import { buildPageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getDepartmentPages()).map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const page = await getDepartmentPage(slug)
  return buildPageMetadata(page?.seo ?? { title: '', description: '' }, `/specialities/${slug}`)
}

/** One department (/specialities/<slug>), from content/department-pages.json. */
export default function DepartmentPage({ params }: Props) {
  return (
    <Suspense fallback={<main className="profile--loading" />}>
      <Department params={params} />
    </Suspense>
  )
}

async function Department({ params }: Props) {
  const { slug } = await params
  const page = await getDepartmentPage(slug)
  if (!page) notFound()
  return <ServicePageBody page={page} />
}
