import { z } from 'zod'

function isCalendarDate(value) {
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

const eventFields = z.object({
  name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(160),
  description: z.string().trim().min(1, 'Description is required').max(5000),
  category: z.string().trim().min(2, 'Category is required').max(80),
  eventDate: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid event date')
    .refine(isCalendarDate, 'Enter a valid calendar date'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid start time'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Enter a valid end time'),
  venue: z.string().trim().max(250).optional().default(''),
  eventMode: z.enum(['online', 'offline']),
  organizerName: z.string().trim().min(2, 'Organizer name must be at least 2 characters').max(120),
  organizerEmail: z.string().trim().email('Enter a valid organizer email').max(254).transform((value) => value.toLowerCase()),
  organizerPhone: z.string()
    .trim()
    .min(7, 'Enter a valid organizer phone number')
    .max(30)
    .regex(/^\+?[0-9().\s-]+$/, 'Enter a valid organizer phone number')
    .refine((value) => {
      const digitCount = value.replace(/\D/g, '').length
      return digitCount >= 7 && digitCount <= 15
    }, 'Phone number must contain 7 to 15 digits'),
})
  .strict()
  .superRefine((event, context) => {
    if (event.endTime <= event.startTime) {
      context.addIssue({
        code: 'custom',
        path: ['endTime'],
        message: 'End time must be later than start time',
      })
    }
    if (event.eventMode === 'offline' && !event.venue) {
      context.addIssue({
        code: 'custom',
        path: ['venue'],
        message: 'Venue is required for offline events',
      })
    }
  })

export const createEventSchema = eventFields

export const updateEventSchema = eventFields.extend({
  status: z.enum(['draft', 'published', 'closed', 'cancelled']).optional(),
}).strict().superRefine((event, context) => {
  if (event.endTime <= event.startTime) {
    context.addIssue({
      code: 'custom',
      path: ['endTime'],
      message: 'End time must be later than start time',
    })
  }
  if (event.eventMode === 'offline' && !event.venue) {
    context.addIssue({
      code: 'custom',
      path: ['venue'],
      message: 'Venue is required for offline events',
    })
  }
})

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(160).optional().default(''),
  status: z.enum(['draft', 'published', 'closed', 'cancelled']).optional(),
}).strict()
