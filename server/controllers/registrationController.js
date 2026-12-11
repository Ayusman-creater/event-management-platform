import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import Event from '../models/Event.js'
import Registration from '../models/Registration.js'

function isValidValue(field, value) {
  if (field.required && (value === undefined || value === null || (typeof value === 'string' && value.trim() === ''))) return false
  if (value === undefined || value === null || value === '') return true
  if (field.type === 'checkbox') return typeof value === 'boolean'
  if (typeof value !== 'string' || value.length > 5000) return false
  if (field.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  if (field.type === 'phone') return /^\+?[0-9().\s-]{7,30}$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15
  if (field.type === 'select') return field.options.includes(value)
  return true
}

export async function getPublicRegistrationEvent(req, res, next) {
  try {
    const query = mongoose.isValidObjectId(req.params.slug) ? { _id: req.params.slug } : { slug: req.params.slug }
    const event = await Event.findOne({ ...query, status: 'published' }).select('name description category eventDate startTime endTime venue eventMode organizerName organizerEmail organizerPhone banner logo slug registrationOpen registrationForm landingPage tickets').lean()
    if (!event) return res.status(404).json({ success: false, message: 'Published event not found' })
    const now = new Date()
    const tickets = (event.tickets || []).filter((ticket) => ticket.active).map((ticket) => {
      const salesEnd = new Date(ticket.salesEndDate)
      salesEnd.setUTCHours(23, 59, 59, 999)
      return { id: ticket._id, name: ticket.name, description: ticket.description, price: ticket.price, capacity: ticket.capacity, allocatedQuantity: ticket.allocatedQuantity, availableQuantity: ticket.availableQuantity, salesStartDate: ticket.salesStartDate, salesEndDate: ticket.salesEndDate, salesOpen: ticket.salesStartDate <= now && salesEnd >= now && ticket.availableQuantity > 0 }
    })
    return res.json({ success: true, data: { event, registrationForm: event.registrationForm || { fields: [] }, tickets } })
  } catch (error) { return next(error) }
}

export async function submitRegistration(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found' })
  let reservedTicketId = null
  let reservedEventId = null
  try {
    const event = await Event.findOne({ _id: req.params.id, status: 'published' }).select('organization registrationOpen registrationForm tickets')
    if (!event || event.registrationOpen === false) return res.status(404).json({ success: false, message: 'Event not found or registration is closed' })
    const fields = event.registrationForm?.fields || []
    const saleEnd = (ticket) => {
      const end = new Date(ticket.salesEndDate)
      end.setUTCHours(23, 59, 59, 999)
      return end
    }
    const submitted = req.body?.responses
    if (!submitted || typeof submitted !== 'object' || Array.isArray(submitted) || Object.keys(submitted).some((key) => !fields.some((field) => field.id === key))) {
      return res.status(400).json({ success: false, message: 'Invalid registration responses' })
    }
    const invalid = fields.find((field) => !isValidValue(field, submitted[field.id]))
    if (invalid) return res.status(400).json({ success: false, message: invalid.required && (submitted[invalid.id] === undefined || submitted[invalid.id] === '' || submitted[invalid.id] === null) ? `${invalid.label} is required` : `Invalid value for ${invalid.label}` })
    let ticketCategory = null
    if ((event.tickets || []).length && !req.body.ticketCategoryId) return res.status(400).json({ success: false, message: 'Select a ticket category to register' })
    if (req.body.ticketCategoryId) {
      ticketCategory = event.tickets.id(req.body.ticketCategoryId)
      const now = new Date()
      if (!ticketCategory) return res.status(400).json({ success: false, message: 'Ticket category not found for this event' })
      if (!ticketCategory.active) return res.status(400).json({ success: false, message: 'Ticket category is inactive' })
      if (ticketCategory.availableQuantity < 1) return res.status(400).json({ success: false, message: 'Ticket category is sold out' })
      if (ticketCategory.salesStartDate > now) return res.status(400).json({ success: false, message: `Ticket sales start on ${ticketCategory.salesStartDate.toISOString().slice(0, 10)}` })
      if (saleEnd(ticketCategory) < now) return res.status(400).json({ success: false, message: 'Ticket sales have ended' })
      const lastSaleDate = new Date(ticketCategory.salesEndDate)
      lastSaleDate.setUTCHours(0, 0, 0, 0)
      const reservation = await Event.updateOne({
        _id: event._id,
        status: 'published',
        registrationOpen: { $ne: false },
        tickets: { $elemMatch: { _id: ticketCategory._id, active: true, availableQuantity: { $gt: 0 }, salesStartDate: { $lte: now }, salesEndDate: { $gte: lastSaleDate } } },
      }, { $inc: { 'tickets.$.availableQuantity': -1, 'tickets.$.allocatedQuantity': 1 } })
      if (!reservation.modifiedCount) return res.status(400).json({ success: false, message: 'Ticket category is unavailable' })
      reservedTicketId = ticketCategory._id
      reservedEventId = event._id
    }
    const registrationResponses = fields.map((field) => ({ fieldId: field.id, label: field.label, value: submitted[field.id] ?? (field.type === 'checkbox' ? false : '') }))
    const emailField = fields.find((field) => field.type === 'email')
    const attendeeEmail = emailField && submitted[emailField.id] ? submitted[emailField.id].trim().toLowerCase() : undefined
    const registration = await Registration.create({ registrationId: randomUUID(), event: event._id, organization: event.organization, attendeeEmail, responses: registrationResponses, ticketCategory: ticketCategory?._id || null })
    return res.status(201).json({ success: true, data: { registrationId: registration.registrationId, registeredAt: registration.registeredAt } })
  } catch (error) {
    if (reservedTicketId) {
      await Event.updateOne({ _id: reservedEventId, 'tickets._id': reservedTicketId }, { $inc: { 'tickets.$.availableQuantity': 1, 'tickets.$.allocatedQuantity': -1 } }).catch(() => {})
    }
    if (error?.code === 11000 && error?.keyPattern?.attendeeEmail) return res.status(409).json({ success: false, message: 'This email is already registered for the event' })
    return next(error)
  }
}

export async function listEventRegistrations(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found' })
  try {
    const event = await Event.findOne({ _id: req.params.id, organization: req.organization._id }).select('tickets')
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' })
    const registrations = await Registration.find({ event: event._id, organization: req.organization._id }).sort({ registeredAt: -1 }).lean()
    const capacity = (event.tickets || []).reduce((sum, ticket) => sum + ticket.capacity, 0)
    const sold = (event.tickets || []).reduce((sum, ticket) => sum + ticket.allocatedQuantity, 0)
    const registrationsOut = registrations.map((item) => {
      const get = (pattern) => item.responses.find((response) => pattern.test(`${response.label} ${response.fieldId}`))?.value || ''
      const ticket = event.tickets.id(item.ticketCategory?.toString())
      return { id: item.registrationId, registrationId: item.registrationId, fullName: get(/name/i), email: get(/email/i) || item.attendeeEmail || '', mobile: get(/phone|mobile|tel/i), responses: item.responses, ticketCategory: ticket?.name || 'No ticket', registeredAt: item.registeredAt }
    })
    return res.json({ success: true, data: {
      statistics: { totalRegistrations: registrations.length, ticketsSold: sold, totalCapacity: capacity, remainingTickets: Math.max(0, capacity - sold), registrationPercentage: capacity ? Math.round((registrations.length / capacity) * 100) : 0 },
      ticketCategories: (event.tickets || []).map((ticket) => ({ id: ticket._id, name: ticket.name })),
      registrations: registrationsOut,
    } })
  } catch (error) { return next(error) }
}
