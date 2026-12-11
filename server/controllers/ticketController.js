import mongoose from 'mongoose'
import Event from '../models/Event.js'
import { ticketInputSchema } from '../validators/ticketValidators.js'

function notFound(res) { return res.status(404).json({ success: false, message: 'Event or ticket not found' }) }
function badInput(res, error) { return res.status(400).json({ success: false, message: 'Invalid ticket category', errors: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) }) }
async function ownedEvent(req) {
  if (!mongoose.isValidObjectId(req.params.id)) return null
  return Event.findOne({ _id: req.params.id, organization: req.organization._id })
}

export async function listTickets(req, res, next) {
  try { const event = await ownedEvent(req); if (!event) return notFound(res); return res.json({ success: true, data: { tickets: event.tickets || [] } }) } catch (error) { return next(error) }
}

export async function createTicket(req, res, next) {
  const parsed = ticketInputSchema.safeParse(req.body)
  if (!parsed.success) return badInput(res, parsed.error)
  try {
    const event = await ownedEvent(req); if (!event) return notFound(res)
    if (event.tickets.some((ticket) => ticket.name.toLowerCase() === parsed.data.name.toLowerCase())) return res.status(409).json({ success: false, message: 'A ticket category with this name already exists' })
    event.tickets.push({ ...parsed.data, availableQuantity: parsed.data.capacity, allocatedQuantity: 0 })
    await event.save()
    return res.status(201).json({ success: true, data: { ticket: event.tickets[event.tickets.length - 1] } })
  } catch (error) { if (error?.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Invalid ticket category' }); return next(error) }
}

export async function updateTicket(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.ticketId)) return notFound(res)
  const parsed = ticketInputSchema.safeParse(req.body)
  if (!parsed.success) return badInput(res, parsed.error)
  try {
    const event = await ownedEvent(req); if (!event) return notFound(res)
    const ticket = event.tickets.id(req.params.ticketId); if (!ticket) return notFound(res)
    if (event.tickets.some((item) => item.id !== ticket.id && item.name.toLowerCase() === parsed.data.name.toLowerCase())) return res.status(409).json({ success: false, message: 'A ticket category with this name already exists' })
    if (parsed.data.capacity < ticket.allocatedQuantity) return res.status(400).json({ success: false, message: 'Capacity cannot be lower than allocated tickets' })
    Object.assign(ticket, parsed.data, { availableQuantity: parsed.data.capacity - ticket.allocatedQuantity })
    await event.save()
    return res.json({ success: true, data: { ticket } })
  } catch (error) { if (error?.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Invalid ticket category' }); return next(error) }
}

export async function deleteTicket(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.ticketId)) return notFound(res)
  try {
    const event = await ownedEvent(req); if (!event) return notFound(res)
    const ticket = event.tickets.id(req.params.ticketId); if (!ticket) return notFound(res)
    if (ticket.allocatedQuantity > 0) return res.status(409).json({ success: false, message: 'Tickets with allocations cannot be deleted' })
    ticket.deleteOne(); await event.save()
    return res.json({ success: true, message: 'Ticket category deleted' })
  } catch (error) { return next(error) }
}
