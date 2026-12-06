import { useEffect, useMemo, useRef, useState } from 'react'
import { getMeasurements, getSeries, MEASUREMENT_LIMIT } from './api.js'
import MeasurementChart from './MeasurementChart.jsx'
import MeasurementTable from './MeasurementTable.jsx'
import SeriesFilter from './SeriesFilter.jsx'
import { assignShapes } from './seriesStyle.js'
import { tableRows } from './tableRows.js'
import { rangeDates } from './timeRange.js'
import { usePageTitle } from './usePageTitle.js'

// More series do not fit well side by side in the printed table
const PRINT_SERIES_LIMIT = 8

function Dashboard() {
  usePageTitle('Dashboard')
  const [series, setSeries] = useState([])
  const [seriesLoaded, setSeriesLoaded] = useState(false)
  const [seriesError, setSeriesError] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [range, setRange] = useState({ preset: 'all', fromDate: '', fromTime: '', toDate: '', toTime: '' })
  // The last answer for the measurements, together with the filters it was asked for
  const [result, setResult] = useState(null)
  // The table row selected with a click, whose points the chart highlights
  const [selectedKey, setSelectedKey] = useState(null)
  // The choice of series for which printing showed the warning, so that it goes away with another choice
  const [printWarnedFor, setPrintWarnedFor] = useState(null)
  const printWarningRef = useRef(null)

  useEffect(() => {
    let ignore = false
    getSeries()
      .then((data) => {
        if (!ignore) {
          setSeries(data)
          setSelectedIds(data.map((item) => item.id))
          setSeriesLoaded(true)
        }
      })
      .catch((err) => {
        if (!ignore) {
          setSeriesError(err.message)
          setSeriesLoaded(true)
        }
      })
    return () => {
      ignore = true
    }
  }, [])

  const rangeError = rangeDates(range).error
  // Kept between renders, so that the chart is updated only when they really change
  const shapes = useMemo(() => assignShapes(series), [series])
  // All units in the order of the series ('' for no unit); each unit gets its own y axis
  const units = useMemo(() => [...new Set(series.map((item) => item.unit ?? ''))], [series])

  useEffect(() => {
    const { from, to, error } = rangeDates(range)
    if (selectedIds.length === 0 || error) {
      return
    }
    let ignore = false
    getMeasurements(selectedIds, from, to)
      .then((data) => {
        if (!ignore) {
          setResult({ selectedIds, range, measurements: data, error: null })
        }
      })
      .catch((err) => {
        if (!ignore) {
          setResult({ selectedIds, range, measurements: [], error: err.message })
        }
      })
    return () => {
      ignore = true
    }
  }, [selectedIds, range])

  // The answer is current only if it was asked for exactly these filters
  const current = result?.selectedIds === selectedIds && result?.range === range
  const loading = selectedIds.length > 0 && !rangeError && !current
  // The chart keeps the last good answer while new data loads, so it changes smoothly
  const shown = result && !result.error ? result : null
  const shownSeries = useMemo(
    () => (shown ? series.filter((item) => shown.selectedIds.includes(item.id)) : []),
    [series, shown],
  )
  const showChart = selectedIds.length > 0 && !rangeError && shown?.measurements.length > 0

  const rows = useMemo(() => (shown ? tableRows(shownSeries, shown.measurements) : []), [shownSeries, shown])
  const selectedRow = rows.find((row) => row.key === selectedKey)
  const highlightedIds = useMemo(
    () => (selectedRow ? selectedRow.cells.filter((cell) => cell !== null).map((cell) => cell.id) : []),
    [selectedRow],
  )

  const tooManyToPrint = shownSeries.length > PRINT_SERIES_LIMIT
  const printWarning = `${shownSeries.length} series are selected, but at most ${PRINT_SERIES_LIMIT} fit well in the printed table. Select fewer series, or print anyway.`
  const print = () => {
    if (tooManyToPrint) {
      setPrintWarnedFor(selectedIds)
    } else {
      window.print()
    }
  }

  // Ctrl+P gets the same warning as the Print button; printing from the browser's menu cannot be stopped
  useEffect(() => {
    if (!tooManyToPrint) {
      return
    }
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p') {
        event.preventDefault()
        setPrintWarnedFor(selectedIds)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tooManyToPrint, selectedIds])

  // The warning may be out of sight, e.g. after Ctrl+P while reading the table
  useEffect(() => {
    printWarningRef.current?.scrollIntoView({ block: 'nearest' })
  }, [printWarnedFor])

  // A second click on the selected row clears the selection
  const selectRow = (key) => setSelectedKey(key === selectedKey ? null : key)
  // A click on a point of the chart selects the row with that measurement
  const selectPoint = (id) => setSelectedKey(rows.find((row) => row.cells.some((cell) => cell?.id === id))?.key ?? null)

  return (
    <>
      {/* Without the series there is nothing to filter or show */}
      {seriesError && <div className="alert alert-danger" role="alert">{seriesError}</div>}

      {/* The panel appears at once with the list of series, so nothing has to move later */}
      {!seriesLoaded && <p role="status" className="text-body-secondary">Loading…</p>}

      {seriesLoaded && !seriesError && (
        <div className="dashboard">
          <SeriesFilter series={series} shapes={shapes} selectedIds={selectedIds}
            onSelectedIdsChange={setSelectedIds} range={range} onRangeChange={setRange} />
          <div className="dashboard-main">
            <section className="card border-0 shadow-sm rounded-4" aria-labelledby="chart-title">
              <div className="card-body p-4">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <h2 id="chart-title" className="h5 mb-0 me-auto">Chart</h2>
                  {loading && <span role="status" className="small text-body-secondary d-print-none">Loading…</span>}
                  {showChart && (
                    <button type="button" className="btn btn-outline-secondary btn-sm d-print-none"
                      onClick={print}>
                      Print
                    </button>
                  )}
                </div>
                {printWarnedFor === selectedIds && tooManyToPrint && (
                  <div ref={printWarningRef} className="alert alert-warning d-flex flex-wrap align-items-center gap-2 d-print-none"
                    role="alert">
                    <span className="me-auto">{printWarning}</span>
                    <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => window.print()}>
                      Print anyway
                    </button>
                  </div>
                )}
                {rangeError && <div className="alert alert-warning mb-0" role="alert">{rangeError}</div>}
                {!rangeError && selectedIds.length === 0 && <p className="mb-0">Select at least one series.</p>}
                {current && result.error && <div className="alert alert-danger mb-0" role="alert">{result.error}</div>}
                {current && !result.error && result.measurements.length === 0 && (
                  <p className="mb-0">No measurements in this time range.</p>
                )}
                {/* Keeps the place of the chart while the first measurements load */}
                {loading && !showChart && <div className="chart-box" />}
                {showChart && (
                  <MeasurementChart series={shownSeries} shapes={shapes} units={units} measurements={shown.measurements}
                    highlightedIds={highlightedIds} onPointClick={selectPoint} />
                )}
                {showChart && shown.measurements.length === MEASUREMENT_LIMIT && (
                  <p className="small text-body-secondary mt-2 mb-0">
                    Showing the latest {MEASUREMENT_LIMIT} measurements, narrow the time range to see older ones.
                  </p>
                )}
              </div>
            </section>
            {showChart && (
              <section className="card border-0 shadow-sm rounded-4" aria-labelledby="table-title">
                <div className="card-body p-4">
                  <h2 id="table-title" className="h5 mb-3">Measurements</h2>
                  <MeasurementTable series={shownSeries} shapes={shapes} rows={rows} selectedKey={selectedKey}
                    onSelect={selectRow} />
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default Dashboard
