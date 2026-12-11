import mongoose from 'mongoose'
import { z } from 'zod'
import Event from '../models/Event.js'

const publicationSchema = z.object({
  status: z.enum(['draft', 'published']).optional(),
  registrationOpen: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0)

export async function updatePublication(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found' })
  const parsed = publicationSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid publishing settings' })
  try {
    const event = await Event.findOne({ _id: req.params.id, organization: req.organization._id })
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' })
    if (parsed.data.status) event.status = parsed.data.status
    if (parsed.data.registrationOpen !== undefined) event.registrationOpen = parsed.data.registrationOpen
    await event.save()
    return res.json({ success: true, data: { status: event.status, registrationOpen: event.registrationOpen, slug: event.slug } })
  } catch (error) { if (error?.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Publishing settings are invalid' }); return next(error) }
}
