import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPublicRegistrationEvent } from '@/services/publicRegistrationService'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' })

export default function PublicEventPage() {
  const { slug } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    getPublicRegistrationEvent(slug).then((result) => { if (active) setData(result) }).catch((e) => { if (active) setError(e.response?.data?.message || 'Event not found.') })
    return () => { active = false }
  }, [slug])
  if (error) return <main className="p-10 text-center text-rose-700">{error}</main>
  if (!data) return <main className="p-10 text-center">Loading event…</main>
  const { event, tickets } = data
  const page = event.landingPage
  const banner = page?.theme?.bannerUrl || event.banner
  const date = dateFormat.format(new Date(event.eventDate))
  return <main className="min-h-screen bg-slate-50" style={{ fontFamily: page?.theme?.fontFamily || 'Inter' }}>
    {banner && <img src={banner} alt="" className="h-56 w-full object-cover sm:h-80" />}
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
        <p className="font-medium text-indigo-700">{event.category}</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">{event.name}</h1>
        <p className="mt-4 max-w-3xl leading-7 text-slate-600">{event.description}</p>
        <div className="mt-6 grid gap-3 text-sm text-slate-700 sm:grid-cols-2"><p><strong>Date:</strong> {date}</p><p><strong>Time:</strong> {event.startTime}–{event.endTime}</p><p><strong>Venue:</strong> {event.eventMode === 'online' ? 'Online' : event.venue}</p><p><strong>Organizer:</strong> {event.organizerName} · <a className="text-indigo-700 underline" href={`mailto:${event.organizerEmail}`}>{event.organizerEmail}</a></p></div>
        {event.registrationOpen !== false ? <Link to={`/events/${encodeURIComponent(event.slug)}/register`} className="mt-7 inline-flex rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">Register Now</Link> : <p className="mt-7 inline-block rounded-lg bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-600">Registrations are closed</p>}
      </header>
      {page?.sections?.filter((section) => section.enabled).sort((a, b) => a.order - b.order).map((section) => <section key={section.id} className="mt-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8"><h2 className="text-xl font-semibold text-slate-900">{section.heading}</h2>{section.content?.text && <p className="mt-3 whitespace-pre-line leading-7 text-slate-600">{section.content.text}</p>}{section.content?.items?.length > 0 && <ul className="mt-4 space-y-3">{section.content.items.map((item, i) => <li key={`${item.title}-${i}`}><strong>{item.title}</strong>{item.detail && <span className="text-slate-600"> · {item.detail}</span>}</li>)}</ul>}</section>)}
      <section className="mt-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8"><h2 className="text-xl font-semibold">Ticket categories</h2>{tickets.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2">{tickets.map((ticket) => <article key={ticket.id} className="rounded-xl border p-4"><h3 className="font-semibold">{ticket.name}</h3>{ticket.description && <p className="mt-1 text-sm text-slate-600">{ticket.description}</p>}<p className="mt-3 font-medium">{ticket.price === 0 ? 'Free' : `$${Number(ticket.price).toFixed(2)}`} · {ticket.availableQuantity} remaining</p>{!ticket.salesOpen && <p className="mt-1 text-xs text-amber-700">{new Date(ticket.salesStartDate) > new Date() ? `Sales start ${String(ticket.salesStartDate).slice(0, 10)}` : 'Sales closed or sold out'}</p>}</article>)}</div> : <p className="mt-3 text-sm text-slate-600">No tickets are currently available.</p>}
        {event.registrationOpen !== false && <Link to={`/events/${encodeURIComponent(event.slug)}/register`} className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white">Register Now</Link>}
      </section>
    </div>
  </main>
}
