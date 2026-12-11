import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import authRoutes from './routes/authRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import eventRoutes from './routes/eventRoutes.js'
import publicEventRoutes from './routes/publicEventRoutes.js'
import { eventMediaDirectory } from './utils/eventMediaStorage.js'
import { requireCsrf } from './middleware/requireCsrf.js'

const app = express()
const allowedOrigins = new Set([
  'http://localhost:5173',
  'https://event-management-platform.ayushmansahuayush9.workers.dev',
])

app.use(cors({
  origin(origin, callback) {
    callback(null, allowedOrigins.has(origin))
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  optionsSuccessStatus: 204,
}))
app.use(express.json({ limit: '2mb' }))
app.use(cookieParser())
app.use('/api', requireCsrf)

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'event-management-api' })
})

app.use('/api/auth', authRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/public/events', publicEventRoutes)

app.use('/api/events', eventRoutes)
app.use('/uploads/events', express.static(eventMediaDirectory, {
  dotfiles: 'deny',
  index: false,
  setHeaders(response) {
    response.setHeader('X-Content-Type-Options', 'nosniff')
  },
}))

app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' })
})

app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large' })
  }
  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({ success: false, message: 'Request body must be valid JSON' })
  }

  console.error(`API request failed: ${error?.name || 'Error'}`)
  return res.status(500).json({ success: false, message: 'An unexpected server error occurred' })
})

export default app
