import { expect, test, type Page } from '@playwright/test'

import departmentsSeed from '../../content/seed/departments.json'
import doctorsSeed from '../../content/seed/doctors.json'
import { PAGES, SITES } from '../support/sites'

/* Phase 1 inner pages (Next.js only: there is no legacy original). */

const url = (path: string) => new URL(path, SITES.next).toString()

async function open(page: Page, path: string) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(url(path), { waitUntil: 'networkidle' })
}

for (const path of PAGES) {
  test(`${path}: renders cleanly with its own metadata`, async ({ page }) => {
    const messages: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'warning' || m.type() === 'error') messages.push(`${m.type()}: ${m.text()}`)
    })
    page.on('pageerror', (e) => messages.push(`pageerror: ${e.message}`))
    await open(page, path)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('.crumbs [aria-current=page]')).toBeVisible()
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `https://igchkochi.com${path}`,
    )
    await expect(page).not.toHaveTitle('Indira Gandhi Co-operative Hospital · Kadavanthra, Kochi')
    expect(messages).toEqual([])
  })
}

test('header nav marks the current section and opens dropdowns', async ({ page }) => {
  await open(page, '/specialities/oncology')
  const current = page.locator('.nav__link[aria-current=page]')
  await expect(current).toHaveCount(1)
  await expect(current).toHaveText('Specialities')
  const about = page.locator('.nav__item--menu').first()
  await about.hover()
  await expect(about.locator('.nav__menu')).toBeVisible()
  await about.getByRole('link', { name: 'Leadership' }).click()
  await expect(page).toHaveURL(/\/about#leadership$/)
})

test('speciality search lists matching departments', async ({ page }) => {
  await open(page, '/specialities')
  await page.locator('#speciality-q').fill('dialysis')
  await page.locator('#speciality-q').press('Enter')
  const result = page.locator('.search-results a')
  await expect(result).toHaveCount(1)
  await expect(result).toHaveAttribute('href', '/specialities/nephrology')
})

test('doctor finder filters by speciality and name', async ({ page }) => {
  await open(page, '/specialities')
  const cards = page.locator('.finder__results .doctor')
  await expect(cards).toHaveCount(4) // featured doctors before a search
  await page.locator('.finder__form select').first().selectOption('Cardiology')
  await page.getByRole('button', { name: 'Find a doctor' }).click()
  // cardiologists and heart surgeons: Cardiothoracic & Vascular Surgery is part of Cardiology
  const cardiac = doctorsSeed.filter((d) => d.department === 'Cardiology' && d.published)
  await expect(cards).toHaveCount(cardiac.length)
  await expect(cards.locator('h3').first()).toBeVisible()
  await page.locator('.finder__form select').first().selectOption('')
  await page.locator('.finder__form input').fill('zzz')
  await page.getByRole('button', { name: 'Find a doctor' }).click()
  await expect(page.locator('.finder__empty')).toBeVisible()
})

test('the old speciality group pages redirect to the specialities hub', async ({ page }) => {
  for (const group of ['super-specialities', 'broad-specialities', 'clinical-support']) {
    await open(page, `/specialities/${group}`)
    await expect(page).toHaveURL(/\/specialities$/)
  }
})

test('the Karunya Hridayalaya address opens the Centre for Advanced Heart Care', async ({
  page,
}) => {
  await open(page, '/specialities/karunya-hridayalaya')
  await expect(page).toHaveURL(/\/specialities\/advanced-heart-care$/)
  await expect(page.locator('h1')).toContainText('Every heartbeat. One expert team.')
  await expect(page.locator('main')).toContainText('Karunya Hridayalaya Cardiac Centre')
})

test('the new department pages from the final content are live', async ({ page }) => {
  for (const [slug, heading] of [
    ['nephrology', 'When should you see a nephrologist?'],
    ['general-surgery', 'When should you see a general surgeon?'],
    ['psychiatry', 'When should you see a psychiatrist?'],
  ]) {
    await open(page, `/specialities/${slug}`)
    await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    await expect(page.locator('#team .doc-card, #team .doctor').first()).toBeVisible()
  }
})

test('doctor filters show the Cardiology list label but match Cardiology doctors', async ({
  page,
}) => {
  await open(page, '/doctors')
  const option = page.locator('select option', {
    hasText: 'Cardiology – Centre for Advanced Heart Care',
  })
  await expect(option.first()).toHaveAttribute('value', 'Cardiology')
})

test('the contact page explains how to reach the hospital', async ({ page }) => {
  await open(page, '/contact')
  await expect(page.getByRole('heading', { name: 'How to reach IGCH' })).toBeVisible()
  await expect(page.locator('main')).toContainText('Kadavanthra Metro Station')
})

test("the specialities hub lists every department in the hospital's order", async ({ page }) => {
  await open(page, '/specialities')
  const published = departmentsSeed
    .filter((d) => d.published !== false)
    .sort((a, b) => a.order - b.order)
  const cards = page.locator('#departments .dept-card')
  await expect(cards).toHaveCount(published.length)
  await expect(cards.locator('h3')).toHaveText(
    published.map((d) => d.shortName || (d as { fullName?: string }).fullName || d.name),
  )
  // no grouping anywhere on the page
  await expect(page.locator('main')).not.toContainText(
    /super specialit|broad specialit|clinical support/i,
  )
  // a department with its own page links to it
  await expect(page.locator('#dept-urology')).toHaveAttribute('href', '/specialities/urology')
})

test('the specialities menu lists departments, heart care and doctors', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/')
  const menu = page.locator('.nav__item--menu', { hasText: 'Specialities' })
  await menu.hover()
  await expect(menu.locator('.nav__menu a')).toHaveText([
    'All departments',
    'Centre for Advanced Heart Care',
    'Find a doctor',
  ])
})

test('news filters show only the chosen kind of update', async ({ page }) => {
  await open(page, '/news')
  await expect(page.locator('.news-feature')).toBeVisible()
  await page.getByRole('button', { name: 'Tenders' }).click()
  await expect(page.getByRole('button', { name: 'Tenders' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.news-feature')).toHaveCount(0)
  await expect(page.locator('#announcements')).toHaveCount(0)
  await expect(page.locator('#tenders')).toBeVisible()
  await page.getByRole('button', { name: 'News', exact: true }).click()
  await expect(page.locator('.board-col')).toHaveCount(0)
  // a featured story and two highlights, then the rest under "Latest news" (no pagination yet)
  await expect(page.locator('.news-latest .article-card')).toHaveCount(1)
  await expect(page.locator('.pagination')).toHaveCount(0)
})

test('wellness library filters, searches and pages', async ({ page }) => {
  await open(page, '/wellness-library')
  const cards = page.locator('.article-grid .article-card')
  await expect(cards).toHaveCount(9)
  await page.locator('.pagination').getByRole('button', { name: '2' }).click()
  await expect(cards).toHaveCount(7)
  await page.getByRole('button', { name: 'Heart Health', exact: true }).click()
  await expect(cards).toHaveCount(2)
  await expect(page.locator('.library-feature')).toHaveCount(0)
  await expect(page.locator('.pagination')).toHaveCount(0)
  await page.getByRole('button', { name: 'All Articles', exact: true }).click()
  await page.locator('#library-q').fill('dialysis')
  await page.locator('#library-q').press('Enter')
  await expect(cards.first()).toContainText('Know About Dialysis')
})

test('mobile menu closes after navigating to another page', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto(url('/about'), { waitUntil: 'networkidle' })
  await page.locator('.menu-toggle').click()
  await expect(page.locator('#main-nav')).toBeVisible()
  await page.locator('#main-nav').getByRole('link', { name: 'News & Updates' }).click()
  await expect(page).toHaveURL(/\/news$/)
  await expect(page.locator('#main-nav')).toBeHidden()
})
