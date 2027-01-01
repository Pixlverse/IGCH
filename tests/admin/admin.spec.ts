import { readFileSync } from 'node:fs'

import { expect, test, type Page } from '@playwright/test'

/*
 * Admin panel end to end, against a seeded MongoDB (scripts/admin-test-server.mjs).
 * Each test signs in; changes made here must show up on the public site
 * immediately (updateTag), without a rebuild.
 */

const ADMIN = { email: 'admin@igch.test', password: 'correct-horse-battery' }
const EDITOR = { email: 'editor@igch.test', password: 'another-long-password' }
const seedCount = (name: string) =>
  (JSON.parse(readFileSync(`content/seed/${name}.json`, 'utf8')) as unknown[]).length
const SEED = { doctors: seedCount('doctors'), departments: seedCount('departments') }

/** Confirms the open confirmation modal and waits for it to close. */
async function confirmModal(page: Page, label: string) {
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: label, exact: true }).click()
  await expect(dialog).toBeHidden()
}

async function signIn(page: Page, user = ADMIN) {
  await page.goto('/admin/login')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/admin$/)
}

test('signed-out visitors are sent to the login page', async ({ page }) => {
  await page.goto('/admin/doctors')
  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fdoctors$/)
})

test('wrong password is rejected without revealing which part was wrong', async ({ page }) => {
  await page.goto('/admin/login')
  await page.getByLabel('Email').fill(ADMIN.email)
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.locator('.admin-alert')).toHaveText('Email or password is incorrect.')
})

test('sign in returns to the requested page; dashboard shows seeded counts', async ({ page }) => {
  await page.goto('/admin/news')
  await page.getByLabel('Email').fill(ADMIN.email)
  await page.getByLabel('Password').fill(ADMIN.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/admin\/news$/)
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.locator('.admin-stat--doctors')).toContainText(String(SEED.doctors))
  await expect(page.locator('.admin-stat--departments')).toContainText(String(SEED.departments))
  // seed placeholders are flagged, and recent edits are listed
  await expect(page.locator('.admin-panel', { hasText: 'Needs attention' })).toContainText(
    'Notices & tenders',
  )
  await expect(
    page.locator('.admin-panel', { hasText: 'Recently updated' }).locator('li'),
  ).toHaveCount(6)
})

test('adding a doctor shows them on the website straight away', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/doctors/new')
  await page.getByLabel('Name *').fill('Dr. Test Physician')
  await page.getByLabel('Speciality', { exact: true }).fill('Cardiology')
  await page.getByLabel('Featured doctor').check()
  await page.getByLabel('Upload image').setInputFiles('public/images/nigil.webp')
  await expect(page.locator('.admin-upload__status')).toContainText(
    'New image selected: nigil.webp',
  )
  await page.getByLabel('Image description (alt text)').fill('Portrait of Dr. Test Physician')
  await page.getByRole('button', { name: 'Add doctor' }).click()
  // the list opens on the page with the new doctor, highlighted
  await expect(page).toHaveURL(/\/admin\/doctors\?saved=\w+(&page=\d+)?$/)
  await expect(page.locator('tr.is-saved')).toContainText('Dr. Test Physician')

  await page.goto('/doctors?q=Test%20Physician')
  const card = page.locator('.doc-card', { hasText: 'Dr. Test Physician' })
  await expect(card).toBeVisible()
  await expect(card.locator('img')).toHaveAttribute('alt', 'Portrait of Dr. Test Physician')
  // the uploaded file is actually served (next/image fetches it from /uploads)
  await expect
    .poll(() =>
      card.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth),
    )
    .toBeGreaterThan(0)
  await page.goto('/')
  await expect(page.locator('#doctors .doctor', { hasText: 'Dr. Test Physician' })).toBeVisible()
})

test('validation errors keep what was typed', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/news/new')
  await page.getByLabel('Summary').fill('Kept after the error')
  await page.getByRole('button', { name: 'Add news story' }).click()
  await expect(page.getByText('Headline is required')).toBeVisible()
  await expect(page.getByLabel('Summary')).toHaveValue('Kept after the error')
})

test('a news story with text gets its own page and leads when featured', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/news/new')
  await page.getByLabel('Headline *').fill('New cath lab opens')
  await page.getByLabel('Date', { exact: true }).fill('2026-10-20')
  await page.getByLabel('Summary').fill('A second cath lab shortens waiting times.')
  await page.getByLabel('Full story').fill('First paragraph.\n\nSecond paragraph.')
  await page.getByLabel('Order').fill('0')
  await page.getByRole('button', { name: 'Add news story' }).click()
  await expect(page).toHaveURL(/saved=\w+/)

  await page.goto('/news')
  const card = page.getByRole('link', { name: /New cath lab opens/ }).first()
  await expect(card).toHaveAttribute('href', '/news/new-cath-lab-opens')
  await page.goto('/news/new-cath-lab-opens')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('New cath lab opens')
  await expect(page.getByText('20 Oct 2026')).toBeVisible()
  await expect(page.locator('.story-page__body p')).toHaveCount(2)
})

test('hiding an item removes it from the website; showing it brings it back', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/faqs')
  const row = page.locator('tbody tr').first()
  const question = (await row.locator('th').textContent())!.trim()
  await row.getByRole('button', { name: /Visible/ }).click()
  await confirmModal(page, 'Hide')
  await expect(row.getByRole('button', { name: /Hidden/ })).toBeVisible()
  await page.goto('/faq')
  await expect(page.getByText(question, { exact: true })).toHaveCount(0)

  await page.goto('/admin/faqs')
  const again = page.locator('tbody tr').first()
  await again.getByRole('button', { name: /Hidden/ }).click()
  await confirmModal(page, 'Show on website')
  await expect(again.getByRole('button', { name: /Visible/ })).toBeVisible()
  await page.goto('/faq')
  await expect(page.getByText(question, { exact: true })).toHaveCount(1)
})

test('editing a department updates the speciality page', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/departments?q=Urology')
  await page.getByRole('link', { name: 'Urology', exact: true }).click()
  await page
    .getByLabel('Description', { exact: true })
    .fill('Kidney stones, prostate and bladder care.')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page).toHaveURL(/saved=\w+/)
  await page.goto('/specialities')
  await expect(page.locator('#dept-urology')).toContainText(
    'Kidney stones, prostate and bladder care.',
  )
})

test('site settings change the header on every page', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/settings')
  await page.getByLabel('Message').fill('OPD timings change on Onam')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(page.locator('.admin-alert')).toContainText('Settings saved')
  await page.goto('/about')
  await expect(page.locator('.topbar__news')).toContainText('OPD timings change on Onam')
})

test('tenders get a document link and closing date', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/notices/new')
  await page.getByLabel('Type').selectOption('tender')
  await page.getByLabel('Title *').fill('Supply of surgical consumables')
  await page.getByLabel('Date', { exact: true }).fill('2026-11-30')
  await page.getByLabel('Tender status').fill('Open')
  await page.getByRole('button', { name: 'Add notice' }).click()
  await expect(page).toHaveURL(/saved=\w+/)
  await page.goto('/news')
  const tender = page.locator('#tenders li', { hasText: 'Supply of surgical consumables' })
  await expect(tender).toContainText('Closes: 30 Nov 2026')
})

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await confirmModal(page, 'Sign out')
  await expect(page).toHaveURL(/\/admin\/login$/)
}

test('users: add an editor who can then sign in; the only administrator cannot be removed', async ({
  page,
}) => {
  await signIn(page)
  await page.goto('/admin/users')
  await expect(page.getByRole('button', { name: 'Remove' })).toHaveCount(0)
  await page.getByLabel('Name').fill('Second Editor')
  await page.getByLabel('Email').fill(EDITOR.email)
  await expect(page.getByLabel('Role')).toHaveValue('editor')
  await page.getByLabel('Temporary password').fill(EDITOR.password)
  await page.getByRole('button', { name: 'Add user' }).click()
  const row = page.locator('tbody tr', { hasText: EDITOR.email })
  await expect(row).toContainText('Editor')
  // the administrator's own row offers no role change or removal
  await expect(page.locator('tbody tr', { hasText: ADMIN.email }).getByRole('button')).toHaveCount(
    0,
  )

  await signOut(page)
  await signIn(page, EDITOR)
  await expect(page.locator('.admin-user')).toContainText('Second Editor')
})

test('editors manage content but not users, settings or the activity log', async ({ page }) => {
  await signIn(page, EDITOR)
  const nav = page.getByRole('navigation', { name: /admin/i })
  await expect(nav.getByRole('link', { name: 'Doctors' })).toBeVisible()
  for (const name of ['Users', 'Site settings', 'Settings', 'Activity'])
    await expect(nav.getByRole('link', { name, exact: true })).toHaveCount(0)
  for (const path of ['/admin/users', '/admin/settings', '/admin/activity']) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/admin\?denied=1$/)
    await expect(page.locator('.admin-alert')).toContainText('for administrators')
  }
  await page.goto('/admin/faqs/new')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('the activity log records sign-ins and changes, without patient details', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/activity')
  const log = page.locator('.admin-table tbody')
  await expect(log).toContainText('Failed sign-in')
  await expect(log).toContainText('Signed in')
  await expect(log.locator('tr', { hasText: 'Added · doctor' })).toContainText('Dr. Test Physician')
  await expect(log.locator('tr', { hasText: 'Added user' })).toContainText(EDITOR.email)
  await expect(log).toContainText('Changed site settings')
})

test('changing my password signs out my other sessions', async ({ page, browser }) => {
  // a second device, already signed in
  const other = await browser.newPage()
  await signIn(other, EDITOR)

  await signIn(page, EDITOR)
  await page.goto('/admin/account')
  await page.getByLabel('Current password').fill(EDITOR.password)
  await page.getByLabel('New password', { exact: true }).fill('an-even-longer-password')
  await page.getByLabel('Repeat new password').fill('an-even-longer-password')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.locator('.admin-alert')).toContainText('Password changed.')
  // this device stays signed in, the other one is signed out
  await page.goto('/admin/faqs')
  await expect(page).toHaveURL(/\/admin\/faqs$/)
  await other.goto('/admin/faqs')
  await expect(other).toHaveURL(/\/admin\/login/)
  await other.close()

  await signOut(page)
  await signIn(page, { email: EDITOR.email, password: 'an-even-longer-password' })
})

test('an administrator can make an editor an administrator; it takes effect at once', async ({
  page,
}) => {
  await signIn(page)
  await page.goto('/admin/users')
  const row = page.locator('tbody tr', { hasText: EDITOR.email })
  await row.getByRole('button', { name: 'Make administrator' }).click()
  await confirmModal(page, 'Make administrator')
  await expect(page.locator('tbody tr', { hasText: EDITOR.email })).toContainText('Administrator')
  // with two administrators, either can now be managed by the other
  await expect(
    page.locator('tbody tr', { hasText: EDITOR.email }).getByRole('button', { name: 'Remove' }),
  ).toHaveCount(1)
  await page
    .locator('tbody tr', { hasText: EDITOR.email })
    .getByRole('button', { name: 'Make editor' })
    .click()
  await confirmModal(page, 'Make editor')
  await expect(page.locator('tbody tr', { hasText: EDITOR.email })).toContainText('Editor')
})

test('sign out everywhere ends every session', async ({ page, browser }) => {
  const other = await browser.newPage()
  await signIn(other, { email: EDITOR.email, password: 'an-even-longer-password' })
  await signIn(page, { email: EDITOR.email, password: 'an-even-longer-password' })
  await page.goto('/admin/account')
  await page.getByRole('button', { name: 'Sign out everywhere' }).click()
  await confirmModal(page, 'Sign out everywhere')
  await expect(page).toHaveURL(/\/admin\/login$/)
  await other.goto('/admin')
  await expect(other).toHaveURL(/\/admin\/login/)
  await other.close()
})

test('the admin is private: not indexed, not cached, and framed by nobody', async ({ request }) => {
  const login = await request.get('/admin/login')
  expect(login.headers()['x-robots-tag']).toBe('noindex, nofollow')
  expect(login.headers()['cache-control']).toContain('no-store')
  expect(login.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(login.headers()['x-frame-options']).toBe('DENY')
})

test('admin screens have no axe violations and fit a phone screen', async ({ page }) => {
  const { default: AxeBuilder } = await import('@axe-core/playwright')
  await page.goto('/admin/login')
  await page.locator('#f-email').waitFor()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await signIn(page)
  for (const path of [
    '/admin',
    '/admin/doctors',
    '/admin/news/new',
    '/admin/careers/new',
    '/admin/settings',
    '/admin/users',
    '/admin/activity',
    '/admin/account',
  ]) {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path)
      await page.locator('.admin-head h1').waitFor()
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(
        violations.map(
          (v) => `${path} @${width}: ${v.id} ${v.nodes.map((n) => n.target).join(' ')}`,
        ),
      ).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
    }
  }
})

test('lists are paginated and searchable', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/departments')
  await expect(page.locator('tbody tr')).toHaveCount(10)
  await expect(page.locator('.admin-pager')).toContainText(`Showing 1–10 of ${SEED.departments}`)
  await page.getByRole('link', { name: 'Page 3' }).click()
  await expect(page).toHaveURL(/page=3/)
  await expect(page.locator('tbody tr')).toHaveCount(SEED.departments - 20)
  await page.getByRole('searchbox', { name: 'Search departments' }).fill('onco')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(page).toHaveURL(/q=onco/)
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await expect(page.locator('tbody tr')).toContainText('Oncology')
})

test('an image can be removed from the form', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/doctors?q=Test%20Physician')
  await page.getByRole('link', { name: 'Dr. Test Physician', exact: true }).click()
  await page.getByRole('button', { name: 'Remove' }).click()
  await expect(page.locator('.admin-upload__status')).toContainText('will be removed')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page).toHaveURL(/saved=\w+/)
  await page.goto('/doctors?q=Test%20Physician')
  const card = page.locator('.doc-card', { hasText: 'Dr. Test Physician' })
  await expect(card.locator('img')).toHaveCount(0)
  await expect(card.locator('.initials')).toHaveCount(1)
})

test('job openings appear on the Careers page with an apply link', async ({ page }) => {
  await signIn(page)
  await page.goto('/careers')
  await expect(page.locator('.jobs-empty')).toBeVisible()

  await page.goto('/admin/settings')
  await page.getByLabel('Careers / HR email').fill('hr@igch.test')
  await page.getByRole('button', { name: 'Save settings' }).click()
  await expect(page.locator('.admin-alert')).toContainText('Settings saved')

  await page.goto('/admin/careers/new')
  await page.getByLabel('Job title *').fill('Staff Nurse – ICU')
  await page.getByLabel('Department').fill('Critical Care')
  await page.getByLabel('Last date to apply').fill('2026-12-15')
  await page.getByLabel('Summary').fill('Registered nurses for our 24-bed ICU.')
  await page
    .getByLabel('Full description')
    .fill('GNM or B.Sc Nursing.\n\nKNMC registration required.')
  await page.getByRole('button', { name: 'Add job opening' }).click()
  await expect(page).toHaveURL(/saved=\w+/)

  await page.goto('/careers')
  const job = page.locator('.job', { hasText: 'Staff Nurse – ICU' })
  await expect(job).toContainText('Apply by 15 Dec 2026')
  await expect(page.locator('.jobs-count')).toContainText('1 open position')
  await expect(job.getByRole('link', { name: 'Apply now' })).toHaveAttribute(
    'href',
    /^mailto:hr@igch\.test\?subject=Application/,
  )
  await job.getByText('View details').click()
  await expect(job.locator('.job__details p')).toHaveCount(2)
  await expect(
    page.locator('#apply').getByRole('link', { name: 'Submit Your Resume' }),
  ).toHaveAttribute('href', /^mailto:hr@igch\.test/)
})

test('confirmation modal: Cancel, Escape and the backdrop do nothing; Delete deletes', async ({
  page,
}) => {
  await signIn(page)
  await page.goto('/admin/notices/new')
  await page.getByLabel('Title *').fill('Modal test notice')
  await page.getByRole('button', { name: 'Add notice' }).click()
  await expect(page).toHaveURL(/saved=\w+/)
  const row = page.locator('tbody tr', { hasText: 'Modal test notice' })
  const dialog = page.getByRole('dialog')

  // Cancel keeps it
  await row.getByRole('button', { name: 'Delete Modal test notice' }).click()
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('Delete this notice?')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()

  // Escape keeps it
  await row.getByRole('button', { name: 'Delete Modal test notice' }).click()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  // a click on the backdrop keeps it
  await row.getByRole('button', { name: 'Delete Modal test notice' }).click()
  await page.mouse.click(5, 5)
  await expect(dialog).toBeHidden()
  await expect(row).toHaveCount(1)

  // confirming deletes it
  await row.getByRole('button', { name: 'Delete Modal test notice' }).click()
  await confirmModal(page, 'Delete')
  await expect(page).toHaveURL(/deleted=1/)
  await expect(page.locator('tbody tr', { hasText: 'Modal test notice' })).toHaveCount(0)
})

test('a file that only pretends to be a photo is refused', async ({ page }) => {
  await signIn(page)
  await page.goto('/admin/doctors/new')
  await page.getByLabel('Name *').fill('Dr. Fake Upload')
  await page.getByLabel('Upload image').setInputFiles({
    name: 'portrait.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('<html><script>alert(1)</script></html>'),
  })
  await page.getByLabel('Image description (alt text)').fill('Portrait')
  await page.getByRole('button', { name: 'Add doctor' }).click()
  await expect(page.getByText('This file is not a readable image.')).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/doctors\/new$/)
})

test('the contact form accepts five messages an hour from one address, then asks to call', async ({
  page,
}) => {
  const send = async () => {
    await page.goto('/contact')
    await page.getByLabel('Your name').fill('Rate Limit Test')
    await page.getByLabel('Mobile number').fill('9876543210')
    await page.getByLabel('Topic').selectOption({ index: 1 })
    await page.getByLabel('Message', { exact: true }).fill('Checking the hourly limit.')
    await page.getByLabel(/I agree that IGCH may contact me/).check()
    await page.getByRole('button', { name: 'Send message' }).click()
  }
  for (let i = 0; i < 5; i++) {
    await send()
    await expect(page.getByText('Message sent')).toBeVisible()
  }
  await send()
  await expect(page.locator('.booking__error')).toContainText('Please call the hospital')

  // the five accepted messages reached the admin; patient details are not in the activity log
  await signIn(page)
  await page.goto('/admin/messages?q=Rate%20Limit%20Test')
  await expect(page.locator('tbody tr')).toHaveCount(5)
  await page.goto('/admin/activity')
  await expect(page.locator('.admin-table tbody')).not.toContainText('Rate Limit Test')
})
