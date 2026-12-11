import Event from '../models/Event.js'
import Registration from '../models/Registration.js'

function eventSummary(event) {
  return {
    id: event._id.toString(),
    name: event.name,
    eventDate: event.eventDate.toISOString(),
    category: event.category,
    status: event.status,
  }
}

export async function getDashboardOverview(req, res, next) {
  const organizationId = req.organization._id
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const organizationFilter = { organization: organizationId }

  try {
    const [aggregate, upcoming, past, registrationCount, recent] = await Promise.all([
      Event.aggregate([
        { $match: organizationFilter },
        {
          $group: {
            _id: null,
            totalEvents: { $sum: 1 },
            activeEvents: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
          },
        },
      ]),
      Event.find({ ...organizationFilter, eventDate: { $gte: today } })
        .select('name eventDate category status')
        .sort({ eventDate: 1, startTime: 1 })
        .limit(5)
        .lean(),
      Event.find({ ...organizationFilter, eventDate: { $lt: today } })
        .select('name eventDate category status')
        .sort({ eventDate: -1, startTime: -1 })
        .limit(5)
        .lean(),
      Registration.countDocuments({ organization: organizationId }),
      Registration.find({ organization: organizationId }).sort({ registeredAt: -1 }).limit(10).populate('event', 'name').lean(),
    ])

    const counts = aggregate[0] || { totalEvents: 0, activeEvents: 0 }

    return res.status(200).json({
      success: true,
      message: 'Dashboard overview loaded',
      data: {
        stats: {
          totalEvents: counts.totalEvents,
          activeEvents: counts.activeEvents,
          totalRegistrations: registrationCount,
        },
        availability: {
          events: true,
          registrations: true,
        },
        upcomingEvents: upcoming.map(eventSummary),
        pastEvents: past.map(eventSummary),
        recentRegistrations: recent.map((registration) => {
          const nameValue = registration.responses.find((item) => /name/i.test(item.label))?.value
          const emailValue = registration.responses.find((item) => /email/i.test(item.label) || /email/i.test(item.fieldId))?.value
          return {
            id: registration.registrationId,
            participantName: nameValue || 'Attendee',
            email: emailValue || '—',
            eventName: registration.event?.name || 'Event unavailable',
            registeredAt: registration.registeredAt,
          }
        }),
      },
    })
  } catch (error) {
    return next(error)
  }
}
