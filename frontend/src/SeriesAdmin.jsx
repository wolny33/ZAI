import { useEffect, useMemo, useRef, useState } from 'react'
import { deleteSeries, getSeries } from './api.js'
import ConfirmRow from './ConfirmRow.jsx'
import SeriesForm from './SeriesForm.jsx'
import SeriesMarker from './SeriesMarker.jsx'
import { assignShapes, seriesLabel } from './seriesStyle.js'
import { flushSync } from 'react-dom'
import { usePageTitle } from './usePageTitle.js'

/** Series section of the admin panel: the list of the series and the form to create or change one. */
function SeriesAdmin() {
  usePageTitle('Series')
  const [series, setSeries] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState(null)

  // null: no form; {series: null}: a new series; {series}: changing that series
  const [form, setForm] = useState(null)

  // Result of the last change, e.g. {kind: 'success', text: '...'}
  const [notice, setNotice] = useState(null)

  // The series whose row asks to confirm the deletion
  const [deletingId, setDeletingId] = useState(null)
  const [deleteSending, setDeleteSending] = useState(false)
  const newButtonRef = useRef(null)
  const noticeRef = useRef(null)
  // Delete buttons of the rows by series id, to give the focus back after a cancelled deletion
  const deleteButtonsRef = useRef(new Map())

  useEffect(() => {
    let ignore = false
    getSeries()
      .then((data) => {
        if (!ignore) {
          setSeries(data)
          setLoaded(true)
        }
      })
      .catch((err) => {
        if (!ignore) {
          setLoadError(err.message)
          setLoaded(true)
        }
      })
    return () => {
      ignore = true
    }
  }, [])

  const shapes = useMemo(() => assignShapes(series), [series])
  // Shapes and colors of the other series, so that the form can mark them and offer free ones
  const others = series.filter((item) => item.id !== form?.series?.id)
  const usedShapes = new Set(others.map((item) => shapes.get(item.id)))
  const usedColors = new Set(others.map((item) => item.color.toLowerCase()))

  const openForm = (item) => {
    setNotice(null)
    setDeletingId(null)
    setForm({ series: item })
  }

  const closeForm = () => {
    setForm(null)
    // The form is gone, so the keyboard focus goes back to the list
    newButtonRef.current.focus()
  }

  const handleSaved = (saved) => {
    const exists = series.some((item) => item.id === saved.id)
    setSeries(exists ? series.map((item) => (item.id === saved.id ? saved : item)) : [...series, saved])
    setNotice({ kind: 'success', text: `Series "${saved.name}" saved.` })
    closeForm()
  }

  const remove = async (item) => {
    setDeleteSending(true)
    let message
    try {
      await deleteSeries(item.id)
      message = { kind: 'success', text: `Series "${item.name}" deleted.` }
    } catch (err) {
      message = { kind: 'danger', text: err.message }
    }
    // The changes are shown at once, so that the focus can move from the question to the message
    flushSync(() => {
      if (message.kind === 'success') {
        setSeries(series.filter((other) => other.id !== item.id))
        if (form?.series?.id === item.id) {
          setForm(null)
        }
      }
      setNotice(message)
      setDeleteSending(false)
      setDeletingId(null)
    })
    noticeRef.current.focus()
  }

  const cancelDelete = (id) => {
    // The row is shown again at once, so that the focus can go back to its Delete button
    flushSync(() => setDeletingId(null))
    deleteButtonsRef.current.get(id).focus()
  }

  return (
    <div className="admin-section">
      {form && (
        // A new key gives a fresh form when another series is chosen
        <SeriesForm key={form.series?.id ?? 'new'} series={form.series}
          shape={form.series ? shapes.get(form.series.id) : undefined} usedShapes={usedShapes}
          usedColors={usedColors} onSaved={handleSaved} onCancel={closeForm} />
      )}

      <section className="card border-0 shadow-sm rounded-4" aria-labelledby="series-title">
        <div className="card-body p-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h2 id="series-title" className="h5 mb-0">Series</h2>
            <button ref={newButtonRef} type="button" className="btn btn-primary btn-sm" onClick={() => openForm(null)}>
              New series
            </button>
          </div>

          {notice && (
            <div ref={noticeRef} className={`alert alert-${notice.kind}`} role={notice.kind === 'danger' ? 'alert' : 'status'}
              tabIndex={-1}>
              {notice.text}
            </div>
          )}
          {loadError && <div className="alert alert-danger mb-0" role="alert">{loadError}</div>}
          {!loaded && <p role="status" className="text-body-secondary mb-0">Loading…</p>}
          {loaded && !loadError && series.length === 0 && <p className="mb-0">No series yet.</p>}

          {series.length > 0 && (
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <caption className="visually-hidden">All series with their ranges and colors.</caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col" className="text-end">Range</th>
                    {/* Hidden on narrow screens: the mark next to every name already shows the color */}
                    <th scope="col" className="d-none d-md-table-cell ps-4">Color</th>
                    <th scope="col" className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {series.map((item) => (deletingId === item.id ? (
                    <ConfirmRow key={item.id} colSpan={4}
                      question={`Delete "${item.name}" with all its measurements and sensors?`} action="Delete"
                      sending={deleteSending} onConfirm={() => remove(item)} onCancel={() => cancelDelete(item.id)} />
                  ) : (
                    <tr key={item.id}>
                      <td>
                        <span className="d-inline-flex align-items-start gap-2">
                          <SeriesMarker color={item.color} shape={shapes.get(item.id)} />
                          {seriesLabel(item)}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">{item.minValue} – {item.maxValue}</td>
                      <td className="d-none d-md-table-cell text-nowrap ps-4">
                        <span className="color-swatch" style={{ backgroundColor: item.color }} aria-hidden="true" />
                        {item.color}
                      </td>
                      <td className="text-end">
                        {/* On narrow screens the buttons are one below the other, so the table fits */}
                        <span className="d-inline-flex flex-column flex-sm-row gap-2">
                          <button type="button" className="btn btn-outline-primary btn-sm" aria-label={`Edit ${item.name}`}
                            onClick={() => openForm(item)}>
                            Edit
                          </button>
                          <button type="button" className="btn btn-outline-danger btn-sm" aria-label={`Delete ${item.name}`}
                            ref={(button) => {
                              deleteButtonsRef.current.set(item.id, button)
                              return () => deleteButtonsRef.current.delete(item.id)
                            }}
                            onClick={() => setDeletingId(item.id)}>
                            Delete
                          </button>
                        </span>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default SeriesAdmin
