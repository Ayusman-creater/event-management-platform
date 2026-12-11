import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, Clock3, Image, LayoutTemplate, LoaderCircle, MapPin, Pencil, Plus, Search, Trash2, ClipboardList, Ticket, UsersRound } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import FormField, { inputClassName } from '@/components/auth/FormField'
import { useAuth } from '@/context/AuthContext'
import { deleteEvent, getEvents, updateEventPublication } from '@/services/eventService'

const statusOptions = ['draft', 'published', 'closed', 'cancelled']
const filterSchema = z.object({ q: z.string().trim().max(160), status: z.enum(['', ...statusOptions]) })

const dateFormatter = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : dateFormatter.format(date)
}

function StatusBadge({ status }) {
  const styles = {
    draft: 'bg-amber-50 text-amber-700 ring-amber-200',
    published: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    closed: 'bg-slate-100 text-slate-700 ring-slate-200',
    cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
  }
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${styles[status] || styles.draft}`}>{status}</span>
}

function EventThumbnail({ event }) {
  const imageUrl = event.banner || event.logo
  return (
    <div className="grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      {imageUrl ? <img src={imageUrl} alt="" className="h-full w-full object-cover" /> : <Image size={23} className="text-slate-400" aria-hidden="true" />}
    </div>
  )
}

function ErrorNotice({ children, onRetry }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between" role="alert">
      <p>{children}</p>
      {onRetry && <button type="button" onClick={onRetry} className="shrink-0 font-semibold underline underline-offset-2">Try again</button>}
    </div>
  )
}

export default function EventsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { clearSession } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [events, setEvents] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [deletingId, setDeletingId] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [notice, setNotice] = useState(location.state?.notice || '')

  const query = searchParams.get('q') || ''
  const status = searchParams.get('status') || ''
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const { register, handleSubmit, reset } = useForm({
    resolver: zodResolver(filterSchema),
    defaultValues: { q: query, status },
  })

  useEffect(() => reset({ q: query, status }), [query, status, reset])

  const loadEvents = useCallback(async (active) => {
    setIsLoading(true)
    setLoadError('')
    try {
      const result = await getEvents({ page, limit: 12, q: query, ...(status ? { status } : {}) })
      if (!active()) return
      setEvents(result.events)
      setPagination(result.pagination)
    } catch (error) {
      if (!active()) return
      if (error.response?.status === 401) {
        clearSession()
        navigate('/login', { replace: true, state: { from: location } })
        return
      }
      setLoadError(error.response?.data?.message || 'Events could not be loaded. Please try again.')
    } finally {
      if (active()) setIsLoading(false)
    }
  }, [clearSession, location, navigate, page, query, status])

  useEffect(() => {
    let current = true
    loadEvents(() => current)
    return () => { current = false }
  }, [loadEvents, reloadKey])

  function applyFilters(values) {
    const next = new URLSearchParams()
    if (values.q.trim()) next.set('q', values.q.trim())
    if (values.status) next.set('status', values.status)
    setSearchParams(next, { replace: true })
    setActionError('')
  }

  function changePage(nextPage) {
    const next = new URLSearchParams(searchParams)
    next.set('page', String(nextPage))
    setSearchParams(next)
  }

  async function handleDelete(event) {
    const confirmed = window.confirm(`Delete “${event.name}”? This action cannot be undone.`)
    if (!confirmed) return

    setDeletingId(event.id)
    setActionError('')
    setNotice('')
    try {
      await deleteEvent(event.id)
      setNotice(`${event.name} was deleted.`)
      if (events.length === 1 && page > 1) changePage(page - 1)
      else setReloadKey((current) => current + 1)
    } catch (error) {
      if (error.response?.status === 401) {
        clearSession()
        navigate('/login', { replace: true, state: { from: location } })
      } else if (error.response?.status === 404) {
        setActionError('This event was not found or has already been deleted. The list has been refreshed.')
        setReloadKey((current) => current + 1)
      } else {
        setActionError(error.response?.data?.message || 'The event could not be deleted. Please try again.')
      }
    } finally {
      setDeletingId('')
    }
  }

  async function handlePublication(event, values) {
    setActionError('')
    try {
      await updateEventPublication(event.id, values)
      setNotice('Publishing settings updated.')
      setReloadKey((current) => current + 1)
    } catch (error) {
      if (error.response?.status === 401) { clearSession(); navigate('/login', { replace: true, state: { from: location } }) }
      else setActionError(error.response?.data?.message || 'Publishing settings could not be updated.')
    }
  }

  async function copyPublicUrl(event) {
    try { await navigator.clipboard.writeText(`${window.location.origin}/events/${event.slug}`); setNotice('Public event URL copied.') }
    catch { setActionError('Could not copy the public event URL.') }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/dashboard" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><CalendarDays size={19} /></span>
            <span><span className="block text-xs font-medium uppercase tracking-wider text-slate-500">Organization workspace</span><span className="block font-semibold text-slate-900">Event management</span></span>
          </Link>
          <nav aria-label="Organization navigation" className="flex items-center gap-2 sm:gap-3">
            <Link to="/dashboard" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Dashboard</Link>
            <Link to="/dashboard/events" aria-current="page" className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700">Events</Link>
            <Link to="/dashboard/events/new" className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"><Plus size={16} />Create Event</Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600">Your organization</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Events</h1>
            <p className="mt-2 text-sm text-slate-600">Search, update, and manage the events owned by your organization.</p>
          </div>
          <Link to="/dashboard/events/new" className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"><Plus size={17} />Create Event</Link>
        </div>

        {notice && <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{notice}</p>}
        {actionError && <div className="mt-6"><ErrorNotice>{actionError}</ErrorNotice></div>}

        <form onSubmit={handleSubmit(applyFilters)} className="mt-7 grid min-w-0 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(180px,220px)_auto] sm:items-end sm:p-5">
          <FormField id="event-search" label="Search by event name">
            <div className="relative">
              <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="event-search" {...register('q')} maxLength={160} placeholder="Search events…" className={`${inputClassName} pl-9`} />
            </div>
          </FormField>
          <FormField id="event-status" label="Filter by status">
            <select id="event-status" {...register('status')} className={inputClassName}>
              <option value="">All statuses</option>
              {statusOptions.map((option) => <option key={option} value={option}>{option[0].toUpperCase() + option.slice(1)}</option>)}
            </select>
          </FormField>
          <button type="submit" className="min-h-11 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Apply filters</button>
        </form>

        <section aria-label="Event results" className="mt-5">
          {loadError ? (
            <ErrorNotice onRetry={() => setReloadKey((current) => current + 1)}>{loadError}</ErrorNotice>
          ) : isLoading ? (
            <div className="flex min-h-56 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500" role="status"><LoaderCircle size={18} className="mr-2 animate-spin" />Loading events…</div>
          ) : events.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><CalendarDays size={21} /></span>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">{query || status ? 'No matching events' : 'No events yet'}</h2>
              <p className="mt-1 max-w-md text-sm leading-6 text-slate-500">{query || status ? 'Try a different name or status filter.' : 'Create your first event to start building your organization’s schedule.'}</p>
              {!query && !status && <Link to="/dashboard/events/new" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><Plus size={16} />Create Event</Link>}
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((event) => (
                <article key={event.id} className="grid min-w-0 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[144px_minmax(0,1fr)] sm:items-center sm:p-5 lg:grid-cols-[144px_minmax(0,1fr)_minmax(280px,320px)]">
                  <EventThumbnail event={event} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="min-w-0 break-words text-base font-semibold leading-5 text-slate-950">{event.name}</h2>
                      <StatusBadge status={event.status} />
                    </div>
                    <p className="mt-1 truncate text-sm text-slate-500">{event.category}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 sm:text-sm">
                      <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} className="text-slate-400" />{formatDate(event.eventDate)}</span>
                      <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-slate-400" />{event.startTime}–{event.endTime}</span>
                      <span className="inline-flex min-w-0 items-center gap-1.5"><MapPin size={14} className="shrink-0 text-slate-400" /><span className="truncate">{event.eventMode === 'online' ? 'Online' : event.venue || 'Location not set'}</span></span>
                    </div>
                  </div>
                  <div className="grid min-w-0 grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-3 md:grid-cols-4 lg:col-span-1 lg:grid-cols-2 [&>*]:inline-flex [&>*]:min-h-10 [&>*]:w-full [&>*]:min-w-0 [&>*]:items-center [&>*]:justify-center [&>*]:whitespace-normal [&>*]:break-words [&>*]:px-2 [&>*]:text-center [&>*]:text-xs [&>*]:leading-4">
                    <button type="button" onClick={() => handlePublication(event, { status: event.status === 'published' ? 'draft' : 'published' })} className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-700">{event.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                    <button type="button" onClick={() => handlePublication(event, { registrationOpen: event.registrationOpen === false })} className="rounded-lg border px-3 py-2 text-sm font-medium">{event.registrationOpen === false ? 'Reopen registrations' : 'Close registrations'}</button>
                    {event.status === 'published' && <><Link to={`/events/${encodeURIComponent(event.slug)}`} target="_blank" className="rounded-lg border px-3 py-2 text-sm font-medium text-slate-700">Public page</Link><button type="button" onClick={() => copyPublicUrl(event)} className="rounded-lg border px-3 py-2 text-sm">Copy URL</button></>}
                    <Link to={`/dashboard/events/${encodeURIComponent(event.id)}/landing-page`} className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"><LayoutTemplate size={15} /><span className="hidden md:inline">Build page</span><span className="md:hidden">Page</span></Link>
                    <Link to={`/dashboard/events/${encodeURIComponent(event.id)}/registration-form`} className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"><ClipboardList size={15} /><span className="hidden md:inline">Registration</span><span className="md:hidden">Form</span></Link>
                    <Link to={`/dashboard/events/${encodeURIComponent(event.id)}/tickets`} className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"><Ticket size={15} /><span className="hidden md:inline">Manage tickets</span><span className="md:hidden">Tickets</span></Link>
                    <Link to={`/dashboard/events/${encodeURIComponent(event.id)}/participants`} className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"><UsersRound size={15} /><span>Dashboard</span></Link>
                    <Link to={`/dashboard/events/${encodeURIComponent(event.id)}/edit`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><Pencil size={15} />Edit</Link>
                    <button type="button" onClick={() => handleDelete(event)} disabled={Boolean(deletingId)} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60" aria-label={`Delete ${event.name}`}>
                      {deletingId === event.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}{deletingId === event.id ? 'Deleting…' : 'Delete'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {!loadError && pagination.pages > 1 && (
          <nav aria-label="Event pages" className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">Showing page {pagination.page} of {pagination.pages} · {pagination.total} events</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => changePage(page - 1)} disabled={page <= 1 || isLoading} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Previous</button>
              <button type="button" onClick={() => changePage(page + 1)} disabled={page >= pagination.pages || isLoading} className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">Next</button>
            </div>
          </nav>
        )}
      </div>
    </main>
  )
}
