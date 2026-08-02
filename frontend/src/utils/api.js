import axios from 'axios'

/**
 * Normalize API base so requests always hit backend `/api/*` routes.
 *
 * Accepts either:
 *   https://creditiq-api-7pam.onrender.com
 *   https://creditiq-api-7pam.onrender.com/api
 *
 * Local / Docker: unset → `/api` (Vite proxy or nginx).
 */
function resolveApiBaseUrl(raw) {
  const value = (raw || '').trim()
  if (!value) return '/api'

  const stripped = value.replace(/\/+$/, '')
  if (stripped.endsWith('/api')) return stripped
  return `${stripped}/api`
}

const apiBaseUrl = resolveApiBaseUrl(import.meta.env.VITE_API_URL)

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 30000,
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const stored = localStorage.getItem('credit-auth')
  if (stored) {
    try {
      const { state } = JSON.parse(stored)
      if (state?.token) {
        config.headers.Authorization = `Bearer ${state.token}`
      }
    } catch {}
  }
  return config
})

// Handle 401s globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('credit-auth')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Paths are relative to baseURL (…/api). Final URLs: …/api/auth/…, …/api/predictions/…, etc.
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  me:       ()     => api.get('/auth/me'),
}

export const predictAPI = {
  predict:        (data) => api.post('/predictions/predict', data),
  history:        (skip = 0, limit = 50) => api.get(`/predictions/history?skip=${skip}&limit=${limit}`),
  getById:        (id)   => api.get(`/predictions/${id}`),
  verifyOnChain:  (id)   => api.get(`/predictions/${id}/verify-blockchain`),
}

export const analyticsAPI = {
  summary:   () => api.get('/analytics/summary'),
  modelInfo: () => api.get('/analytics/model-info'),
}

export { apiBaseUrl, resolveApiBaseUrl }
export default api
