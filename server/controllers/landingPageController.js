import mongoose from 'mongoose'
import Event from '../models/Event.js'
import { landingPageConfigSchema } from '../validators/landingPageValidators.js'

function invalidEventId(res) {
  return res.status(404).json({ success: false, message: 'Event not found' })
}

function validationError(res, error) {
  return res.status(400).json({
    success: false,
    message: 'Please correct the landing page configuration',
    errors: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
  })
}

export async function getEventLandingPage(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return invalidEventId(res)

  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.organization._id,
    }).select('landingPage')

    if (!event) return invalidEventId(res)
    return res.status(200).json({
      success: true,
      data: { landingPage: event.landingPage || null },
    })
  } catch (error) {
    return next(error)
  }
}

export async function updateEventLandingPage(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return invalidEventId(res)

  const parsed = landingPageConfigSchema.safeParse(req.body)
  if (!parsed.success) return validationError(res, parsed.error)

  try {
    const event = await Event.findOne({
      _id: req.params.id,
      organization: req.organization._id,
    })
    if (!event) return invalidEventId(res)

    event.landingPage = parsed.data
    await event.save()
    return res.status(200).json({
      success: true,
      message: 'Landing page saved successfully',
      data: { landingPage: event.landingPage },
    })
  } catch (error) {
    if (error?.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: 'Landing page configuration is invalid' })
    }
    return next(error)
  }
}
