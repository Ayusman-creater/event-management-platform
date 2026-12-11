import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import Event from '../models/Event.js'
import { EventMediaError, removeCloudinaryMedia, removeEventMediaUrls, removeStoredEventMedia, storeEventMedia } from '../utils/eventMediaStorage.js'
import { createEventSchema, listEventsQuerySchema, updateEventSchema } from '../validators/eventValidators.js'

function sendValidationError(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Please correct the event details',
    errors: error.issues.map((issue) => ({ field: issue.path[0], message: issue.message })),
  })
}

function publicEvent(event) {
  return {
    id: event._id.toString(),
    name: event.name,
    description: event.description,
    category: event.category,
    eventDate: event.eventDate.toISOString(),
    startTime: event.startTime,
    endTime: event.endTime,
    venue: event.venue,
    eventMode: event.eventMode,
    organizerName: event.organizerName,
    organizerEmail: event.organizerEmail,
    organizerPhone: event.organizerPhone,
    banner: event.banner,
    logo: event.logo,
    status: event.status,
    registrationOpen: event.registrationOpen !== false,
    slug: event.slug,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  }
}

function eventPayload(values) {
  return {
    ...values,
    eventDate: new Date(`${values.eventDate}T00:00:00.000Z`),
  }
}

function createSlug(name) {
  const readableName = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 130)
    .replace(/-$/g, '') || 'event'

  return `${readableName}-${randomBytes(3).toString('hex')}`
}

function isDuplicateKey(error) {
  return error?.code === 11000
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function cleanupStoredMedia(media) {
  try {
    await removeStoredEventMedia(media.filePaths)
    await removeCloudinaryMedia(Object.values(media.publicIds || {}))
  } catch {
    console.error('Uncommitted event media cleanup failed')
  }
}

export async function createEvent(req, res, next) {
  const parsed = createEventSchema.safeParse(req.body)
  if (!parsed.success) return sendValidationError(res, parsed.error)

  let storedMedia = { urls: {}, publicIds: {}, filePaths: [] }

  try {
    storedMedia = await storeEventMedia(req.files, req.organization._id)
    let event
    let slugConflict = false

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        event = await Event.create({
          ...eventPayload(parsed.data),
          organization: req.organization._id,
          banner: storedMedia.urls.banner || '',
          logo: storedMedia.urls.logo || '',
          bannerPublicId: storedMedia.publicIds.banner || '',
          logoPublicId: storedMedia.publicIds.logo || '',
          slug: createSlug(parsed.data.name),
        })
        break
      } catch (error) {
        if (!isDuplicateKey(error)) throw error
        if (attempt === 4) slugConflict = true
      }
    }

    if (slugConflict) {
      await cleanupStoredMedia(storedMedia)
      return res.status(409).json({ success: false, message: 'Could not reserve a unique event URL. Please try again.' })
    }

    return res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: { event: publicEvent(event) },
    })
  } catch (error) {
    await cleanupStoredMedia(storedMedia)
    if (error instanceof EventMediaError) {
      return res.status(error.statusCode).json({ success: false, message: error.message })
    }
    if (error?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: 'Event details are invalid' })
    }
    return next(error)
  }
}

export async function listEvents(req, res, next) {
  const parsedQuery = listEventsQuerySchema.safeParse(req.query)
  if (!parsedQuery.success) return sendValidationError(res, parsedQuery.error)

  const { page, limit, q, status } = parsedQuery.data
  const organizationId = req.organization._id
  const filter = { organization: organizationId }
  if (status) filter.status = status
  if (q) filter.name = { $regex: escapeRegExp(q), $options: 'i' }

  try {
    const [events, total] = await Promise.all([
      Event.find(filter)
        .sort({ eventDate: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Event.countDocuments(filter),
    ])

    return res.status(200).json({
      success: true,
      message: 'Events loaded successfully',
      data: {
        events: events.map(publicEvent),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    })
  } catch (error) {
    return next(error)
  }
}

export async function getEvent(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Event not found' })
  }

  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.organization._id,
    }).lean()

    if (!event) return res.status(404).json({ success: false, message: 'Event not found' })
    return res.status(200).json({ success: true, data: { event: publicEvent(event) } })
  } catch (error) {
    return next(error)
  }
}

export async function updateEvent(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Event not found' })
  }

  const parsed = updateEventSchema.safeParse(req.body)
  if (!parsed.success) return sendValidationError(res, parsed.error)

  let storedMedia = { urls: {}, publicIds: {}, filePaths: [] }
  let oldMedia = { urls: [], publicIds: [] }

  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.organization._id,
    })
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' })

    oldMedia = {
      urls: [event.banner, event.logo],
      publicIds: [event.bannerPublicId, event.logoPublicId],
    }
    storedMedia = await storeEventMedia(req.files, req.organization._id)

    event.set(eventPayload(parsed.data))
    if (parsed.data.status) event.status = parsed.data.status
    if (storedMedia.urls.banner) {
      event.banner = storedMedia.urls.banner
      event.bannerPublicId = storedMedia.publicIds.banner
    }
    if (storedMedia.urls.logo) {
      event.logo = storedMedia.urls.logo
      event.logoPublicId = storedMedia.publicIds.logo
    }

    await event.save()

    const replacedUrls = [storedMedia.urls.banner ? oldMedia.urls[0] : '', storedMedia.urls.logo ? oldMedia.urls[1] : '']
    const replacedPublicIds = [storedMedia.urls.banner ? oldMedia.publicIds[0] : '', storedMedia.urls.logo ? oldMedia.publicIds[1] : '']
    try {
      await Promise.all([
        removeEventMediaUrls(replacedUrls),
        removeCloudinaryMedia(replacedPublicIds),
      ])
    } catch {
      console.error('Replaced event media cleanup failed')
    }

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: { event: publicEvent(event) },
    })
  } catch (error) {
    await cleanupStoredMedia(storedMedia)
    if (error instanceof EventMediaError) {
      return res.status(error.statusCode).json({ success: false, message: error.message })
    }
    if (isDuplicateKey(error)) {
      return res.status(409).json({ success: false, message: 'Event URL conflict. Please retry the update.' })
    }
    if (error?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: 'Event details are invalid' })
    }
    return next(error)
  }
}

export async function deleteEvent(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ success: false, message: 'Event not found' })
  }

  try {
    const event = await Event.findOneAndDelete({
      _id: req.params.id,
      organization: req.organization._id,
    })

    if (!event) return res.status(404).json({ success: false, message: 'Event not found' })
    try {
      await Promise.all([
        removeEventMediaUrls([event.banner, event.logo]),
        removeCloudinaryMedia([event.bannerPublicId, event.logoPublicId]),
      ])
    } catch {
      console.error('Deleted event media cleanup failed')
    }

    return res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
      data: { eventId: event.id },
    })
  } catch (error) {
    return next(error)
  }
}
