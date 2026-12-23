import { Pager } from '@/components/admin/Pager'
import { listAudit } from '@/lib/admin/data'
import { getResource } from '@/lib/admin/resources'
import { requireAdmin } from '@/lib/auth/dal'

// Private, per-request page (reads the session): navigation waits for the server by design.
export const instant = false

export const metadata = { title: 'Activity' }

const PER_PAGE = 50

const ACTIONS: Record<string, string> = {
  login: 'Signed in',
  'login-failed': 'Failed sign-in',
  logout: 'Signed out',
  create: 'Added',
  update: 'Edited',
  delete: 'Deleted',
  publish: 'Showed on website',
  unpublish: 'Hid from website',
  settings: 'Changed site settings',
  'user-create': 'Added user',
  'user-delete': 'Removed user',
  'user-role': 'Changed role',
  'password-change': 'Changed own password',
  'sign-out-everywhere': 'Signed out on all devices',
}

const when = (date: Date) =>
  new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(date)

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  await requireAdmin()
  const page = Math.max(1, Math.min(1000, Number((await searchParams).page) || 1))
  const { rows, total, pages } = await listAudit(page, PER_PAGE)
  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Activity</h1>
          <p className="admin-lead">
            Sign-ins and every change made in the admin, newest first. Kept for one year.
          </p>
        </div>
      </header>
      {/* focusable so keyboard users can scroll the table on a phone */}
      <div
        className="admin-card admin-table-wrap"
        tabIndex={0}
        role="region"
        aria-label="Activity log"
      >
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">Who</th>
              <th scope="col">What</th>
              <th scope="col">Item</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={4}>No activity yet.</td>
              </tr>
            )}
            {rows.map((row) => {
              const resource = row.resource ? getResource(row.resource) : undefined
              return (
                <tr
                  key={row.id}
                  className={row.action === 'login-failed' ? 'is-warning' : undefined}
                >
                  <td>{when(row.at)}</td>
                  <td>{row.user}</td>
                  <td>
                    {ACTIONS[row.action] ?? row.action}
                    {resource && ` · ${resource.singular.toLowerCase()}`}
                  </td>
                  <td>{row.title || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Pager
        page={page}
        pages={pages}
        total={total}
        pageSize={PER_PAGE}
        href={(n) => `/admin/activity${n > 1 ? `?page=${n}` : ''}`}
      />
    </>
  )
}
