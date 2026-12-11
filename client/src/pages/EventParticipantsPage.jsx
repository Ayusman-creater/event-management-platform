import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getEvent, getEventRegistrations } from '@/services/eventService'

function csv(value) { return `"${String(value ?? '').replaceAll('"', '""')}"` }

export default function EventParticipantsPage() {
  const { id } = useParams()
  const [event, setEvent] = useState(null)
  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    Promise.all([getEvent(id), getEventRegistrations(id)]).then(([loadedEvent, loadedData]) => { if (active) { setEvent(loadedEvent); setData(loadedData) } }).catch((e) => { if (active) setError(e.response?.data?.message || 'Could not load participants.') })
    return () => { active = false }
  }, [id])
  const rows = useMemo(() => (data?.registrations || []).filter((row) => `${row.fullName} ${row.email}`.toLowerCase().includes(search.toLowerCase()) && (!category || row.ticketCategory === category)), [data, search, category])
  function exportCsv() {
    const header = ['Registration ID', 'Full Name', 'Email Address', 'Mobile Number', 'Ticket Category', 'Registration Date']
    const body = rows.map((row) => [row.registrationId, row.fullName, row.email, row.mobile, row.ticketCategory, row.registeredAt])
    const blob = new Blob([[header, ...body].map((line) => line.map(csv).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${event?.slug || 'event'}-participants.csv`; anchor.click(); URL.revokeObjectURL(url)
  }
  if (error) return <main className="p-8 text-center text-rose-700" role="alert">{error}</main>
  if (!event || !data) return <main className="p-8 text-center">Loading event dashboard…</main>
  const stats = data.statistics
  const cards = [['Registrations', stats.totalRegistrations], ['Tickets sold', stats.ticketsSold], ['Total capacity', stats.totalCapacity], ['Remaining', stats.remainingTickets], ['Registration', `${stats.registrationPercentage}%`]]
  return <main className="min-h-screen bg-slate-50"><header className="border-b bg-white px-5 py-4"><Link to="/dashboard/events" className="text-sm text-indigo-700">← Events</Link><div className="mt-1 flex flex-wrap items-center justify-between gap-3"><h1 className="text-xl font-semibold">Participants · {event.name}</h1><div className="flex gap-2"><Link to={`/dashboard/events/${id}/edit`} className="rounded-lg border px-3 py-2 text-sm">Edit Event</Link>{event.status === 'published' && <Link target="_blank" to={`/events/${event.slug}`} className="rounded-lg border px-3 py-2 text-sm">View Event</Link>}</div></div><p className="mt-1 text-sm text-slate-500">Status: {event.status} · Registrations {event.registrationOpen === false ? 'closed' : 'open'}</p></header>
    <div className="mx-auto max-w-7xl space-y-6 p-5 sm:p-8"><section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">{cards.map(([label, value]) => <article key={label} className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></article>)}</section>
      <section className="rounded-2xl border bg-white p-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Participants</h2><p className="text-sm text-slate-500">{rows.length} registration{rows.length === 1 ? '' : 's'}</p></div><button onClick={exportCsv} disabled={!rows.length} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Export CSV</button></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email" className="rounded-lg border px-3 py-2 text-sm" /><select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">All ticket categories</option>{data.ticketCategories.map((ticket) => <option key={ticket.id} value={ticket.name}>{ticket.name}</option>)}</select></div>
        {rows.length ? <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr>{['Registration ID', 'Full Name', 'Email Address', 'Mobile Number', 'Ticket Category', 'Registration Date'].map((label) => <th key={label} className="pb-3 pr-4">{label}</th>)}</tr></thead><tbody className="divide-y">{rows.map((row) => <tr key={row.id}><td className="py-3 pr-4 font-mono text-xs">{row.registrationId}</td><td className="py-3 pr-4">{row.fullName || '—'}</td><td className="py-3 pr-4">{row.email || '—'}</td><td className="py-3 pr-4">{row.mobile || '—'}</td><td className="py-3 pr-4">{row.ticketCategory}</td><td className="py-3 pr-4">{new Date(row.registeredAt).toLocaleString()}</td></tr>)}</tbody></table></div> : <p className="mt-5 rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">{data.registrations.length ? 'No participants match these filters.' : 'No registrations yet for this event.'}</p>}
      </section></div>
  </main>
}
