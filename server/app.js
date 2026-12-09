import cors from 'cors'
import express from 'express'

const app = express()

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'event-management-api' })
})

app.use((_req, res) => {
  res.status(404).json({ message: 'Route not found' })
})

export default app
