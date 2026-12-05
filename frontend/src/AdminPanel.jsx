import { NavLink, Outlet } from 'react-router'

/** The administrator's view. */
function AdminPanel() {
  return (
    <>
      <nav className="nav nav-tabs admin-tabs" aria-label="Admin sections">
        <NavLink to="series" className="nav-link">Series</NavLink>
        <NavLink to="sensors" className="nav-link">Sensors</NavLink>
        <NavLink to="account" className="nav-link">Account</NavLink>
      </nav>
      <Outlet />
    </>
  )
}

export default AdminPanel
