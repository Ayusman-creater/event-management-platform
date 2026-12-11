import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
  withCredentials: true,
})

let csrfToken = ''
let csrfRequest = null

async function getCsrfToken() {
  if (csrfToken) return csrfToken
  if (!csrfRequest) {
    csrfRequest = api.get('/auth/csrf')
      .then(({ data }) => {
        csrfToken = data.data.csrfToken
        return csrfToken
      })
      .finally(() => { csrfRequest = null })
  }
  return csrfRequest
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toUpperCase()
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const token = await getCsrfToken()
    config.headers.set('X-CSRF-Token', token)
  }
  return config
})

api.interceptors.response.use(undefined, async (error) => {
  const request = error.config
  if (error.response?.data?.code === 'CSRF_INVALID' && request && !request.__csrfRetry) {
    request.__csrfRetry = true
    csrfToken = ''
    return api(request)
  }
  return Promise.reject(error)
})

export default api
