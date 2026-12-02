import { useState } from 'react'
import { createSeries, updateSeries } from './api.js'
import SeriesMarker from './SeriesMarker.jsx'
import { COLORS, SHAPE_NAMES, SHAPES } from './seriesStyle.js'
import TextField from './TextField.jsx'

// Common sensor units suggested in the unit field; any other unit can be typed too
const UNITS = ['°C', '°F', '%', 'hPa', 'mm', 'm/s', 'km/h', 'lx', 'ppm', 'µg/m³', 'V', 'W']

/** Turns the text of a number field into a number; gives null for an empty field or a text that is not a number. */
function toNumber(text) {
  // Number('') is 0, so an empty field is checked first
  if (text.trim() === '' || !Number.isFinite(Number(text))) {
    return null
  }
  return Number(text)
}

/** Checks the fields with the same rules as the server; returns {field: message} for the wrong ones. */
function validate(fields) {
  const errors = {}
  const name = fields.name.trim()
  if (name === '') {
    errors.name = 'Enter a name.'
  } else if (name.length > 100) {
    errors.name = 'Use at most 100 characters.'
  }
  if (fields.unit.trim().length > 20) {
    errors.unit = 'Use at most 20 characters.'
  }
  const minValue = toNumber(fields.minValue)
  const maxValue = toNumber(fields.maxValue)
  if (minValue === null) {
    errors.minValue = 'Enter a number.'
  }
  if (maxValue === null) {
    errors.maxValue = 'Enter a number.'
  } else if (minValue !== null && minValue >= maxValue) {
    errors.maxValue = 'Must be greater than the minimum.'
  }
  return errors
}

/**
 * Form that creates a series, or changes the given one. A new series gets the first shape and color
 * that other series do not use yet.
 */
function SeriesForm({ series, shape, usedShapes, usedColors, onSaved, onCancel }) {
  const editing = series !== null
  // Field names match the API, so the server's field errors land under the right fields
  const [fields, setFields] = useState(() => ({
    name: series?.name ?? '',
    unit: series?.unit ?? '',
    minValue: editing ? String(series.minValue) : '',
    maxValue: editing ? String(series.maxValue) : '',
    color: series?.color ?? COLORS.find((color) => !usedColors.has(color)) ?? COLORS[0],
    icon: shape ?? SHAPES.find((item) => !usedShapes.has(item)) ?? SHAPES[0],
  }))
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

    const body = {
      name: fields.name.trim(),
      minValue: Number(fields.minValue),
      maxValue: Number(fields.maxValue),
      color: fields.color,
      icon: fields.icon,
      unit: fields.unit.trim() || null,
    }
    setSending(true)
    try {
      onSaved(editing ? await updateSeries(series.id, body) : await createSeries(body))
    } catch (saveError) {
      setError(saveError.message)
      setFieldErrors(saveError.fieldErrors ?? {})
      setSending(false)
    }
  }

  return (
    <section className="card border-0 shadow-sm rounded-4" aria-labelledby="series-form-title">
      <div className="card-body p-4">
        <h2 id="series-form-title" className="h5 mb-3">{editing ? `Change series: ${series.name}` : 'New series'}</h2>
        {error && <div className="alert alert-danger" role="alert">{error}</div>}
        <form onSubmit={submit} noValidate>
          <div className="series-form-fields">
            <TextField id="series-name" label="Name" autoFocus value={fields.name} onChange={setField('name')}
              error={fieldErrors.name} />
            <TextField id="series-unit" label="Unit (optional)" placeholder="e.g. °C" list="series-units"
              value={fields.unit} onChange={setField('unit')} error={fieldErrors.unit} />
            <datalist id="series-units">
              {UNITS.map((unit) => <option key={unit} value={unit} />)}
            </datalist>
            <TextField id="series-min" label="Minimum value" type="number" step="any" value={fields.minValue}
              onChange={setField('minValue')} error={fieldErrors.minValue} />
            <TextField id="series-max" label="Maximum value" type="number" step="any" value={fields.maxValue}
              onChange={setField('maxValue')} error={fieldErrors.maxValue} />
          </div>

          <div className="mb-3">
            <label htmlFor="series-color" className="form-label">Color</label>
            <input id="series-color" type="color" className="form-control form-control-color" value={fields.color}
              onChange={setField('color')} />
          </div>

          <fieldset className="mb-4">
            <legend className="form-label fs-6">Point shape</legend>
            <div className="d-flex flex-wrap column-gap-4 row-gap-2">
              {SHAPES.map((item) => (
                <div key={item} className="form-check mb-0">
                  <input id={`series-shape-${item}`} className="form-check-input" type="radio" name="series-shape"
                    value={item} checked={fields.icon === item} onChange={setField('icon')} />
                  <label htmlFor={`series-shape-${item}`} className="form-check-label d-inline-flex align-items-center gap-1">
                    <SeriesMarker color={fields.color} shape={item} />
                    {SHAPE_NAMES[item]}
                    {/* Marks the shapes already used by other series */}
                    {usedShapes.has(item) && <span className="small text-body-secondary">(used)</span>}
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </div>
    </section>
  )
}

export default SeriesForm
