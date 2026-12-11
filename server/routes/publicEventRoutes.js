import { Router } from 'express'
import { getPublicRegistrationEvent, submitRegistration } from '../controllers/registrationController.js'

const router = Router()
router.get('/:slug', getPublicRegistrationEvent)
router.post('/:id/registrations', submitRegistration)

export default router
