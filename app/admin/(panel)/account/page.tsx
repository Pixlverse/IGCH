import { AdminIcon } from '@/components/admin/AdminIcon'
import { ConfirmAction } from '@/components/admin/ConfirmAction'
import { PasswordForm } from '@/components/admin/SimpleForms'
import { signOutEverywhere } from '@/lib/admin/actions'
import { requireUser } from '@/lib/auth/dal'

// Private, per-request page (reads the session): navigation waits for the server by design.
export const instant = false

export const metadata = { title: 'My account' }

export default async function AccountPage() {
  const user = await requireUser()
  return (
    <>
      <header className="admin-head">
        <div>
          <h1>My account</h1>
          <p className="admin-lead">
            Signed in as {user.name} ({user.email}),{' '}
            {user.role === 'admin' ? 'administrator' : 'editor'}.
          </p>
        </div>
      </header>
      <h2 className="admin-subhead">Change password</h2>
      <div className="admin-card">
        <PasswordForm />
      </div>
      <h2 className="admin-subhead">Signed in somewhere else?</h2>
      <div className="admin-card">
        <p className="admin-help">
          If you used a shared or lost computer or phone, sign out everywhere. Every device,
          including this one, will need your password again.
        </p>
        <ConfirmAction
          action={signOutEverywhere}
          className="admin-btn admin-btn--danger"
          tone="danger"
          icon="logout"
          title="Sign out on every device?"
          message={<p>You will be signed out here too and need your password to sign in again.</p>}
          confirmLabel="Sign out everywhere"
        >
          <AdminIcon name="logout" /> Sign out everywhere
        </ConfirmAction>
      </div>
    </>
  )
}
