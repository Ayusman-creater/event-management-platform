import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Check, Clock3, MapPin, Ticket, Users, LoaderCircle } from 'lucide-react'
import { getPublicRegistrationEvent, submitRegistration } from '@/services/publicRegistrationService'

const inputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' })
const currency = (price) => Number(price) === 0 ? 'Free' : new Intl.NumberFormat(undefined, { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(price))

function availability(ticket) {
  if (Number(ticket.availableQuantity) < 1) return { label: 'Sold out', detail: 'This ticket category has reached capacity.' }
  const now = new Date()
  const start = new Date(ticket.salesStartDate)
  const end = new Date(ticket.salesEndDate)
  end.setUTCHours(23, 59, 59, 999)
  if (start > now) return { label: 'Sales have not opened', detail: `Sales open ${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(start)} (your local time).` }
  if (end < now) return { label: 'Sales ended', detail: `Sales ended ${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(end)}.` }
  if (!ticket.salesOpen) return { label: 'Unavailable', detail: 'This ticket is temporarily unavailable.' }
  return { label: 'Available', detail: `${ticket.availableQuantity} remaining` }
}

function fieldIsValid(field, value) {
  if (field.required && (value === undefined || value === null || value === '' || value === false)) return false
  if (value === undefined || value === null || value === '' || field.type === 'checkbox') return true
  if (field.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  if (field.type === 'phone') return /^\+?[0-9().\s-]{7,30}$/.test(value) && value.replace(/\D/g, '').length >= 7 && value.replace(/\D/g, '').length <= 15
  if (field.type === 'select') return field.options?.includes(value)
  return value.length <= 5000
}

export default function PublicRegistrationPage() {
  const { slug } = useParams()
  const [data, setData] = useState(null)
  const [values, setValues] = useState({})
  const [ticketCategoryId, setTicketCategoryId] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [attempted, setAttempted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [complete, setComplete] = useState(null)
  const submittingRef = useRef(false)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    getPublicRegistrationEvent(slug)
      .then((result) => { if (mounted) setData(result) })
      .catch((e) => { if (mounted) setError(e.response?.data?.message || 'This event could not be found.') })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [slug])

  const fields = useMemo(() => [...(data?.registrationForm?.fields || [])].sort((a, b) => a.order - b.order), [data])
  const tickets = data?.tickets || []
  const event = data?.event
  const requiresTicket = Boolean(event?.tickets?.length)
  const selectedTicket = tickets.find((ticket) => String(ticket.id) === String(ticketCategoryId))
  const canRegister = Boolean(event && event.registrationOpen !== false && (!requiresTicket || selectedTicket?.salesOpen))
  const requiredMissing = fields.some((field) => field.required && !fieldIsValid(field, values[field.id]))
  const selectedStatus = selectedTicket ? availability(selectedTicket) : null

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field.id]: value }))
    setTouched((current) => ({ ...current, [field.id]: true }))
    setFieldErrors((current) => ({ ...current, [field.id]: fieldIsValid(field, value) ? '' : (field.required && !value ? `${field.label} is required` : `Check ${field.label.toLowerCase()}`) }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submittingRef.current || !data || !canRegister) return
    setAttempted(true)
    const errors = {}
    fields.forEach((field) => {
      if (!fieldIsValid(field, values[field.id])) errors[field.id] = field.required && !values[field.id] ? `${field.label} is required` : `Enter a valid ${field.label.toLowerCase()}`
    })
    setFieldErrors(errors)
    if (Object.keys(errors).length || (requiresTicket && !selectedTicket)) return
    submittingRef.current = true
    setSubmitting(true)
    setError('')
    try {
      const result = await submitRegistration(event._id, { responses: values, ...(ticketCategoryId ? { ticketCategoryId } : {}) })
      setComplete(result)
      if (ticketCategoryId) {
        const refreshed = await getPublicRegistrationEvent(slug).catch(() => null)
        if (refreshed) setData(refreshed)
      }
    } catch (e2) {
      setError(e2.response?.data?.message || 'We could not complete your registration. Please try again.')
      if (ticketCategoryId) getPublicRegistrationEvent(slug).then(setData).catch(() => {})
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  if (loading) return <main className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Loading registration…</main>
  if (error && !data) return <main className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center text-rose-700">{error}</main>
  if (!event) return null
  const eventUrl = `/events/${encodeURIComponent(event.slug || slug)}`
  const eventDate = event.eventDate ? dateFormat.format(new Date(event.eventDate)) : ''
  const location = event.eventMode === 'online' ? 'Online event' : event.venue

  if (complete) return <main className="min-h-screen bg-slate-50 px-4 py-12"><section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600"><Check size={28} /></span><p className="mt-6 text-sm font-semibold uppercase tracking-[.16em] text-indigo-600">Registration confirmed</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">You’re on the list.</h1><p className="mt-3 text-slate-600">Your registration for {event.name} is complete.</p>{complete.registrationId && <p className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Registration ID <span className="font-mono font-semibold text-slate-900">{complete.registrationId}</span></p>}<Link className="mt-7 inline-flex items-center gap-2 font-semibold text-indigo-700 hover:text-indigo-900" to={eventUrl}><ArrowLeft size={16} /> Back to event</Link></section></main>

  return <main className="min-h-screen bg-[#f7f8fc] text-slate-900">
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <Link to={eventUrl} className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-700"><ArrowLeft size={16} /> Back to event</Link>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)] lg:gap-8">
        <div className="min-w-0 space-y-6">
          <header className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
            {event.category && <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{event.category}</span>}
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{event.name}</h1>
            {event.description && <p className="mt-3 max-w-3xl leading-7 text-slate-600">{event.description}</p>}
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 border-t border-slate-100 pt-5 text-sm text-slate-600">
              {eventDate && <span className="inline-flex items-center gap-2"><CalendarDays size={17} className="text-indigo-600" />{eventDate}</span>}
              {(event.startTime || event.endTime) && <span className="inline-flex items-center gap-2"><Clock3 size={17} className="text-indigo-600" />{event.startTime}{event.endTime ? ` – ${event.endTime}` : ''}</span>}
              {location && <span className="inline-flex items-center gap-2"><MapPin size={17} className="text-indigo-600" />{location}</span>}
            </div>
          </header>

          {complete ? null : <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {requiresTicket && <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-indigo-600">Step 1</p><h2 className="mt-1 text-xl font-bold tracking-tight">Choose your ticket</h2><p className="mt-1 text-sm text-slate-500">Select one category to continue.</p></div><Ticket className="mt-1 text-indigo-600" size={21} /></div>
              {tickets.length ? <div className="mt-5 grid gap-3">{tickets.map((ticket) => { const status = availability(ticket); const disabled = !ticket.salesOpen; const selected = String(ticketCategoryId) === String(ticket.id); return <button key={ticket.id} type="button" disabled={disabled} onClick={() => { setTicketCategoryId(ticket.id); setError('') }} aria-pressed={selected} className={`w-full rounded-xl border p-4 text-left transition sm:p-5 ${selected ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/15' : 'border-slate-200 bg-white hover:border-indigo-300'} ${disabled ? 'cursor-not-allowed opacity-65' : ''}`}><span className="flex items-start justify-between gap-4"><span className="min-w-0"><span className="block font-semibold text-slate-900">{ticket.name}</span>{ticket.description && <span className="mt-1 block text-sm leading-5 text-slate-500">{ticket.description}</span>}<span className={`mt-2 block text-xs ${disabled ? 'text-amber-700' : 'text-emerald-700'}`}>{status.label}{!disabled ? ` · ${status.detail}` : ` · ${status.detail}`}</span></span><span className="shrink-0 text-right"><span className="block font-bold text-slate-950">{currency(ticket.price)}</span><span className={`mt-2 inline-grid h-5 w-5 place-items-center rounded-full border ${selected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 text-transparent'}`}><Check size={13} /></span></span></span></button> })}</div> : <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">No ticket categories are currently available for registration.</p>}
              {!ticketCategoryId && <p className="mt-3 text-xs text-slate-500">{tickets.length ? 'Choose an available ticket to continue.' : 'Registration requires a ticket category, but none are available right now.'}</p>}
            </section>}

            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-indigo-600">{requiresTicket ? 'Step 2' : 'Registration'}</p><h2 className="mt-1 text-xl font-bold tracking-tight">Attendee information</h2><p className="mt-1 text-sm text-slate-500">Enter your details to reserve your place.</p></div>
              {fields.length ? <div className="mt-6 grid gap-x-4 gap-y-5 sm:grid-cols-2">{fields.map((field) => { const value = values[field.id] ?? (field.type === 'checkbox' ? false : ''); const invalid = (attempted || touched[field.id]) && fieldErrors[field.id]; const full = ['textarea', 'checkbox'].includes(field.type); return <label key={field.id} className={`block text-sm font-medium text-slate-700 ${full ? 'sm:col-span-2' : ''}`}>{field.label}{field.required && <span className="ml-1 text-rose-600" aria-label="required">*</span>}{field.type === 'checkbox' ? <span className={`mt-3 flex min-h-12 items-center gap-3 rounded-xl border px-4 ${invalid ? 'border-rose-400 bg-rose-50' : 'border-slate-200 bg-slate-50'}`}><input type="checkbox" checked={Boolean(value)} onChange={(e) => updateField(field, e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" /><span className="font-normal text-slate-700">{field.label}</span></span> : field.type === 'textarea' ? <textarea rows={4} value={value} onBlur={() => setTouched((current) => ({ ...current, [field.id]: true }))} onChange={(e) => updateField(field, e.target.value)} placeholder={`Enter ${field.label.toLowerCase()}`} className={`${inputClass} resize-y ${invalid ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10' : ''}`} aria-invalid={Boolean(invalid)} /> : field.type === 'select' ? <select value={value} onBlur={() => setTouched((current) => ({ ...current, [field.id]: true }))} onChange={(e) => updateField(field, e.target.value)} className={`${inputClass} ${invalid ? 'border-rose-400' : ''}`} aria-invalid={Boolean(invalid)}><option value="">Choose an option</option>{(field.options || []).map((option, index) => <option key={`${option}-${index}`} value={option}>{option}</option>)}</select> : <input type={field.type === 'phone' ? 'tel' : field.type} value={value} maxLength={5000} onBlur={() => setTouched((current) => ({ ...current, [field.id]: true }))} onChange={(e) => updateField(field, e.target.value)} placeholder={field.type === 'email' ? 'you@example.com' : field.type === 'phone' ? 'Your phone number' : `Enter ${field.label.toLowerCase()}`} className={`${inputClass} ${invalid ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/10' : ''}`} aria-invalid={Boolean(invalid)} />}{invalid && <span className="mt-1.5 block text-xs font-normal text-rose-600">{fieldErrors[field.id]}</span>}</label> })}</div> : <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600"><Users size={17} className="mr-2 inline text-indigo-600" />No additional attendee details are required.</div>}
              {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
              {event.registrationOpen === false && <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Registrations for this event are closed.</p>}
              {requiresTicket && !selectedTicket && event.registrationOpen !== false && <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{tickets.length ? 'Choose an available ticket category to register.' : 'Ticket sales have not opened, have ended, or all ticket categories are unavailable.'}</p>}
              {selectedTicket && !selectedTicket.salesOpen && selectedStatus && <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{selectedStatus.detail}</p>}
              <button type="submit" disabled={submitting || !canRegister || requiredMissing} className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none">{submitting && <LoaderCircle size={17} className="animate-spin" />}{submitting ? 'Completing registration…' : 'Complete Registration'}</button>
              {requiredMissing && <p className="mt-2 text-center text-xs text-slate-500">Complete all required fields to continue.</p>}
              <p className="mt-3 text-center text-xs text-slate-400">Your registration details are handled by the event organizer.</p>
            </section>
          </form>}
        </div>

        <aside className="lg:sticky lg:top-6"><section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="border-b border-slate-100 px-6 py-5"><p className="text-xs font-semibold uppercase tracking-[.14em] text-slate-500">Registration summary</p><h2 className="mt-2 text-lg font-bold leading-snug text-slate-950">{event.name}</h2>{eventDate && <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><CalendarDays size={16} className="shrink-0 text-indigo-600" />{eventDate}</p>}{(event.startTime || event.endTime) && <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><Clock3 size={16} className="shrink-0 text-indigo-600" />{event.startTime}{event.endTime ? ` – ${event.endTime}` : ''}</p>}{location && <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><MapPin size={16} className="shrink-0 text-indigo-600" />{location}</p>}</div><div className="px-6 py-5"><p className="text-xs font-semibold uppercase tracking-[.14em] text-slate-500">Selected ticket</p>{selectedTicket ? <div className="mt-3 flex items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{selectedTicket.name}</p><p className="mt-1 text-xs text-slate-500">{selectedStatus?.label}{selectedTicket.salesOpen ? ` · ${selectedTicket.availableQuantity} remaining` : ''}</p></div><p className="font-bold text-slate-950">{currency(selectedTicket.price)}</p></div> : <p className="mt-2 text-sm text-slate-500">{requiresTicket ? 'Choose a ticket category' : 'No ticket required'}</p>}{selectedTicket?.salesOpen && <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.max(4, Math.min(100, selectedTicket.availableQuantity / Math.max(selectedTicket.capacity, 1) * 100))}%` }} /></div>}<div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm"><span className="text-slate-600">Total</span><span className="text-lg font-bold text-slate-950">{selectedTicket ? currency(selectedTicket.price) : '—'}</span></div></div></section><p className="mt-4 px-1 text-xs leading-5 text-slate-500">Ticket availability is checked again when you submit, so remaining quantities may change.</p></aside>
      </div>
    </div>
  </main>
}
