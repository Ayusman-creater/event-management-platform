import 'dotenv/config'
import mongoose from 'mongoose'
import Event from '../models/Event.js'
import '../models/Organization.js'
import { landingPageConfigSchema } from '../validators/landingPageValidators.js'

const eventName = 'Tech Innovate Summit 2027'
const requestedOrganizationId = process.env.SEED_ORGANIZATION_ID
const dryRun = process.argv.includes('--dry-run')

function scheduleItems(event) {
  const [startHour, startMinute] = event.startTime.split(':').map(Number)
  const [endHour, endMinute] = event.endTime.split(':').map(Number)
  const start = startHour * 60 + startMinute
  const end = endHour * 60 + endMinute
  const duration = Math.max(0, end - start)
  const at = (fraction) => {
    const value = Math.round((start + duration * fraction) / 5) * 5
    const hour = Math.floor(value / 60) % 24
    const minute = value % 60
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  }

  return [
    { title: `${at(0)} · Welcome & networking`, detail: 'Check in, meet fellow builders, and explore the demo area.' },
    { title: `${at(0.18)} · Opening keynote`, detail: 'A practical look at the ideas and technologies shaping the next wave of products.' },
    { title: `${at(0.38)} · Building with AI`, detail: 'Product and engineering talks on taking applied AI from prototype to production.' },
    { title: `${at(0.60)} · Lunch & innovation showcase`, detail: 'Meet the teams presenting new tools, prototypes, and customer stories.' },
    { title: `${at(0.80)} · Founder and builder panel`, detail: 'A candid conversation about lessons learned while shipping ambitious technology.' },
    { title: `${event.endTime} · Closing & connections`, detail: 'Wrap up the summit and continue conversations with speakers and attendees.' },
  ]
}

function createLandingPage(event) {
  const venueText = event.eventMode === 'offline'
    ? `The summit will be held at ${event.venue}. Please arrive a little before ${event.startTime} for check-in. The event team will share any arrival updates with registered guests.`
    : `The summit is online. Joining information will be shared with registered guests before the event begins.`
  const contactItems = [
    { title: 'Organizer', detail: event.organizerName },
    { title: 'Email', detail: event.organizerEmail },
    { title: 'Phone', detail: event.organizerPhone },
  ]

  return landingPageConfigSchema.parse({
    sections: [
      {
        id: 'module4-about',
        type: 'about',
        heading: 'About the Event',
        enabled: true,
        order: 0,
        content: {
          text: 'Tech Innovate Summit 2027 brings product builders, engineers, designers, founders, and technology leaders together for a focused day of ideas and practical insight. Explore how emerging technology becomes useful products, exchange lessons with people doing the work, and leave with new perspectives to take back to your team.',
          items: [],
        },
      },
      {
        id: 'module4-highlights',
        type: 'highlights',
        heading: 'Event Highlights',
        enabled: true,
        order: 1,
        content: {
          text: 'A practical program for people shaping what comes next.',
          items: [
            { title: 'Applied AI', detail: 'See how teams evaluate, prototype, and ship AI features responsibly.' },
            { title: 'Product craft', detail: 'Learn ways to turn customer problems into clear, useful product experiences.' },
            { title: 'Live innovation showcase', detail: 'Explore early-stage tools and demonstrations from the builder community.' },
            { title: 'Meaningful connections', detail: 'Meet peers across engineering, design, product, and entrepreneurship.' },
          ],
        },
      },
      {
        id: 'module4-schedule',
        type: 'schedule',
        heading: 'Event Schedule',
        enabled: true,
        order: 2,
        content: {
          text: 'Times follow the event start and end time already saved on this event.',
          items: scheduleItems(event),
        },
      },
      {
        id: 'module4-speakers',
        type: 'speakers',
        heading: 'Speakers / Guests',
        enabled: true,
        order: 3,
        content: {
          text: 'Demo speaker profiles for layout review. Replace these fictional profiles with confirmed guests before publishing.',
          items: [
            { title: 'Maya Rao · Product leadership (demo profile)', detail: 'A fictional product leader profile sharing a case study on building products around real customer needs.' },
            { title: 'Arjun Mehta · Applied AI (demo profile)', detail: 'A fictional engineering leader profile discussing evaluation, reliability, and practical AI delivery.' },
            { title: 'Leena Kapoor · Startup founder (demo profile)', detail: 'A fictional founder profile on moving from an early prototype to a product people return to.' },
          ],
        },
      },
      {
        id: 'module4-sponsors',
        type: 'sponsors',
        heading: 'Sponsors',
        enabled: true,
        order: 4,
        content: {
          text: 'Sample sponsor placements for development preview only. Confirm partner names and approvals before publishing.',
          items: [
            { title: 'Northstar Cloud · demo partner', detail: 'Cloud infrastructure and developer tools.' },
            { title: 'Brightloop Labs · demo partner', detail: 'Product experimentation and analytics.' },
            { title: 'Foundry Works · demo partner', detail: 'Community programs for early-stage technology teams.' },
          ],
        },
      },
      {
        id: 'module4-venue',
        type: 'venue',
        heading: 'Venue Details',
        enabled: true,
        order: 5,
        content: { text: venueText, items: [] },
      },
      {
        id: 'module4-faqs',
        type: 'faqs',
        heading: 'Frequently Asked Questions',
        enabled: true,
        order: 6,
        content: {
          text: '',
          items: [
            { title: 'Who should attend?', detail: 'The summit is designed for people working in technology, product, design, startups, and innovation.' },
            { title: 'What should I bring?', detail: 'Bring your registration confirmation and a device for taking notes. For online attendance, use a stable internet connection.' },
            { title: 'Will sessions be recorded?', detail: 'Recording availability has not been confirmed. Contact the organizer for the latest information.' },
            { title: 'How can I ask an accessibility question?', detail: 'Contact the event organizer before the event so the team can discuss available arrangements.' },
          ],
        },
      },
      {
        id: 'module4-contact',
        type: 'contact',
        heading: 'Contact Information',
        enabled: true,
        order: 7,
        content: {
          text: 'For event questions, reach out to the organizer using the contact details below.',
          items: contactItems,
        },
      },
    ],
    theme: {
      primaryColor: '#5428D9',
      backgroundColor: '#F8F7FF',
      fontFamily: 'Inter',
      bannerUrl: '',
    },
  })
}

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)).map(([key, entry]) => [key, sortKeys(entry)]))
  }
  return value
}

function sameConfig(left, right) {
  return JSON.stringify(sortKeys(left)) === JSON.stringify(sortKeys(right))
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('This development seed cannot run in production')
  }
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Set NODE_ENV=development before running this seed')
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing')
  if (requestedOrganizationId && !mongoose.isValidObjectId(requestedOrganizationId)) {
    throw new Error('SEED_ORGANIZATION_ID must be a valid organization ID')
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: 'event_management_db',
    serverSelectionTimeoutMS: 8000,
  })

  const candidates = await Event.find({ name: eventName })
    .select('name organization eventDate startTime endTime eventMode venue organizerName organizerEmail organizerPhone landingPage')
    .populate({ path: 'organization', select: 'organizationName status' })
    .lean()

  const targets = requestedOrganizationId
    ? candidates.filter((event) => String(event.organization?._id) === requestedOrganizationId)
    : candidates

  if (targets.length === 0) {
    throw new Error(`No existing “${eventName}” event was found for the selected organization; no records were created`)
  }
  if (targets.length > 1) {
    throw new Error('Multiple matching events exist. Set SEED_ORGANIZATION_ID to the organization that owns your event.')
  }

  const event = targets[0]
  if (!event.organization || event.organization.status !== 'active') {
    throw new Error('The matching event does not belong to an active registered organization')
  }
  const landingPage = createLandingPage(event)

  if (dryRun) {
    console.log(JSON.stringify({
      mode: 'dry-run',
      eventName: event.name,
      eventId: String(event._id),
      organizationName: event.organization.organizationName,
      organizationId: String(event.organization._id),
      existingLandingPage: Boolean(event.landingPage),
      wouldUpdate: !sameConfig(event.landingPage, landingPage),
      sectionCount: landingPage.sections.length,
      sectionOrder: landingPage.sections.map((section) => section.type),
      theme: landingPage.theme,
      databaseUpdated: false,
    }, null, 2))
    return
  }

  const result = sameConfig(event.landingPage, landingPage)
    ? { matchedCount: 1, modifiedCount: 0 }
    : await Event.updateOne(
      { _id: event._id, organization: event.organization._id },
      { $set: { landingPage } },
      { runValidators: true },
    )
  if (result.matchedCount !== 1) throw new Error('The event changed before seeding; no update was applied')

  const savedEvent = await Event.findOne({ _id: event._id, organization: event.organization._id })
    .select('landingPage')
    .lean()
  if (!savedEvent || !sameConfig(savedEvent.landingPage, landingPage)) {
    throw new Error('MongoDB did not return the seeded landing page configuration after the update')
  }

  console.log(JSON.stringify({
    seeded: true,
    eventName: event.name,
    eventId: String(event._id),
    organizationName: event.organization.organizationName,
    sectionCount: landingPage.sections.length,
    modified: result.modifiedCount === 1,
    persistedConfigVerified: true,
  }, null, 2))
}

try {
  await main()
} catch (error) {
  console.error(`Module 4 seed stopped: ${error.message}`)
  process.exitCode = 1
} finally {

  
  await mongoose.disconnect()
}
