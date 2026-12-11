import Event from '../models/Event.js'
import Registration from '../models/Registration.js'

function periodWindow(period, now) {
  if (period === 'all') return { start: null, bucket: 'month' }
  const start = new Date(now)
  if (period === 'ytd') {
    start.setUTCMonth(0, 1)
  } else if (period === '1y') {
    start.setUTCFullYear(start.getUTCFullYear() - 1)
  } else {
    const days = period === '7d' ? 7 : period === '90d' ? 90 : 30
    start.setUTCDate(start.getUTCDate() - (days - 1))
  }
  start.setUTCHours(0, 0, 0, 0)
  return { start, bucket: period === '1y' || period === 'ytd' ? 'month' : 'day' }
}

function trendSeries(rows, start, now, bucket) {
  const counts = new Map(rows.map((row) => [row._id, row.count]))
  if (!start) return rows.map((row) => ({ date: row._id, registrations: row.count }))
  const output = []
  const cursor = new Date(start)
  if (bucket === 'month') cursor.setUTCDate(1)
  const end = new Date(now)
  if (bucket === 'month') end.setUTCDate(1)
  while (cursor <= end) {
    const key = bucket === 'month' ? cursor.toISOString().slice(0, 7) : cursor.toISOString().slice(0, 10)
    output.push({ date: key, registrations: counts.get(key) || 0 })
    if (bucket === 'month') cursor.setUTCMonth(cursor.getUTCMonth() + 1)
    else cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return output
}

export async function getDashboardOverview(req, res, next) {
  const requestedPeriod = req.query.period || '30d'
  const validPeriods = ['7d', '30d', '90d', '1y', 'ytd', 'all']
  if (!validPeriods.includes(requestedPeriod)) return res.status(400).json({ success: false, message: 'Invalid dashboard period' })

  const organizationId = req.organization._id
  const now = new Date()
  const today = new Date(now)
  today.setUTCHours(0, 0, 0, 0)
  const { start, bucket } = periodWindow(requestedPeriod, now)

  try {
    const [aggregate, events, records] = await Promise.all([
      Event.aggregate([
        { $match: { organization: organizationId } },
        { $group: { _id: null, totalEvents: { $sum: 1 }, activeEvents: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } } } },
      ]),
      Event.find({ organization: organizationId })
        .select('name category eventDate status registrationOpen tickets')
        .sort({ eventDate: 1 })
        .lean(),
      Registration.aggregate([
        { $match: { organization: organizationId } },
        { $facet: {
          totals: [{ $count: 'count' }],
          byEvent: [{ $group: { _id: '$event', count: { $sum: 1 } } }],
          byTicket: [{ $match: { ticketCategory: { $ne: null } } }, { $group: { _id: '$ticketCategory', count: { $sum: 1 } } }],
          trends: [
            ...(start ? [{ $match: { registeredAt: { $gte: start, $lte: now } } }] : []),
            { $group: { _id: { $dateToString: { format: bucket === 'month' ? '%Y-%m' : '%Y-%m-%d', date: '$registeredAt', timezone: 'UTC' } }, count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ],
          recent: [{ $sort: { registeredAt: -1 } }, { $limit: 8 }, { $project: { registrationId: 1, event: 1, attendeeEmail: 1, responses: 1, ticketCategory: 1, registeredAt: 1 } }],
        } },
      ]),
    ])

    const eventCounts = new Map((records[0]?.byEvent || []).map((row) => [String(row._id), row.count]))
    const ticketCounts = new Map((records[0]?.byTicket || []).map((row) => [String(row._id), row.count]))
    const eventById = new Map(events.map((event) => [String(event._id), event]))
    const normalizedEvents = events.map((event) => {
      const tickets = event.tickets || []
      const capacity = tickets.reduce((total, ticket) => total + ticket.capacity, 0)
      const ticketsSold = tickets.reduce((total, ticket) => total + ticket.allocatedQuantity, 0)
      return {
        id: String(event._id), name: event.name, category: event.category,
        eventDate: event.eventDate.toISOString(), status: event.status,
        registrationOpen: event.registrationOpen !== false,
        registrations: eventCounts.get(String(event._id)) || 0,
        ticketCapacity: capacity, ticketsSold, ticketsRemaining: Math.max(0, capacity - ticketsSold),
      }
    })
    const totalEvents = aggregate[0]?.totalEvents || 0
    const totalRegistrations = records[0]?.totals?.[0]?.count || 0
    const periodRegistrations = (records[0]?.trends || []).reduce((sum, row) => sum + row.count, 0)
    const ticketInsights = events.flatMap((event) => (event.tickets || []).map((ticket) => ({
      name: ticket.name,
      eventName: event.name,
      sold: ticketCounts.get(String(ticket._id)) ?? ticket.allocatedQuantity,
      remaining: ticket.availableQuantity,
      capacity: ticket.capacity,
    }))).sort((a, b) => b.sold - a.sold).slice(0, 8)
    const recentRegistrations = (records[0]?.recent || []).map((registration) => {
      const event = eventById.get(String(registration.event))
      const participantName = registration.responses?.find((item) => /name/i.test(item.label))?.value || 'Attendee'
      const email = registration.responses?.find((item) => /email/i.test(`${item.label} ${item.fieldId}`))?.value || registration.attendeeEmail || ''
      const ticket = event?.tickets?.find((item) => String(item._id) === String(registration.ticketCategory))
      return {
        id: registration.registrationId,
        participantName,
        email,
        eventName: event?.name || 'Event unavailable',
        ticketCategory: ticket?.name || 'No ticket',
        registeredAt: registration.registeredAt,
      }
    })
    const upcomingEvents = normalizedEvents.filter((event) => new Date(event.eventDate) >= today).sort((a, b) => a.eventDate.localeCompare(b.eventDate)).slice(0, 5)
    const pastEvents = normalizedEvents.filter((event) => new Date(event.eventDate) < today).sort((a, b) => b.eventDate.localeCompare(a.eventDate)).slice(0, 5)
    const ticketsSold = events.reduce((sum, event) => sum + (event.tickets || []).reduce((sub, ticket) => sub + ticket.allocatedQuantity, 0), 0)
    const ticketCapacity = events.reduce((sum, event) => sum + (event.tickets || []).reduce((sub, ticket) => sub + ticket.capacity, 0), 0)

    return res.status(200).json({
      success: true,
      message: 'Dashboard overview loaded',
      data: {
        stats: { totalEvents, activeEvents: aggregate[0]?.activeEvents || 0, upcomingEvents: normalizedEvents.filter((event) => new Date(event.eventDate) >= today).length, totalRegistrations, periodRegistrations, ticketsSold, ticketCapacity, remainingTickets: Math.max(0, ticketCapacity - ticketsSold) },
        availability: { events: true, registrations: true, registrationStatuses: false, revenue: false },
        period: requestedPeriod,
        registrationTrends: trendSeries(records[0]?.trends || [], start, now, bucket),
        eventPerformance: normalizedEvents.map(({ id, name, registrations }) => ({ id, name, registrations })).sort((a, b) => b.registrations - a.registrations).slice(0, 8),
        ticketInsights,
        events: normalizedEvents,
        upcomingEvents,
        pastEvents,
        recentRegistrations,
      },
    })
  } catch (error) {
    return next(error)
  }
}
