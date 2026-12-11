import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPublicRegistrationEvent, submitRegistration } from '@/services/publicRegistrationService'

const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm'

export default function PublicRegistrationPage() {
  const { slug } = useParams()
  const [data, setData] = useState(null)
  const [values, setValues] = useState({})
  const [ticketCategoryId, setTicketCategoryId] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [complete, setComplete] = useState('')

  useEffect(() => {
    let active = true
    getPublicRegistrationEvent(slug).then((result) => { if (active) setData(result) }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Could not load this event.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [slug])

  async function submit(event) {
    event.preventDefault(); setError(''); setSubmitting(true)
    try {
      const result = await submitRegistration(data.event._id, { responses: values, ...(ticketCategoryId ? { ticketCategoryId } : {}) })
      setComplete(result.registrationId)
    } catch (requestError) { setError(requestError.response?.data?.message || 'Registration could not be completed.') }
    finally { setSubmitting(false) }
  }

  if (loading) return <main className="p-10 text-center">Loading event…</main>
  if (!data) return <main className="mx-auto max-w-xl p-10 text-center"><p role="alert" className="text-rose-700">{error}</p><Link to="/events" className="text-indigo-700 underline">Browse events</Link></main>
  const { event, registrationForm, tickets } = data
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 sm:py-12">
    <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border bg-white shadow-sm">
      {event.banner && <img src={event.banner} alt="" className="h-48 w-full object-cover sm:h-64" />}
      <div className="p-5 sm:p-8"><p className="text-sm font-medium text-indigo-700">{event.category}</p><h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">{event.name}</h1><p className="mt-3 text-sm leading-6 text-slate-600">{event.description}</p>
        {complete ? <section className="mt-8 rounded-xl bg-emerald-50 p-5" role="status"><h2 className="font-semibold text-emerald-900">Registration complete</h2><p className="mt-1 text-sm text-emerald-800">Your registration ID is <strong>{complete}</strong>.</p></section> : event.registrationOpen === false ? <p className="mt-7 rounded-xl bg-slate-100 p-4 text-sm text-slate-700">Registrations for this event are closed.</p> : <form onSubmit={submit} className="mt-7 space-y-5">
          {tickets.length > 0 && <label className="block text-sm font-medium">Ticket category<select required className={inputClass} value={ticketCategoryId} onChange={(e) => setTicketCategoryId(e.target.value)}><option value="">Select a ticket</option>{tickets.map((ticket) => <option key={ticket.id} value={ticket.id} disabled={!ticket.salesOpen}>{ticket.name} · {ticket.price === 0 ? 'Free' : ticket.price} ({ticket.availableQuantity} left){!ticket.salesOpen ? ` — Sales ${new Date(ticket.salesStartDate) > new Date() ? `start ${String(ticket.salesStartDate).slice(0, 10)}` : 'closed'}` : ''}</option>)}</select>{tickets.every((ticket) => !ticket.salesOpen) && <span className="mt-1 block text-xs text-amber-700">Ticket sales have not opened yet, have ended, or are sold out.</span>}</label>}
          {(registrationForm.fields || []).map((field) => <label key={field.id} className="block text-sm font-medium text-slate-700">{field.label}{field.required && <span className="text-rose-600"> *</span>}{field.type === 'textarea' ? <textarea required={field.required} maxLength={5000} className={inputClass} value={values[field.id] || ''} onChange={(e) => setValues({ ...values, [field.id]: e.target.value })} /> : field.type === 'select' ? <select required={field.required} className={inputClass} value={values[field.id] || ''} onChange={(e) => setValues({ ...values, [field.id]: e.target.value })}><option value="">Select…</option>{field.options.map((option, i) => <option key={`${option}-${i}`} value={option}>{option}</option>)}</select> : field.type === 'checkbox' ? <span className="mt-2 block"><input required={field.required} type="checkbox" checked={Boolean(values[field.id])} onChange={(e) => setValues({ ...values, [field.id]: e.target.checked })} /></span> : <input required={field.required} type={field.type === 'phone' ? 'tel' : field.type} maxLength={5000} className={inputClass} value={values[field.id] || ''} onChange={(e) => setValues({ ...values, [field.id]: e.target.value })} />}</label>)}
          {(registrationForm.fields || []).length === 0 && <p className="text-sm text-slate-600">This event has no registration fields configured.</p>}
          {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          <button disabled={submitting || (registrationForm.fields || []).length === 0} className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto">{submitting ? 'Submitting…' : 'Register'}</button>
        </form>}
      </div>
    </div>
  </main>
}
