import { ArrowDownRight, ArrowUpRight, Building2, CalendarDays, Clock3, LoaderCircle, LogOut, Plus, RefreshCw, UsersRound } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDashboardOverview } from '@/services/dashboardService'

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

function formatDate(value) {
  const dateOnly = typeof value === 'string' ? value.slice(0, 10) : ''
  const date = /^\d{4}-\d{2}-\d{2}$/.test(dateOnly)
    ? new Date(`${dateOnly}T12:00:00`)
    : new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : dateFormatter.format(date)
}

function StatusBadge({ status }) {
  const isActive = ['active', 'published'].includes(status?.toLowerCase())
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
      {status || 'Unknown'}
    </span>
  )
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-10 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-slate-400 shadow-sm"><Icon size={19} /></span>
      <h3 className="mt-4 text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
    </div>
  )
}

function MetricCard({ title, value, description, icon: Icon, accent }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{value ?? '—'}</p>
        </div>
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${accent}`}><Icon size={20} /></span>
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">{description}</p>
    </article>
  )
}

function EventList({ items, availability, past = false }) {
  if (!availability) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="Event data will appear here"
        description="Create and manage events after the event management module is available."
      />
    )
  }
  if (items.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title={past ? 'No past events' : 'No upcoming events'}
        description={past ? 'Completed events will appear here.' : 'Events scheduled for a future date will appear here.'}
      />
    )
  }

  return (
    <ul className="divide-y divide-slate-100">
      {items.map((event) => (
        <li key={event.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">{event.name}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5"><CalendarDays size={14} />{formatDate(event.eventDate)}</span>
              {!past && event.category && <span>{event.category}</span>}
            </p>
          </div>
          <StatusBadge status={event.status} />
        </li>
      ))}
    </ul>
  )
}

function RegistrationList({ items, availability }) {
  if (!availability) {
    return (
      <EmptyState
        icon={UsersRound}
        title="Registration data will appear here"
        description="Recent participants will be listed after event registration is available."
      />
    )
  }
  if (items.length === 0) {
    return (
      <EmptyState
        icon={UsersRound}
        title="No registrations yet"
        description="New participant registrations for your events will appear here."
      />
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="pb-3 pr-4 font-medium">Participant</th>
            <th className="pb-3 pr-4 font-medium">Email</th>
            <th className="pb-3 pr-4 font-medium">Event</th>
            <th className="pb-3 font-medium">Registered</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((registration) => (
            <tr key={registration.id}>
              <td className="py-3 pr-4 font-medium text-slate-800">{registration.participantName}</td>
              <td className="py-3 pr-4 text-slate-600">{registration.email}</td>
              <td className="py-3 pr-4 text-slate-600">{registration.eventName}</td>
              <td className="py-3 text-slate-600">{formatDate(registration.registeredAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LoadingDashboard() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-5 py-8 sm:px-8">
      <div className="h-8 w-64 rounded bg-slate-200" />
      <div className="mt-3 h-4 w-80 rounded bg-slate-100" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-36 rounded-2xl bg-white shadow-sm" />)}</div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">{[0, 1].map((item) => <div key={item} className="h-64 rounded-2xl bg-white shadow-sm" />)}</div>
      <div className="mt-6 h-64 rounded-2xl bg-white shadow-sm" />
    </div>
  )
}

export default function DashboardPage() {
  const { organization, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [overview, setOverview] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [error, setError] = useState('')

  const loadOverview = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      setOverview(await getDashboardOverview())
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Dashboard data could not be loaded. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOverview()
  }, [loadOverview])

  async function handleLogout() {
    setIsLoggingOut(true)
    setError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setError('Could not log out right now. Please try again.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  if (isLoading && !overview) return <LoadingDashboard />

  const stats = overview?.stats
  const eventsAvailable = overview?.availability?.events === true
  const registrationsAvailable = overview?.availability?.registrations === true

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/dashboard" className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white"><Building2 size={19} /></span>
            <span className="min-w-0"><span className="block text-xs font-medium uppercase tracking-wider text-slate-500">Organization workspace</span><span className="block truncate font-semibold text-slate-900">Eventspace</span></span>
          </Link>
          <nav aria-label="Organization navigation" className="flex items-center gap-2 sm:gap-3">
            <Link to="/dashboard" aria-current="page" className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700">Dashboard</Link>
            <Link to="/dashboard/events" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Events</Link>
            <button type="button" onClick={handleLogout} disabled={isLoggingOut} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60">
              <LogOut size={16} /> {isLoggingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-indigo-600">Organization dashboard</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Welcome, {organization.organizationName}</h1>
            <p className="mt-2 text-sm text-slate-600">Here’s an overview of your organization’s event activity.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={loadOverview} disabled={isLoading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60">
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} /> Refresh
            </button>
            <Link to="/dashboard/events/new" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200">
              <Plus size={17} /> Create Event
            </Link>
          </div>
        </div>

        {location.state?.notice && <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{location.state.notice}</p>}

        {error && (
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between" role="alert">
            <p className="text-sm text-rose-800">{error}</p>
            <button type="button" onClick={loadOverview} className="shrink-0 text-sm font-semibold text-rose-800 underline underline-offset-2">Try again</button>
          </div>
        )}

        {isLoading && overview && <p className="mt-5 inline-flex items-center gap-2 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin" />Refreshing dashboard…</p>}

        <section aria-label="Dashboard statistics" className="mt-7 grid gap-4 md:grid-cols-3">
          <MetricCard title="Total events" value={stats?.totalEvents} description={eventsAvailable ? 'Events created by your organization' : 'Available after event management is added'} icon={CalendarDays} accent="bg-indigo-50 text-indigo-600" />
          <MetricCard title="Active events" value={stats?.activeEvents} description={eventsAvailable ? 'Events currently marked active' : 'Available after event management is added'} icon={ArrowUpRight} accent="bg-emerald-50 text-emerald-600" />
          <MetricCard title="Registrations" value={stats?.totalRegistrations} description={registrationsAvailable ? 'Registrations across your events' : 'Available after event registration is added'} icon={UsersRound} accent="bg-violet-50 text-violet-600" />
        </section>

        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-semibold text-slate-950">Upcoming events</h2><p className="mt-1 text-sm text-slate-500">What’s next for your organization</p></div>
              <ArrowUpRight size={19} className="text-slate-400" />
            </div>
            <EventList items={overview?.upcomingEvents || []} availability={eventsAvailable} />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><h2 className="text-lg font-semibold text-slate-950">Past events</h2><p className="mt-1 text-sm text-slate-500">A look back at completed events</p></div>
              <ArrowDownRight size={19} className="text-slate-400" />
            </div>
            <EventList items={overview?.pastEvents || []} availability={eventsAvailable} past />
          </section>
        </div>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold text-slate-950">Recent registrations</h2><p className="mt-1 text-sm text-slate-500">The latest participants across your events</p></div>
            <Clock3 size={19} className="text-slate-400" />
          </div>
          <RegistrationList items={overview?.recentRegistrations || []} availability={registrationsAvailable} />
        </section>
      </div>
    </main>
  )
}
