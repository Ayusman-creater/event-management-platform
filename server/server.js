import 'dotenv/config'
import app from './app.js'
import { connectDB } from './config/db.js'

const port = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'replace_with_a_long_random_secret') {
      throw new Error('JWT_SECRET must be configured before starting the API')
    }

    await connectDB()

    const server = app.listen(port, () => {
      console.log(`API listening on http://localhost:${port}`)
    })

    server.on('error', (error) => {
      console.error(`API failed to start: ${error.code || error.name}`)
      process.exitCode = 1
    })
  } catch (error) {
    const message = error.message?.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[redacted MongoDB URI]') || error.name
    console.error(`API startup failed: ${message}`)
    process.exitCode = 1
  }
}

startServer()
