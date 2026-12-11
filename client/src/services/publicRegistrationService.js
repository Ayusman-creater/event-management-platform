import api from './api'

export async function getPublicRegistrationEvent(slug) {
  const { data } = await api.get(`/public/events/${encodeURIComponent(slug)}`)
  return data.data
}

export async function submitRegistration(eventId, payload) {
  const { data } = await api.post(`/public/events/${encodeURIComponent(eventId)}/registrations`, payload)
  return data.data
}
