import PasswordForm from './PasswordForm.jsx'
import { usePageTitle } from './usePageTitle.js'

/** Account section of the admin panel: settings of the administrator's own account. */
function AccountAdmin() {
  usePageTitle('Account')
  return (
    <div className="admin-section">
      <PasswordForm />
    </div>
  )
}

export default AccountAdmin
