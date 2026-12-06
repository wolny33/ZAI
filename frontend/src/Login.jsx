import { useState } from 'react'
import { login } from './api.js'
import TextField from './TextField.jsx'
import { usePageTitle } from './usePageTitle.js'

/** Login form of the administrator. */
function Login({ notice, onLogin }) {
  usePageTitle('Log in')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)

  const submit = async (event) => {
    // The form is handled here, the browser must not reload the page
    event.preventDefault()
    const missing = {}
    if (username.trim() === '') {
      missing.username = 'Enter the username.'
    }
    if (password === '') {
      missing.password = 'Enter the password.'
    }
    setFieldErrors(missing)
    setError(null)
    if (Object.keys(missing).length > 0) {
      return
    }

    setSending(true)
    try {
      await login(username, password)
      onLogin()
    } catch (loginError) {
      setError(loginError.message)
      setFieldErrors(loginError.fieldErrors ?? {})
      setSending(false)
    }
  }

  return (
    <section className="card border-0 shadow-sm rounded-4 login-card" aria-labelledby="login-title">
      <div className="card-body p-4">
        <h2 id="login-title" className="h5 mb-3">Administrator login</h2>
        {notice && <div className="alert alert-warning" role="status">{notice}</div>}
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <form onSubmit={submit} noValidate>
          <TextField id="login-username" label="Username" autoComplete="username" autoFocus
            value={username} onChange={(event) => setUsername(event.target.value)} error={fieldErrors.username} />
          <TextField id="login-password" label="Password" type="password" autoComplete="current-password"
            value={password} onChange={(event) => setPassword(event.target.value)} error={fieldErrors.password} />
          <button type="submit" className="btn btn-primary w-100" disabled={sending}>
            {sending ? 'Logging in…' : 'Log in'}
          </button>
        </form>
      </div>
    </section>
  )
}

export default Login
