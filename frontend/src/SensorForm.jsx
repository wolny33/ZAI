import { useState } from 'react'
import { createSensor } from './api.js'
import { seriesLabel } from './seriesStyle.js'
import TextField from './TextField.jsx'

/** Checks the fields with the same rules as the server; returns {field: message} for the wrong ones. */
function validate(fields) {
  const errors = {}
  const name = fields.name.trim()
  if (name === '') {
    errors.name = 'Enter a name.'
  } else if (name.length > 100) {
    errors.name = 'Use at most 100 characters.'
  }
  if (fields.seriesId === '') {
    errors.seriesId = 'Choose a series.'
  }
  return errors
}

/** Form that registers a sensor for one of the series. */
function SensorForm({ series, onSaved, onCancel }) {
  // Field names match the API, so the server's field errors land under the right fields
  const [fields, setFields] = useState({ name: '', seriesId: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [sending, setSending] = useState(false)

  const setField = (key) => (event) => setFields({ ...fields, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    const errors = validate(fields)
    setFieldErrors(errors)
    setError(null)
    if (Object.keys(errors).length > 0) {
      return
    }

    setSending(true)
    try {
      onSaved(await createSensor({ name: fields.name.trim(), seriesId: Number(fields.seriesId) }))
    } catch (saveError) {
      setError(saveError.message)
      setFieldErrors(saveError.fieldErrors ?? {})
      setSending(false)
    }
  }

  return (
    <section className="card border-0 shadow-sm rounded-4" aria-labelledby="sensor-form-title">
      <div className="card-body p-4">
        <h2 id="sensor-form-title" className="h5 mb-3">Register sensor</h2>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <form onSubmit={submit} noValidate>
          <div className="series-form-fields">
            <TextField id="sensor-name" label="Name" autoFocus value={fields.name} onChange={setField('name')}
              error={fieldErrors.name} />
            <div className="mb-3">
              <label htmlFor="sensor-series" className="form-label">Series</label>
              <select id="sensor-series" className={fieldErrors.seriesId ? 'form-select is-invalid' : 'form-select'}
                value={fields.seriesId} onChange={setField('seriesId')} aria-invalid={fieldErrors.seriesId ? true : undefined}
                aria-describedby={fieldErrors.seriesId ? 'sensor-series-error' : undefined}>
                <option value="">Choose a series…</option>
                {series.map((item) => <option key={item.id} value={item.id}>{seriesLabel(item)}</option>)}
              </select>
              {fieldErrors.seriesId && (
                <div id="sensor-series-error" className="invalid-feedback">{fieldErrors.seriesId}</div>
              )}
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? 'Registering…' : 'Register'}
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

export default SensorForm
