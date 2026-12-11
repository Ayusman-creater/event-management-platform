import assert from 'node:assert/strict'
import { once } from 'node:events'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import test, { after, before } from 'node:test'
import app from '../app.js'
import { csrfCookieName, getCsrfCookieOptions, isValidCsrfToken } from '../config/csrf.js'
import { getAuthCookieOptions } from '../config/auth.js'
import Event from '../models/Event.js'
import Organization from '../models/Organization.js'
import Registration from '../models/Registration.js'
import { storeEventMedia } from '../utils/eventMediaStorage.js'

const originalSecret = process.env.JWT_SECRET
const originalFindById = Organization.findById
const originalEventFind = Event.find
const originalEventFindOne = Event.findOne
const originalEventFindOneAndDelete = Event.findOneAndDelete
const originalCountDocuments = Event.countDocuments
const originalEventAggregate = Event.aggregate
const originalRegistrationCreate = Registration.create
const originalRegistrationFind = Registration.find
const originalRegistrationAggregate = Registration.aggregate
const organizationA = 'aaaaaaaaaaaaaaaaaaaaaaaa'
const organizationB = 'bbbbbbbbbbbbbbbbbbbbbbbb'

const fixtureEvents = [
  {
    _id: '111111111111111111111111',
    organization: organizationA,
    name: 'Organization A Summit',
    description: 'In-memory isolation fixture',
    category: 'Conference',
    eventDate: new Date('2030-06-01T00:00:00.000Z'),
    startTime: '09:00',
    endTime: '10:00',
    venue: 'A Hall',
    eventMode: 'offline',
    organizerName: 'A Events',
    organizerEmail: 'a@example.test',
    organizerPhone: '+1 555 123 4567',
    banner: '',
    logo: '',
    bannerPublicId: '',
    logoPublicId: '',
    status: 'draft',
    slug: 'organization-a-summit-111111',
    landingPage: undefined,
    createdAt: new Date('2029-01-01T00:00:00.000Z'),
    updatedAt: new Date('2029-01-01T00:00:00.000Z'),
    async save() { return this },
  },
  {
    _id: '222222222222222222222222',
    organization: organizationB,
    name: 'Organization B Workshop',
    description: 'In-memory isolation fixture',
    category: 'Workshop',
    eventDate: new Date('2030-07-01T00:00:00.000Z'),
    startTime: '13:00',
    endTime: '14:00',
    venue: '',
    eventMode: 'online',
    organizerName: 'B Events',
    organizerEmail: 'b@example.test',
    organizerPhone: '+1 555 987 6543',
    banner: '',
    logo: '',
    bannerPublicId: '',
    logoPublicId: '',
    status: 'published',
    slug: 'organization-b-workshop-222222',
    landingPage: undefined,
    createdAt: new Date('2029-02-01T00:00:00.000Z'),
    updatedAt: new Date('2029-02-01T00:00:00.000Z'),
    async save() { return this },
  },
]

let server
let baseUrl

function filterEvents(filter) {
  return fixtureEvents.filter((event) => {
    if (filter.organization && String(filter.organization) !== event.organization) return false
    if (filter._id && String(filter._id) !== event._id) return false
    if (filter.slug && filter.slug !== event.slug) return false
    if (filter.status && filter.status !== event.status) return false
    if (filter.name) {
      const pattern = filter.name.$regex instanceof RegExp
        ? filter.name.$regex
        : new RegExp(filter.name.$regex, filter.name.$options)
      if (!pattern.test(event.name)) return false
    }
    return true
  })
}

function tokenFor(organizationId) {
  return jwt.sign({ sub: organizationId }, process.env.JWT_SECRET, { expiresIn: '5m' })
}

async function getAs(url, organizationId) {
  return fetch(`${baseUrl}${url}`, {
    headers: { Cookie: `event_management_token=${tokenFor(organizationId)}` },
  })
}

async function getCsrfCredentials() {
  const response = await fetch(`${baseUrl}/api/auth/csrf`)
  const { data } = await response.json()
  const setCookie = response.headers.get('set-cookie') || ''
  const cookieToken = setCookie.match(new RegExp(`${csrfCookieName}=([^;]+)`))?.[1]
  assert.ok(cookieToken)
  return { token: data.csrfToken, cookie: `${csrfCookieName}=${cookieToken}` }
}

before(async () => {
  process.env.JWT_SECRET = 'runtime-security-test-secret'
  Organization.findById = async (id) => ({ _id: id, status: 'active' })
  Event.find = (filter) => {
    const rows = filterEvents(filter)
    const query = { offset: 0, limitCount: rows.length }
    return {
      select() { return this },
      sort() { return this },
      skip(value) { query.offset = value; return this },
      limit(value) { query.limitCount = value; return this },
      lean() { return Promise.resolve(rows.slice(query.offset, query.offset + query.limitCount)) },
    }
  }
  Event.countDocuments = async (filter) => filterEvents(filter).length
  Registration.create = async (values) => ({ registrationId: values.registrationId, registeredAt: new Date() })
  Event.findOne = (filter) => {
    const result = filterEvents(filter)[0] || null
    return {
      select() { return this },
      lean: async () => result,
      then(resolve, reject) { return Promise.resolve(result).then(resolve, reject) },
    }
  }
  Event.findOneAndDelete = async (filter) => filterEvents(filter)[0] || null

  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (server?.listening) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  Organization.findById = originalFindById
  Event.find = originalEventFind
  Event.findOne = originalEventFindOne
  Event.findOneAndDelete = originalEventFindOneAndDelete
  Event.countDocuments = originalCountDocuments
  Event.aggregate = originalEventAggregate
  Registration.create = originalRegistrationCreate
  Registration.find = originalRegistrationFind
  Registration.aggregate = originalRegistrationAggregate
  if (originalSecret === undefined) delete process.env.JWT_SECRET
  else process.env.JWT_SECRET = originalSecret
})

test('CSRF token is issued, required for writes, and authentication remains required', async () => {
  const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`)
  assert.equal(csrfResponse.status, 200)
  const { data } = await csrfResponse.json()
  const setCookie = csrfResponse.headers.get('set-cookie') || ''
  const cookieToken = setCookie.match(new RegExp(`${csrfCookieName}=([^;]+)`))?.[1]

  assert.ok(cookieToken)
  assert.equal(cookieToken, data.csrfToken)
  assert.equal(isValidCsrfToken(cookieToken), true)
  assert.equal(getCsrfCookieOptions().httpOnly, true)

  const missingHeader = await fetch(`${baseUrl}/api/events`, {
    method: 'POST',
    headers: { Cookie: `${csrfCookieName}=${cookieToken}` },
  })
  assert.equal(missingHeader.status, 403)
  assert.equal((await missingHeader.json()).code, 'CSRF_INVALID')

  const validCsrfWithoutSession = await fetch(`${baseUrl}/api/events`, {
    method: 'POST',
    headers: {
      Cookie: `${csrfCookieName}=${cookieToken}`,
      'X-CSRF-Token': cookieToken,
    },
  })
  assert.equal(validCsrfWithoutSession.status, 401)
})

test('CORS allows only configured local and production origins with credentialed preflight', async () => {
  const origins = [
    'http://localhost:5173',
    'https://event-management-platform.ayushmansahuayush9.workers.dev',
  ]
  for (const origin of origins) {
    const response = await fetch(`${baseUrl}/api/health`, { headers: { Origin: origin } })
    assert.equal(response.headers.get('access-control-allow-origin'), origin)
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true')
  }

  const preflight = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: origins[1],
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type,x-csrf-token',
    },
  })
  assert.equal(preflight.status, 204)
  assert.equal(preflight.headers.get('access-control-allow-origin'), origins[1])
  assert.equal(preflight.headers.get('access-control-allow-credentials'), 'true')
  assert.match(preflight.headers.get('access-control-allow-methods') || '', /POST/)
  assert.match(preflight.headers.get('access-control-allow-headers') || '', /X-CSRF-Token/i)

  const disallowed = await fetch(`${baseUrl}/api/health`, { headers: { Origin: 'https://untrusted.example' } })
  assert.equal(disallowed.headers.get('access-control-allow-origin'), null)
})

test('production auth and CSRF cookies support secure cross-origin browser requests', () => {
  const previousEnvironment = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    for (const options of [getAuthCookieOptions(), getCsrfCookieOptions()]) {
      assert.equal(options.secure, true)
      assert.equal(options.sameSite, 'none')
      assert.equal(options.httpOnly, true)
    }
  } finally {
    if (previousEnvironment === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previousEnvironment
  }
})

test('Organization A cannot list or read Organization B events', async () => {
  const listA = await getAs('/api/events?limit=100', organizationA)
  assert.equal(listA.status, 200)
  const listAData = await listA.json()
  assert.deepEqual(listAData.data.events.map((event) => event.name), ['Organization A Summit'])

  const crossTenantRead = await getAs(`/api/events/${fixtureEvents[1]._id}`, organizationA)
  assert.equal(crossTenantRead.status, 404)

  const ownTenantRead = await getAs(`/api/events/${fixtureEvents[1]._id}`, organizationB)
  assert.equal(ownTenantRead.status, 200)
  assert.equal((await ownTenantRead.json()).data.event.name, 'Organization B Workshop')

  const csrf = await getCsrfCredentials()
  const update = new FormData()
  update.set('name', 'Organization B Workshop')
  update.set('description', 'In-memory isolation fixture')
  update.set('category', 'Workshop')
  update.set('eventDate', '2030-07-01')
  update.set('startTime', '13:00')
  update.set('endTime', '14:00')
  update.set('eventMode', 'online')
  update.set('venue', '')
  update.set('organizerName', 'B Events')
  update.set('organizerEmail', 'b@example.test')
  update.set('organizerPhone', '+1 555 987 6543')
  update.set('status', 'published')

  const crossTenantUpdate = await fetch(`${baseUrl}/api/events/${fixtureEvents[1]._id}`, {
    method: 'PUT',
    headers: {
      Cookie: `event_management_token=${tokenFor(organizationA)}; ${csrf.cookie}`,
      'X-CSRF-Token': csrf.token,
    },
    body: update,
  })
  assert.equal(crossTenantUpdate.status, 404)

  const crossTenantDelete = await fetch(`${baseUrl}/api/events/${fixtureEvents[1]._id}`, {
    method: 'DELETE',
    headers: {
      Cookie: `event_management_token=${tokenFor(organizationA)}; ${csrf.cookie}`,
      'X-CSRF-Token': csrf.token,
    },
  })
  assert.equal(crossTenantDelete.status, 404)

  const filteredA = await getAs('/api/events?q=Summit&status=draft', organizationA)
  assert.equal(filteredA.status, 200)
  assert.deepEqual((await filteredA.json()).data.events.map((event) => event.name), ['Organization A Summit'])
})

test('Only the owning organization can publish events and published slugs are public', async () => {
  const event = fixtureEvents[1]
  const originalStatus = event.status
  const csrf = await getCsrfCredentials()
  const update = (organizationId, body) => fetch(`${baseUrl}/api/events/${event._id}/publication`, {
    method: 'PATCH',
    headers: { Cookie: `event_management_token=${tokenFor(organizationId)}; ${csrf.cookie}`, 'X-CSRF-Token': csrf.token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  assert.equal((await update(organizationA, { status: 'draft' })).status, 404)
  assert.equal((await update(organizationB, { status: 'draft' })).status, 200)
  assert.equal((await fetch(`${baseUrl}/api/public/events/${event.slug}`)).status, 404)
  assert.equal((await update(organizationB, { status: 'published', registrationOpen: false })).status, 200)
  const publicResponse = await fetch(`${baseUrl}/api/public/events/${event.slug}`)
  assert.equal(publicResponse.status, 200)
  const publicData = (await publicResponse.json()).data
  assert.equal(publicData.event.slug, event.slug)
  assert.equal(publicData.event.registrationOpen, false)
  event.status = originalStatus
  delete event.registrationOpen
})

test('Landing page configuration is owner-scoped, validated, saved, and reloadable', async () => {
  const path = `/api/events/${fixtureEvents[1]._id}/landing-page`
  const beforeSave = await getAs(path, organizationB)
  assert.equal(beforeSave.status, 200)
  assert.equal((await beforeSave.json()).data.landingPage, null)

  const config = {
    sections: [
      {
        id: 'about-section',
        type: 'about',
        heading: 'About this workshop',
        enabled: true,
        order: 0,
        content: { text: 'Workshop details', items: [] },
      },
      {
        id: 'schedule-section',
        type: 'schedule',
        heading: 'Schedule',
        enabled: false,
        order: 1,
        content: { text: '', items: [{ title: 'Opening', detail: '1:00 PM' }] },
      },
    ],
    theme: {
      primaryColor: '#3344aa',
      backgroundColor: '#ffffff',
      fontFamily: 'Georgia',
      bannerUrl: '',
    },
  }
  const csrf = await getCsrfCredentials()

  const crossTenantSave = await fetch(`${baseUrl}${path}`, {
    method: 'PUT',
    headers: {
      Cookie: `event_management_token=${tokenFor(organizationA)}; ${csrf.cookie}`,
      'X-CSRF-Token': csrf.token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(config),
  })
  assert.equal(crossTenantSave.status, 404)
  assert.equal(fixtureEvents[1].landingPage, undefined)

  const ownerSave = await fetch(`${baseUrl}${path}`, {
    method: 'PUT',
    headers: {
      Cookie: `event_management_token=${tokenFor(organizationB)}; ${csrf.cookie}`,
      'X-CSRF-Token': csrf.token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(config),
  })
  assert.equal(ownerSave.status, 200)
  assert.equal(fixtureEvents[1].name, 'Organization B Workshop')

  const reloaded = await getAs(path, organizationB)
  assert.equal(reloaded.status, 200)
  assert.deepEqual((await reloaded.json()).data.landingPage, config)

  const invalidConfig = await fetch(`${baseUrl}${path}`, {
    method: 'PUT',
    headers: {
      Cookie: `event_management_token=${tokenFor(organizationB)}; ${csrf.cookie}`,
      'X-CSRF-Token': csrf.token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ...config, organization: organizationB }),
  })
  assert.equal(invalidConfig.status, 400)

  const invalidOrder = await fetch(`${baseUrl}${path}`, {
    method: 'PUT',
    headers: {
      Cookie: `event_management_token=${tokenFor(organizationB)}; ${csrf.cookie}`,
      'X-CSRF-Token': csrf.token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...config,
      sections: config.sections.map((section) => ({ ...section, order: 0 })),
    }),
  })
  assert.equal(invalidOrder.status, 400)
})

test('Public registration serves published forms, validates submissions, and rejects closed events', async () => {
  const event = fixtureEvents[1]
  event.registrationForm = { fields: [
    { id: 'full-name', label: 'Full name', type: 'text', required: true, options: [], order: 0 },
    { id: 'email', label: 'Email', type: 'email', required: true, options: [], order: 1 },
    { id: 'meal', label: 'Meal', type: 'select', required: true, options: ['Vegan', 'Standard'], order: 2 },
  ] }
  assert.equal((await getAs(`/api/events/${event._id}/registrations`, organizationA)).status, 404)
  const formResponse = await fetch(`${baseUrl}/api/public/events/${event._id}`)
  assert.equal(formResponse.status, 200)
  assert.equal((await formResponse.json()).data.registrationForm.fields.length, 3)

  const csrf = await getCsrfCredentials()
  const submit = (responses, ticketCategoryId) => fetch(`${baseUrl}/api/public/events/${event._id}/registrations`, {
    method: 'POST',
    headers: { Cookie: csrf.cookie, 'X-CSRF-Token': csrf.token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ responses, ...(ticketCategoryId ? { ticketCategoryId } : {}) }),
  })
  assert.equal((await submit({ 'full-name': 'Sam', email: 'sam@example.test' })).status, 400)
  assert.equal((await submit({ 'full-name': 'Sam', email: 'not-an-email', meal: 'Standard' })).status, 400)
  const created = await submit({ 'full-name': 'Sam', email: 'sam@example.test', meal: 'Standard' })
  assert.equal(created.status, 201)
  assert.ok((await created.json()).data.registrationId)

  const ticketId = 'cccccccccccccccccccccccc'
  const today = new Date(); today.setUTCHours(0, 0, 0, 0)
  const tomorrow = new Date(today); tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const endDate = new Date(today); endDate.setUTCDate(endDate.getUTCDate() + 13)
  const ticket = { _id: ticketId, name: 'General Admission', price: 0, active: true, capacity: 1, allocatedQuantity: 0, availableQuantity: 1, salesStartDate: tomorrow, salesEndDate: endDate }
  event.tickets = [ticket]
  event.tickets.id = (id) => event.tickets.find((item) => item._id === id)
  const data = { 'full-name': 'Taylor', email: 'taylor@example.test', meal: 'Vegan' }
  const upcoming = await submit(data, ticketId)
  assert.equal(upcoming.status, 400)
  assert.match((await upcoming.json()).message, new RegExp(`Ticket sales start on ${tomorrow.toISOString().slice(0, 10)}`))
  ticket.salesStartDate = today
  const oldUpdateOne = Event.updateOne
  const oldCreate = Registration.create
  let savedRegistration
  Event.updateOne = async (filter) => {
    assert.equal(String(filter._id), event._id)
    assert.equal(String(filter.tickets.$elemMatch._id), ticketId)
    ticket.availableQuantity -= 1
    ticket.allocatedQuantity += 1
    return { modifiedCount: 1 }
  }
  Registration.create = async (value) => { savedRegistration = value; return { ...value, registeredAt: new Date() } }
  try {
    const freeRegistration = await submit(data, ticketId)
    assert.equal(freeRegistration.status, 201)
    assert.equal(savedRegistration.ticketCategory, ticketId)
    assert.equal(ticket.availableQuantity, 0)
    assert.equal(ticket.allocatedQuantity, 1)
  } finally {
    Event.updateOne = oldUpdateOne
    Registration.create = oldCreate
    delete event.tickets
  }

  event.status = 'closed'
  assert.equal((await fetch(`${baseUrl}/api/public/events/${event._id}`)).status, 404)
  event.status = 'published'
  delete event.registrationForm
})

test('Event participant dashboard returns event-scoped statistics and records', async () => {
  const event = fixtureEvents[1]
  const categoryId = 'dddddddddddddddddddddddd'
  event.tickets = [{ _id: categoryId, name: 'General', capacity: 10, availableQuantity: 8, allocatedQuantity: 2 }]
  event.tickets.id = (id) => event.tickets.find((ticket) => ticket._id === id)
  Registration.find = (filter) => ({ sort() { return this }, lean: async () => {
    assert.equal(String(filter.event), event._id)
    assert.equal(String(filter.organization), organizationB)
    return [{ registrationId: 'reg-1', event: event._id, organization: organizationB, ticketCategory: categoryId, registeredAt: new Date('2026-12-11T12:00:00Z'), responses: [
      { fieldId: 'full-name', label: 'Full Name', value: 'Jordan Lee' }, { fieldId: 'email', label: 'Email Address', value: 'jordan@example.test' }, { fieldId: 'mobile', label: 'Mobile Number', value: '+1 555 123 4567' },
    ] }]
  } })
  try {
    assert.equal((await getAs(`/api/events/${event._id}/registrations`, organizationA)).status, 404)
    const response = await getAs(`/api/events/${event._id}/registrations`, organizationB)
    assert.equal(response.status, 200)
    const { statistics, registrations } = (await response.json()).data
    assert.deepEqual(statistics, { totalRegistrations: 1, ticketsSold: 2, totalCapacity: 10, remainingTickets: 8, registrationPercentage: 10 })
    assert.equal(registrations[0].fullName, 'Jordan Lee')
    assert.equal(registrations[0].email, 'jordan@example.test')
    assert.equal(registrations[0].mobile, '+1 555 123 4567')
    assert.equal(registrations[0].ticketCategory, 'General')
  } finally { Registration.find = originalRegistrationFind; delete event.tickets }
})

test('Organization dashboard analytics use real scoped aggregates and reject unknown ranges', async () => {
  const oldEventAggregate = Event.aggregate
  const oldRegistrationAggregate = Registration.aggregate
  Event.aggregate = async ([match]) => {
    const ownEvents = filterEvents(match.$match)
    return ownEvents.length ? [{ totalEvents: ownEvents.length, activeEvents: ownEvents.filter((event) => event.status === 'published').length }] : []
  }
  Registration.aggregate = async ([match]) => {
    const ownsRegistration = String(match.$match.organization) === organizationB
    return [{
      totals: ownsRegistration ? [{ count: 1 }] : [],
      byEvent: ownsRegistration ? [{ _id: fixtureEvents[1]._id, count: 1 }] : [],
      byTicket: [],
      trends: ownsRegistration ? [{ _id: new Date().toISOString().slice(0, 10), count: 1 }] : [],
      recent: ownsRegistration ? [{ registrationId: 'org-b-reg', event: fixtureEvents[1]._id, attendeeEmail: 'attendee@example.test', ticketCategory: null, registeredAt: new Date(), responses: [{ label: 'Full Name', fieldId: 'name', value: 'Taylor Guest' }] }] : [],
    }]
  }
  try {
    const wrongRange = await getAs('/api/dashboard/overview?period=3d', organizationB)
    assert.equal(wrongRange.status, 400)
    const responseA = await getAs('/api/dashboard/overview?period=7d', organizationA)
    const responseB = await getAs('/api/dashboard/overview?period=7d', organizationB)
    assert.equal(responseA.status, 200)
    assert.equal(responseB.status, 200)
    const dataA = (await responseA.json()).data
    const dataB = (await responseB.json()).data
    assert.equal(dataA.stats.totalRegistrations, 0)
    assert.equal(dataA.events.some((event) => event.id === fixtureEvents[1]._id), false)
    assert.equal(dataB.stats.totalRegistrations, 1)
    assert.equal(dataB.stats.periodRegistrations, 1)
    assert.equal(dataB.eventPerformance[0].registrations, 1)
    assert.equal(dataB.recentRegistrations[0].participantName, 'Taylor Guest')
  } finally {
    Event.aggregate = oldEventAggregate
    Registration.aggregate = oldRegistrationAggregate
  }
})

test('Event model validates organizer email, phone, and offline venue independently of route validators', async () => {
  const eventFields = {
    organization: new mongoose.Types.ObjectId(),
    name: 'Model validation event',
    description: 'A valid event for model validation.',
    category: 'Conference',
    eventDate: new Date('2030-08-01T00:00:00.000Z'),
    startTime: '09:00',
    endTime: '10:00',
    venue: 'Main Hall',
    eventMode: 'offline',
    organizerName: 'Events Team',
    organizerEmail: 'events@example.test',
    organizerPhone: '+1 555 123 4567',
    slug: 'model-validation-event-abcdef',
  }

  async function validationErrors(fields) {
    try {
      await new Event(fields).validate()
      return null
    } catch (error) {
      return error.errors
    }
  }

  assert.equal(await validationErrors(eventFields), null)
  assert.ok((await validationErrors({ ...eventFields, organizerEmail: 'not-an-email' })).organizerEmail)
  assert.ok((await validationErrors({ ...eventFields, organizerPhone: '12' })).organizerPhone)
  assert.ok((await validationErrors({ ...eventFields, venue: '   ' })).venue)

  const ticketEvent = new Event(eventFields)
  ticketEvent.tickets.push({
    name: 'General Admission',
    description: 'Standard entry to Tech Innovate Summit 2027',
    price: 0,
    capacity: 100,
    availableQuantity: 100,
    allocatedQuantity: 0,
    salesStartDate: new Date('2026-12-12T00:00:00.000Z'),
    salesEndDate: new Date('2026-12-24T00:00:00.000Z'),
    active: true,
  })
  await ticketEvent.validate()
  ticketEvent.tickets[0].salesEndDate = new Date('2026-12-11T00:00:00.000Z')
  await assert.rejects(ticketEvent.validate(), (error) => Boolean(error.errors['tickets.0.salesEndDate']))
})

test('Production uploads fail safely when Cloudinary is not configured', async () => {
  const previousEnvironment = process.env.NODE_ENV
  const cloudinaryVariables = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']
  const previousCloudinaryValues = Object.fromEntries(cloudinaryVariables.map((key) => [key, process.env[key]]))
  process.env.NODE_ENV = 'production'
  for (const key of cloudinaryVariables) delete process.env[key]

  try {
    await assert.rejects(
      storeEventMedia({ banner: [{ mimetype: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) }] }, organizationA),
      (error) => error.statusCode === 503 && /Cloudinary image storage is not configured/.test(error.message),
    )
  } finally {
    if (previousEnvironment === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previousEnvironment
    for (const key of cloudinaryVariables) {
      if (previousCloudinaryValues[key] === undefined) delete process.env[key]
      else process.env[key] = previousCloudinaryValues[key]
    }
  }
})

test('Production image storage signs Cloudinary uploads and deletes without local files', async () => {
  const previousEnvironment = process.env.NODE_ENV
  const cloudinaryVariables = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']
  const previousCloudinaryValues = Object.fromEntries(cloudinaryVariables.map((key) => [key, process.env[key]]))
  const originalFetch = globalThis.fetch
  const requests = []
  process.env.NODE_ENV = 'production'
  process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud'
  process.env.CLOUDINARY_API_KEY = 'test-api-key'
  process.env.CLOUDINARY_API_SECRET = 'test-api-secret'
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), formData: options.body })
    if (String(url).endsWith('/image/upload')) {
      return new Response(JSON.stringify({
        secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/event-management/aaaaaaaaaaaaaaaaaaaaaaaa/example.png',
        public_id: options.body.get('public_id'),
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    return new Response(JSON.stringify({ result: 'ok' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }

  try {
    const media = await storeEventMedia({
      banner: [{ mimetype: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) }],
    }, organizationA)
    assert.match(media.urls.banner, /^https:\/\/res\.cloudinary\.com\//)
    assert.match(media.publicIds.banner, /^event-management\/[a-f0-9]{24}\/[a-f0-9-]{36}$/)
    assert.deepEqual(media.filePaths, [])

    const uploadRequest = requests[0]
    assert.match(uploadRequest.url, /\/image\/upload$/)
    assert.equal(uploadRequest.formData.get('api_key'), 'test-api-key')
    assert.match(uploadRequest.formData.get('signature'), /^[a-f0-9]{40}$/)
    assert.equal(uploadRequest.formData.get('file').type, 'image/png')

    await (await import('../utils/eventMediaStorage.js')).removeCloudinaryMedia([media.publicIds.banner])
    assert.match(requests[1].url, /\/image\/destroy$/)
    assert.equal(requests[1].formData.get('public_id'), media.publicIds.banner)
    assert.equal(requests[1].formData.get('invalidate'), 'true')
  } finally {
    globalThis.fetch = originalFetch
    if (previousEnvironment === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previousEnvironment
    for (const key of cloudinaryVariables) {
      if (previousCloudinaryValues[key] === undefined) delete process.env[key]
      else process.env[key] = previousCloudinaryValues[key]
    }
  }
})
