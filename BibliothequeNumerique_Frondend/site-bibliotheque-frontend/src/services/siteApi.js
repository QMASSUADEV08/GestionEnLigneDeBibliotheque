// Modifier cette ligne si vous ne souhaitez pas utiliser de fichier .env.
export const API_BASE =
  'http://localhost/dashboard/BibliothequeNumerique/BibliothequeNumerique_Backend/public/index.php'

const TOKEN_KEY = 'bn_site_api_token'
const REFRESH_TOKEN_KEY = 'bn_site_refresh_token'

const getToken = () => localStorage.getItem(TOKEN_KEY) || ''
const getRefreshToken = () => localStorage.getItem(REFRESH_TOKEN_KEY) || ''

const setTokens = ({ token, refresh_token: refreshToken }) => {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
}

const clearTokens = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

const parseJson = async (response) => {
  const text = await response.text()
  if (!text) return null
  const cleaned = text.replace(/^\uFEFF+/, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const firstObject = cleaned.indexOf('{')
    const firstArray = cleaned.indexOf('[')
    const start =
      firstObject === -1
        ? firstArray
        : firstArray === -1
          ? firstObject
          : Math.min(firstObject, firstArray)
    if (start > 0) {
      try {
        return JSON.parse(cleaned.slice(start))
      } catch {
        return null
      }
    }
    return null
  }
}

const request = async (path, options = {}) => {
  const headers = options.headers || {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    }
  })

  const data = await parseJson(response)
  if (!response.ok) {
    const error = new Error(data?.error || data?.message || 'Erreur serveur')
    error.status = response.status
    error.data = data
    throw error
  }
  return data
}

const requestWithRefresh = async (path, options = {}) => {
  try {
    return await request(path, options)
  } catch (error) {
    if (error?.status !== 401 || path.startsWith('/api/auth/')) throw error
    const refreshToken = getRefreshToken()
    if (!refreshToken) throw error
    const refreshed = await request('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken })
    })
    setTokens(refreshed || {})
    return request(path, options)
  }
}

export const siteApi = {
  setTokens,
  clearTokens,

  loginUser: (payload) =>
    request('/api/auth/login-user', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => requestWithRefresh('/api/auth/me'),
  logout: () =>
    requestWithRefresh('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: getRefreshToken() })
    }),
  changePassword: (payload) =>
    requestWithRefresh('/api/auth/password/change', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateProfile: (payload) =>
    requestWithRefresh('/api/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  getPublicLivres: () => request('/api/public/livres'),
  getMyEmprunts: () => requestWithRefresh('/api/site/emprunts'),
  createMyEmprunt: (payload) =>
    requestWithRefresh('/api/site/emprunts', { method: 'POST', body: JSON.stringify(payload) }),
  updateMyEmpruntStatus: (id, payload) =>
    requestWithRefresh(`/api/site/emprunts/${id}/statut`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  getMyReservations: () => requestWithRefresh('/api/site/reservations'),
  createMyReservation: (payload) =>
    requestWithRefresh('/api/site/reservations', { method: 'POST', body: JSON.stringify(payload) }),
  updateMyReservationStatus: (id, payload) =>
    requestWithRefresh(`/api/site/reservations/${id}/statut`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  getMyNotifications: (params = {}) => {
    const query = new URLSearchParams()
    if (params.limit) query.set('limit', String(params.limit))
    if (params.offset) query.set('offset', String(params.offset))
    if (params.canal) query.set('canal', String(params.canal))
    if (params.statut) query.set('statut', String(params.statut))
    const q = query.toString()
    return requestWithRefresh(`/api/site/notifications${q ? `?${q}` : ''}`)
  },
  getMyNotificationsUnreadCount: (params = {}) => {
    const query = new URLSearchParams()
    if (params.canal) query.set('canal', String(params.canal))
    const q = query.toString()
    return requestWithRefresh(`/api/site/notifications/unread-count${q ? `?${q}` : ''}`)
  },
  markMyNotificationRead: (id) =>
    requestWithRefresh(`/api/site/notifications/${id}/read`, { method: 'POST' }),
  markAllMyNotificationsRead: (payload = {}) =>
    requestWithRefresh('/api/site/notifications/read-all', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
}
