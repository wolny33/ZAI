import { useEffect, useState, useRef } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useLocation } from 'react-router'
import AdminPanel from './AdminPanel.jsx'
import AccountAdmin from './AccountAdmin.jsx'
import { isLoggedIn, logout, onSessionExpired } from './api.js'
import Dashboard from './Dashboard.jsx'
import Login from './Login.jsx'
import SensorAdmin from './SensorAdmin.jsx'
import SeriesAdmin from './SeriesAdmin.jsx'

/** The frame of the application: the top bar and the view that matches the address. */
function App() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn)
  // Shown on the login page when the server has ended the session
  const [notice, setNotice] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()
  const mainRef = useRef(null)
  const shownPathRef = useRef(location.pathname)

  useEffect(() => {
    onSessionExpired(() => {
      setLoggedIn(false)
      setNotice('Your session has expired. Log in again.')
      navigate('/login')
    })
  }, [navigate])

  useEffect(() => {
    if (location.pathname === shownPathRef.current) {
      return
    }
    shownPathRef.current = location.pathname
    // On a new page the focus moves to its content, unless the page has already put it there
    if (!mainRef.current.contains(document.activeElement)) {
      mainRef.current.focus()
    }
  }, [location.pathname])

  const handleLogin = () => {
    setLoggedIn(true)
    setNotice(null)
    navigate('/admin')
  }

  const handleLogout = () => {
    logout()
    setLoggedIn(false)
    navigate('/')
  }

  return (
    <>
      <header className="app-header">
        <div className="container d-flex flex-wrap align-items-center gap-2 py-3">
          {/* The logo and the name lead to the dashboard. */}
          <h1 className="app-title">
            <Link to="/" className="app-brand">
              <svg className="app-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 3v18h18" />
                <path d="M7 15l4-5 3 3 5-7" />
              </svg>
              Measurement series
            </Link>
          </h1>

          <nav className="nav nav-pills ms-auto d-print-none" aria-label="Main">
            <NavLink to="/" end className="nav-link">Dashboard</NavLink>
            {loggedIn && <NavLink to="/admin" className="nav-link">Admin</NavLink>}
            {loggedIn
              ? <button type="button" className="nav-link" onClick={handleLogout}>Log out</button>
              : <NavLink to="/login" className="nav-link">Log in</NavLink>}
          </nav>
        </div>
      </header>

      <main ref={mainRef} className="app-main container py-4" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/login"
            element={loggedIn ? <Navigate to="/admin" replace /> : <Login notice={notice} onLogin={handleLogin} />} />
          <Route path="/admin" element={loggedIn ? <AdminPanel /> : <Navigate to="/login" replace />}>
            {/* /admin opens the first section */}
            <Route index element={<Navigate to="series" replace />} />
            <Route path="series" element={<SeriesAdmin />} />
            <Route path="sensors" element={<SensorAdmin />} />
            <Route path="account" element={<AccountAdmin />} />
          </Route>
          {/* Any other address goes to the dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}

export default App
