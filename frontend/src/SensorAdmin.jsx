import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import { Link } from 'react-router'
import { deleteSensor, getSensors, getSeries } from './api.js'
import ConfirmRow from './ConfirmRow.jsx'
import SensorForm from './SensorForm.jsx'
import SeriesMarker from './SeriesMarker.jsx'
import { assignShapes, seriesLabel } from './seriesStyle.js'
import { flushSync } from 'react-dom'
import { usePageTitle } from './usePageTitle.js'

const formatTime = (time) => format(new Date(time), 'yyyy-MM-dd HH:mm')
const lastMeasurement = (sensor) => (sensor.lastMeasurementAt ? formatTime(sensor.lastMeasurementAt) : 'Never')

/** Shows the key of a newly registered sensor. */
function NewSensorKey({ sensorName, apiKey, onDone }) {
  const [copyState, setCopyState] = useState(null)
  const keyRef = useRef(null)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(apiKey)
      setCopyState('Copied.')
    } catch {
      // Without clipboard access the key is selected, so Ctrl+C copies it
      keyRef.current.select()
      setCopyState('Could not copy, press Ctrl+C to copy the selected key.')
    }
  }

  return (
    <section className="card border-0 shadow-sm rounded-4" aria-labelledby="sensor-key-title">
      <div className="card-body p-4">
        <h2 id="sensor-key-title" className="h5 mb-3">Sensor "{sensorName}" registered</h2>
        <div className="alert alert-warning">
          Copy this API key now and give it to the sensor. It will not be shown again.
        </div>
        <label htmlFor="sensor-key" className="form-label">API key</label>
        <div className="input-group">
          <input ref={keyRef} id="sensor-key" className="form-control font-monospace" readOnly value={apiKey}
            onFocus={(event) => event.target.select()} />
          <button type="button" className="btn btn-outline-primary" autoFocus onClick={copy}>Copy</button>
        </div>
        <p className="small text-body-secondary mt-2 mb-0" aria-live="polite">{copyState}</p>
        <div className="d-flex justify-content-end mt-3">
          <button type="button" className="btn btn-primary" onClick={onDone}>Done</button>
        </div>
      </div>
    </section>
  )
}

/** Sensors section of the admin panel: the list of the sensors, registering and unregistering them. */
function SensorAdmin() {
  usePageTitle('Sensors')
  const [sensors, setSensors] = useState([])
  const [series, setSeries] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  // The sensor just registered, with its key; kept only here, so the key is gone once this is cleared
  const [created, setCreated] = useState(null)
  const [notice, setNotice] = useState(null)
  // The sensor whose row asks to confirm the unregistering
  const [removingId, setRemovingId] = useState(null)
  const [removeSending, setRemoveSending] = useState(false)
  const registerButtonRef = useRef(null)
  const noticeRef = useRef(null)
  // Unregister buttons of the rows by sensor id, to give the focus back after a cancelled removal
  const unregisterButtonsRef = useRef(new Map())

  useEffect(() => {
    let ignore = false
    Promise.all([getSensors(), getSeries()])
      .then(([sensorData, seriesData]) => {
        if (!ignore) {
          setSensors(sensorData)
          setSeries(seriesData)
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
  const seriesById = new Map(series.map((item) => [item.id, item]))

  const openForm = () => {
    setNotice(null)
    setCreated(null)
    setRemovingId(null)
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    // The form is gone, so the keyboard focus goes back to the list
    registerButtonRef.current.focus()
  }

  const handleSaved = (sensor) => {
    // The key is shown once, so the list keeps the sensor without it
    const { apiKey, ...listed } = sensor
    setSensors([...sensors, listed])
    setFormOpen(false)
    setCreated({ name: sensor.name, apiKey })
  }

  const closeKey = () => {
    setCreated(null)
    registerButtonRef.current.focus()
  }

  const unregister = async (sensor) => {
    setRemoveSending(true)
    let message
    try {
      await deleteSensor(sensor.id)
      message = { kind: 'success', text: `Sensor "${sensor.name}" unregistered. Its key no longer works.` }
    } catch (err) {
      message = { kind: 'danger', text: err.message }
    }
    // The changes are shown at once, so that the focus can move from the question to the message
    flushSync(() => {
      if (message.kind === 'success') {
        setSensors(sensors.filter((other) => other.id !== sensor.id))
      }
      setNotice(message)
      setRemoveSending(false)
      setRemovingId(null)
    })
    noticeRef.current.focus()
  }

  const cancelUnregister = (id) => {
    // The row is shown again at once, so that the focus can go back to its Unregister button
    flushSync(() => setRemovingId(null))
    unregisterButtonsRef.current.get(id).focus()
  }

  return (
    <div className="admin-section">
      {formOpen && <SensorForm series={series} onSaved={handleSaved} onCancel={closeForm} />}
      {created && <NewSensorKey sensorName={created.name} apiKey={created.apiKey} onDone={closeKey} />}

      <section className="card border-0 shadow-sm rounded-4" aria-labelledby="sensors-title">
        <div className="card-body p-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h2 id="sensors-title" className="h5 mb-0">Sensors</h2>
            <button ref={registerButtonRef} type="button" className="btn btn-primary btn-sm"
              disabled={series.length === 0} onClick={openForm}>
              Register sensor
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
          {loaded && !loadError && series.length === 0 && (
            <p className="mb-0">A sensor sends its measurements to a series, so <Link to="../series">create a series</Link> first.</p>
          )}
          {loaded && !loadError && series.length > 0 && sensors.length === 0 && <p className="mb-0">No sensors yet.</p>}

          {sensors.length > 0 && (
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <caption className="visually-hidden">All sensors with their series and the time of their last measurement.</caption>
                <thead>
                  <tr>
                    <th scope="col">Sensor and series</th>
                    {/* Hidden on narrow screens, where the table would not fit */}
                    <th scope="col" className="d-none d-lg-table-cell">Registered</th>
                    <th scope="col" className="d-none d-sm-table-cell">Last measurement</th>
                    <th scope="col" className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sensors.map((sensor) => {
                    const sensorSeries = seriesById.get(sensor.seriesId)
                    return removingId === sensor.id ? (
                      <ConfirmRow key={sensor.id} colSpan={4}
                        question={`Unregister "${sensor.name}"? Its key stops working at once. Its measurements stay.`}
                        action="Unregister" sending={removeSending} onConfirm={() => unregister(sensor)}
                        onCancel={() => cancelUnregister(sensor.id)} />
                    ) : (
                      <tr key={sensor.id}>
                        <td>
                          {sensor.name}
                          {/* The series in a smaller second line, so the table fits narrow screens */}
                          {sensorSeries && (
                            <span className="d-flex align-items-start gap-2 small text-body-secondary">
                              <SeriesMarker color={sensorSeries.color} shape={shapes.get(sensorSeries.id)} />
                              {seriesLabel(sensorSeries)}
                            </span>
                          )}
                          {/* On the narrowest screens the last measurement moves here from its own column */}
                          <span className="d-block d-sm-none small text-body-secondary">
                            Last measurement: <span className="text-nowrap">{lastMeasurement(sensor)}</span>
                          </span>
                        </td>
                        <td className="d-none d-lg-table-cell text-nowrap">{formatTime(sensor.createdAt)}</td>
                        <td className="d-none d-sm-table-cell">{lastMeasurement(sensor)}</td>
                        <td className="text-end">
                          <button type="button" className="btn btn-outline-danger btn-sm"
                            aria-label={`Unregister ${sensor.name}`}
                            ref={(button) => {
                              unregisterButtonsRef.current.set(sensor.id, button)
                              return () => unregisterButtonsRef.current.delete(sensor.id)
                            }}
                            onClick={() => setRemovingId(sensor.id)}>
                            Unregister
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default SensorAdmin
