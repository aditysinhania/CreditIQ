import axios from 'axios'

// Vercel / production: set VITE_API_URL to https://<your-render-service>.onrender.com/api
// Local Vite: leave unset to use /api (proxied to the backend in vite.config.js)
// Docker + nginx: leave as /api (nginx proxies to the backend service)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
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

// ── Auth ────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  me:       ()     => api.get('/auth/me'),
}

// ── Predictions ─────────────────────────────────────────────────
export const predictAPI = {
  predict:        (data) => api.post('/predictions/predict', data),
  history:        (skip = 0, limit = 50) => api.get(`/predictions/history?skip=${skip}&limit=${limit}`),
  getById:        (id)   => api.get(`/predictions/${id}`),
  verifyOnChain:  (id)   => api.get(`/predictions/${id}/verify-blockchain`),
}

// ── Analytics ───────────────────────────────────────────────────
export const analyticsAPI = {
  summary:   () => api.get('/analytics/summary'),
  modelInfo: () => api.get('/analytics/model-info'),
}

export default api
