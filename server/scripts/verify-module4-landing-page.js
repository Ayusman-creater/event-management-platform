import 'dotenv/config'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { authCookieName, createAuthToken } from '../config/auth.js'
import Event from '../models/Event.js'
import '../models/Organization.js'

const eventName = 'Tech Innovate Summit 2027'
const apiBase = (process.env.API_BASE_URL || 'http://127.0.0.1:5000/api').replace(/\/+$/, '')

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)).map(([key, entry]) => [key, sortKeys(entry)]))
  }
  return value
}

function equalConfig(left, right) {
  return JSON.stringify(sortKeys(left)) === JSON.stringify(sortKeys(right))
}

async function main() {
  if (process.env.NODE_ENV === 'production' || process.env.NODE_ENV !== 'development') {
    throw new Error('This verification script is development-only; set NODE_ENV=development')
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing')

  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'event_management_db',
    serverSelectionTimeoutMS: 8000,
  })

  const event = await Event.findOne({ name: eventName })
    .select('_id organization landingPage')
    .populate({ path: 'organization', select: 'status' })
    .lean()
  if (!event?.landingPage || event.organization?.status !== 'active') {
    throw new Error('The seeded event or its active organization was not found')
  }

  const token = createAuthToken(event.organization._id)
  const csrfResponse = await fetch(`${apiBase}/auth/csrf`)
  assert.equal(csrfResponse.status, 200, 'CSRF token endpoint must respond successfully')
  const csrfBody = await csrfResponse.json()
  const csrfCookie = (csrfResponse.headers.get('set-cookie') || '').match(/event_management_csrf=([^;]+)/)?.[1]
  assert.ok(csrfCookie, 'CSRF cookie was not returned')

  const cookie = `${authCookieName}=${token}; event_management_csrf=${csrfCookie}`
  const eventUrl = `${apiBase}/events/${event._id}/landing-page`
  const readBefore = await fetch(eventUrl, { headers: { Cookie: cookie } })
  assert.equal(readBefore.status, 200, 'Authenticated landing page GET must succeed')
  const beforeBody = await readBefore.json()
  assert.ok(equalConfig(beforeBody.data.landingPage, event.landingPage), 'API data must match MongoDB before save')

  const save = await fetch(eventUrl, {
    method: 'PUT',
    headers: {
      Cookie: cookie,
      'X-CSRF-Token': csrfBody.data.csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(event.landingPage),
  })
  assert.equal(save.status, 200, 'Authenticated landing page PUT must succeed')

  const readAfter = await fetch(eventUrl, { headers: { Cookie: cookie } })
  assert.equal(readAfter.status, 200, 'Landing page must reload after save')
  const afterBody = await readAfter.json()
  assert.ok(equalConfig(afterBody.data.landingPage, event.landingPage), 'Reloaded config must match the saved MongoDB config')

  console.log(JSON.stringify({
    verified: true,
    eventName,
    getStatus: readBefore.status,
    putStatus: save.status,
    reloadStatus: readAfter.status,
    sectionCount: afterBody.data.landingPage.sections.length,
    sections: afterBody.data.landingPage.sections.map((section) => section.type),
  }, null, 2))
}

try {
  await main()
} catch (error) {
  console.error(`Module 4 API verification failed: ${error.message}`)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
