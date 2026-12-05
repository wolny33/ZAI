import { useState } from 'react'
import { changePassword } from './api.js'
import TextField from './TextField.jsx'

const EMPTY = { currentPassword: '', newPassword: '', repeatPassword: '' }

/** Checks the fields before sending; returns {field: message} for the wrong ones. */
function validate(fields) {
  const errors = {}
  if (fields.currentPassword === '') {
    errors.currentPassword = 'Enter your current password.'
  }
  if (fields.newPassword.length < 8) {
    errors.newPassword = 'Use at least 8 characters.'
  } else if (fields.newPassword === fields.currentPassword) {
    errors.newPassword = 'Use a password different from the current one.'
  }
  if (fields.repeatPassword !== fields.newPassword) {
    errors.repeatPassword = 'The passwords do not match.'
  }
  return errors
}

/** Form that changes the administrator's password. */
function PasswordForm() {
  // Field names match the API, so the server's field errors land under the right fields
  const [fields, setFields] = useState(EMPTY)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [sending, setSending] = useState(false)

  const setField = (key) => (event) => setFields({ ...fields, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    const errors = validate(fields)
    setFieldErrors(errors)
    setError(null)
    setSuccess(false)
    if (Object.keys(errors).length > 0) {
      return
    }

    setSending(true)
    try {
      await changePassword(fields.currentPassword, fields.newPassword)
      setFields(EMPTY)
      setSuccess(true)
    } catch (saveError) {
      if (saveError.status === 403) {
        // A wrong current password is shown under its field
        setFieldErrors({ currentPassword: saveError.message })
      } else {
        setError(saveError.message)
        setFieldErrors(saveError.fieldErrors ?? {})
      }
    }
    setSending(false)
  }

  return (
    <section className="card border-0 shadow-sm rounded-4 account-card" aria-labelledby="password-title">
      <div className="card-body p-4">
        <h2 id="password-title" className="h5 mb-3">Change password</h2>
        {success && (
          <div className="alert alert-success" role="status">
            Password changed. Other sessions of this account have been logged out.
          </div>
        )}
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <form onSubmit={submit} noValidate>
          <TextField id="current-password" label="Current password" type="password" autoComplete="current-password"
            value={fields.currentPassword} onChange={setField('currentPassword')} error={fieldErrors.currentPassword} />
          <TextField id="new-password" label="New password" type="password" autoComplete="new-password"
            value={fields.newPassword} onChange={setField('newPassword')} error={fieldErrors.newPassword} />
          <TextField id="repeat-password" label="Repeat new password" type="password" autoComplete="new-password"
            value={fields.repeatPassword} onChange={setField('repeatPassword')} error={fieldErrors.repeatPassword} />
          <div className="d-flex justify-content-end">
            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? 'Changing…' : 'Change password'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

export default PasswordForm
