import api from './api'

export async function getRegistrationForm(id) {
  const { data } = await api.get(`/events/${encodeURIComponent(id)}/registration-form`)
  return data.data.registrationForm
}

export async function saveRegistrationForm(id, form) {
  const { data } = await api.put(`/events/${encodeURIComponent(id)}/registration-form`, form)
  return data.data.registrationForm
}
