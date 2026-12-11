import api from './api'

export async function getTickets(eventId) { const { data } = await api.get(`/events/${encodeURIComponent(eventId)}/tickets`); return data.data.tickets }
export async function createTicket(eventId, ticket) { const { data } = await api.post(`/events/${encodeURIComponent(eventId)}/tickets`, ticket); return data.data.ticket }
export async function updateTicket(eventId, ticketId, ticket) { const { data } = await api.put(`/events/${encodeURIComponent(eventId)}/tickets/${encodeURIComponent(ticketId)}`, ticket); return data.data.ticket }
export async function deleteTicket(eventId, ticketId) { const { data } = await api.delete(`/events/${encodeURIComponent(eventId)}/tickets/${encodeURIComponent(ticketId)}`); return data }
