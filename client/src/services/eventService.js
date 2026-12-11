import api from './api'

export async function createEvent(formData, onUploadProgress) {
  const { data } = await api.post('/events', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  })
  return data.data.event
}

export async function getEvents(params) {
  const { data } = await api.get('/events', { params })
  return data.data
}

export async function getEvent(id) {
  const { data } = await api.get(`/events/${encodeURIComponent(id)}`)
  return data.data.event
}

export async function updateEvent(id, formData, onUploadProgress) {
  const { data } = await api.put(`/events/${encodeURIComponent(id)}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  })
  return data.data.event
}

export async function deleteEvent(id) {
  const { data } = await api.delete(`/events/${encodeURIComponent(id)}`)
  return data.data
}

export async function updateEventPublication(id, values) {
  const { data } = await api.patch(`/events/${encodeURIComponent(id)}/publication`, values)
  return data.data
}

export async function getEventRegistrations(id) {
  const { data } = await api.get(`/events/${encodeURIComponent(id)}/registrations`)
  return data.data
}
