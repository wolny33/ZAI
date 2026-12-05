// Calls to the backend API.

const TOKEN_KEY = 'accessToken'
const EXPIRES_KEY = 'accessTokenExpires'

// Called when the server rejects the token, e.g. after it expired or was revoked
let sessionExpiredHandler = () => {}

/** Sets what happens when the server ends the session. */
export function onSessionExpired(handler) {
  sessionExpiredHandler = handler
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(EXPIRES_KEY)
}

/** Returns the admin token, or null when there is none or its time has passed. */
function getToken() {
  // A missing time gives 0, so a token without it counts as expired
  if (Date.now() >= Number(localStorage.getItem(EXPIRES_KEY))) {
    clearSession()
    return null
  }
  return localStorage.getItem(TOKEN_KEY)
}

export const isLoggedIn = () => getToken() !== null

/** Error from the API, with a readable message and the field errors of an RFC 9457 response. */
export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** Sends a request (with the admin token, if there is one) and returns the JSON body, or null for 204. */
export async function request(method, path, body) {
  const headers = { Accept: 'application/json' }
  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'Cannot connect to the server. Check your connection and try again.')
  }

  if (response.status === 204) {
    return null
  }
  const data = await response.json().catch(() => null)
  if (response.status === 401 && token) {
    clearSession()
    sessionExpiredHandler()
  }
  if (!response.ok) {
    throw new ApiError(response.status, errorMessage(response.status, data), fieldErrors(data))
  }
  return data
}

/** Builds a readable message from an RFC 9457 response, or from the status when there is none. */
function errorMessage(status, problem) {
  if (problem?.detail || problem?.title) {
    return problem.detail ?? problem.title
  }
  // A proxy answers 502 or 504 without a problem body when the backend is down
  return status >= 500 ? 'The server is not available right now. Try again later.' : `The request failed (status ${status}).`
}

/** Turns the errors list of an RFC 9457 response into {field: message}. */
function fieldErrors(problem) {
  return Object.fromEntries((problem?.errors ?? []).map((error) => [error.field, error.message]))
}

export async function login(username, password) {
  const session = await request('POST', '/api/auth/login', { username, password })
  localStorage.setItem(TOKEN_KEY, session.accessToken)
  localStorage.setItem(EXPIRES_KEY, String(Date.now() + session.expiresIn * 1000))
}

export async function logout() {
  const token = getToken()
  clearSession()
  if (token) {
    // The page is logged out even if the server cannot be reached
    await fetch('/api/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {})
  }
}

// The API returns at most this many measurements in one response
export const MEASUREMENT_LIMIT = 10000


export const getSeries = () => request('GET', '/api/series')
export const createSeries = (series) => request('POST', '/api/series', series)
export const updateSeries = (id, series) => request('PUT', `/api/series/${id}`, series)
export const deleteSeries = (id) => request('DELETE', `/api/series/${id}`)

export const getSensors = () => request('GET', '/api/sensors')
export const createSensor = (sensor) => request('POST', '/api/sensors', sensor)
export const deleteSensor = (id) => request('DELETE', `/api/sensors/${id}`)

export const changePassword = (currentPassword, newPassword) =>
  request('PUT', '/api/auth/password', { currentPassword, newPassword })

/** Gets the measurements of the given series in a time range (from and to are Date objects or null), newest first. */
export function getMeasurements(seriesIds, from, to) {
  const query = new URLSearchParams({ series: seriesIds.join(','), sort: '-timestamp', limit: MEASUREMENT_LIMIT })
  if (from) {
    query.set('from', from.toISOString())
  }
  if (to) {
    query.set('to', to.toISOString())
  }
  return request('GET', `/api/measurements?${query}`)
}
