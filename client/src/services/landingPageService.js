import api from './api'

export async function getEventLandingPage(eventId) {
  const { data } = await api.get(`/events/${encodeURIComponent(eventId)}/landing-page`)
  return data.data.landingPage
}

export async function saveEventLandingPage(eventId, landingPage) {
  const { data } = await api.put(`/events/${encodeURIComponent(eventId)}/landing-page`, landingPage)
  return data.data.landingPage
}
