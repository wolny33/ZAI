import { useState } from 'react'
import SeriesMarker from './SeriesMarker.jsx'
import { seriesLabel } from './seriesStyle.js'
import { PRESETS } from './timeRange.js'

/** A date with an optional time (the time field can be used once a date is chosen). */
function DateTimeField({ id, label, range, onRangeChange, dateKey, timeKey }) {
  const change = (key, value) => onRangeChange({ ...range, preset: 'custom', [key]: value })
  return (
    <div className="mb-2">
      <label htmlFor={id} className="form-label small mb-1">{label}</label>
      <div className="d-flex gap-2">
        <input id={id} type="date" className="form-control form-control-sm range-date" value={range[dateKey]}
          onChange={(event) => change(dateKey, event.target.value)} />
        <input type="time" className="form-control form-control-sm range-time" aria-label={`${label} time (optional)`}
          value={range[timeKey]} disabled={!range[dateKey]} onChange={(event) => change(timeKey, event.target.value)} />
      </div>
    </div>
  )
}

/** Describes the chosen filters in a few words, e.g. "Last 7 days · 3 of 5 series". */
function filtersSummary(range, selectedCount, seriesCount) {
  const preset = PRESETS.find((item) => item.id === range.preset)
  let time = 'Own dates'
  if (preset) {
    time = preset.hours ? `Last ${preset.label}` : 'All time'
  }
  return `${time} · ${selectedCount} of ${seriesCount} series`
}

/** Filters of the view: time range (a preset or own dates) and the visible series. */
function SeriesFilter({ series, shapes, selectedIds, onSelectedIdsChange, range, onRangeChange }) {
  // On narrow screens the filters start folded, so that the chart is in sight at once
  const [open, setOpen] = useState(false)

  function toggleSeries(id) {
    onSelectedIdsChange(selectedIds.includes(id) ? selectedIds.filter((other) => other !== id) : [...selectedIds, id])
  }

  return (
    <section className="card border-0 shadow-sm rounded-4 d-print-none" aria-labelledby="filters-title">
      <div className="card-body p-4">
        <h2 id="filters-title" className="h5 mb-3 d-none d-lg-block">Filters</h2>
        {/* On narrow screens the heading is a button that folds and unfolds the filters */}
        <h2 className={`h5 d-lg-none ${open ? 'mb-3' : 'mb-0'}`}>
          <button type="button" className="filters-toggle" aria-expanded={open} aria-controls="filters-body"
            onClick={() => setOpen(!open)}>
            <span>
              Filters
              <span className="d-block small fw-normal text-body-secondary">
                {filtersSummary(range, selectedIds.length, series.length)}
              </span>
            </span>
            <span aria-hidden="true">{open ? '▴' : '▾'}</span>
          </button>
        </h2>

        <div id="filters-body" className={open ? 'filters-body' : 'filters-body is-folded'}>
          <fieldset className="mb-4">
            <legend className="form-label fs-6 fw-semibold">Time range</legend>
            <div className="btn-group w-100 mb-3" role="group" aria-label="Quick time ranges">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`btn btn-sm ${range.preset === preset.id ? 'btn-primary' : 'btn-outline-primary'}`}
                  aria-pressed={range.preset === preset.id}
                  onClick={() => onRangeChange({ preset: preset.id, fromDate: '', fromTime: '', toDate: '', toTime: '' })}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <DateTimeField id="range-from" label="From" range={range} onRangeChange={onRangeChange}
              dateKey="fromDate" timeKey="fromTime" />
            <DateTimeField id="range-to" label="To" range={range} onRangeChange={onRangeChange}
              dateKey="toDate" timeKey="toTime" />
          </fieldset>

          <fieldset>
            <legend className="form-label fs-6 fw-semibold">Series</legend>
            <div className="d-flex gap-2 mb-2">
              {/* The names tell these apart from the "All" time range for screen readers */}
              <button type="button" className="btn btn-outline-primary btn-sm" aria-label="All series"
                onClick={() => onSelectedIdsChange(series.map((item) => item.id))}>All</button>
              <button type="button" className="btn btn-outline-primary btn-sm" aria-label="None of the series"
                onClick={() => onSelectedIdsChange([])}>None</button>
            </div>
            {series.length === 0 && <p className="small mb-0">No series yet.</p>}
            {series.map((item) => (
              <div key={item.id} className="form-check">
                <input
                  id={`series-${item.id}`}
                  type="checkbox"
                  className="form-check-input"
                  checked={selectedIds.includes(item.id)}
                  onChange={() => toggleSeries(item.id)}
                />
                <label htmlFor={`series-${item.id}`} className="form-check-label d-flex align-items-start gap-2">
                  <SeriesMarker color={item.color} shape={shapes.get(item.id)} />
                  {seriesLabel(item)}
                </label>
              </div>
            ))}
          </fieldset>
        </div>
      </div>
    </section>
  )
}

export default SeriesFilter