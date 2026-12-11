import { Router } from 'express'
import { createEvent, deleteEvent, getEvent, listEvents, updateEvent } from '../controllers/eventController.js'
import { getEventLandingPage, updateEventLandingPage } from '../controllers/landingPageController.js'
import { getRegistrationForm, updateRegistrationForm } from '../controllers/registrationFormController.js'
import { listEventRegistrations } from '../controllers/registrationController.js'
import { updatePublication } from '../controllers/publicationController.js'
import { createTicket, deleteTicket, listTickets, updateTicket } from '../controllers/ticketController.js'
import { authenticate } from '../middleware/authenticate.js'
import { uploadEventMedia } from '../middleware/uploadEventMedia.js'

const router = Router()

router.use(authenticate)
router.route('/')
  .get(listEvents)
  .post(uploadEventMedia, createEvent)
router.route('/:id/landing-page')
  .get(getEventLandingPage)
  .put(updateEventLandingPage)
router.route('/:id/registration-form')
  .get(getRegistrationForm)
  .put(updateRegistrationForm)
router.get('/:id/registrations', listEventRegistrations)
router.patch('/:id/publication', updatePublication)
router.route('/:id/tickets')
  .get(listTickets)
  .post(createTicket)
router.route('/:id/tickets/:ticketId')
  .put(updateTicket)
  .delete(deleteTicket)
router.route('/:id')
  .get(getEvent)
  .put(uploadEventMedia, updateEvent)
  .delete(deleteEvent)

export default router
