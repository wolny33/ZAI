import Dashboard from './Dashboard.jsx'

/** The frame of the application: the top bar and the current view. */
function App() {
  return (
    <>
      <header className="app-header">
        <div className="container d-flex align-items-center gap-2 py-3">
          <svg className="app-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 3v18h18" />
            <path d="M7 15l4-5 3 3 5-7" />
          </svg>
          <h1 className="app-title">Measurement series</h1>
        </div>
      </header>

      <main className="container py-4">
        <Dashboard />
      </main>
    </>
  )
}

export default App
