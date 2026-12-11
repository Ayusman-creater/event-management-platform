import mongoose from 'mongoose'
import Event from '../models/Event.js'
import { registrationFormSchema } from '../validators/registrationFormValidators.js'

export async function getRegistrationForm(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found' })
  try {
    const event = await Event.findOne({ _id: req.params.id, organization: req.organization._id }).select('registrationForm')
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' })
    return res.json({ success: true, data: { registrationForm: event.registrationForm || { fields: [] } } })
  } catch (error) { return next(error) }
}

export async function updateRegistrationForm(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found' })
  const parsed = registrationFormSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ success: false, message: 'Invalid registration form', errors: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })) })
  try {
    const event = await Event.findOne({ _id: req.params.id, organization: req.organization._id })
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' })
    event.registrationForm = parsed.data
    await event.save()
    return res.json({ success: true, data: { registrationForm: event.registrationForm } })
  } catch (error) {
    if (error?.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Invalid registration form' })
    return next(error)
  }
}
