import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, ArrowUpRight, BarChart3, Building2, CalendarDays, CalendarPlus, Check, Clock3, ExternalLink, LogOut, Plus, RefreshCw, Search, Ticket, UsersRound } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { getDashboardOverview } from '@/services/dashboardService'
import { updateEventPublication } from '@/services/eventService'

const dateFormatter = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
const ranges = [
  { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' }, { value: '1y', label: 'Last 12 months' }, { value: 'ytd', label: 'This year' }, { value: 'all', label: 'All time' },
]
const chartPeriods = [{ value: '7d', label: '7D' }, { value: '30d', label: '30D' }, { value: '90d', label: '90D' }, { value: '1y', label: '1Y' }]
const chartColors = ['#5546E8', '#12A879', '#E9A23B', '#E05252', '#36A2C8', '#8D62D8', '#5B789A', '#E77A55']

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : dateFormatter.format(date)
}

function shortDate(value) {
  const date = new Date(`${value}${value?.length === 10 ? 'T12:00:00Z' : '-01T12:00:00Z'}`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, { month: 'short', day: value?.length === 10 ? 'numeric' : undefined }).format(date)
}

function EmptyState({ icon: Icon = CalendarDays, title, description }) {
  return <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-slate-400 shadow-sm"><Icon size={18} /></span><h3 className="mt-3 text-sm font-semibold text-slate-800">{title}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{description}</p></div>
}

function MetricCard({ title, value, description, icon: Icon, tone, hint }) {
  return <article className="rounded-2xl border border-[#e8eaf1] bg-white p-5 shadow-[0_2px_8px_rgba(22,27,45,.035)] transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{title}</p><p className="mt-3 text-3xl font-semibold tracking-tight text-[#171a2b]">{value}</p></div><span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span></div><div className="mt-4 flex items-center justify-between gap-2"><p className="text-xs text-slate-500">{description}</p>{hint && <span className="shrink-0 text-[11px] font-semibold text-slate-500">{hint}</span>}</div></article>
}

function Panel({ title, description, action, children, className = '' }) {
  return <section className={`min-w-0 rounded-2xl border border-[#e8eaf1] bg-white p-5 shadow-[0_2px_8px_rgba(22,27,45,.035)] sm:p-6 ${className}`}><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-semibold text-[#171a2b]">{title}</h2>{description && <p className="mt-1 text-xs text-slate-500">{description}</p>}</div>{action}</div>{children}</section>
}

function StatusPill({ status }) {
  const tone = { published: 'bg-emerald-50 text-emerald-700', draft: 'bg-amber-50 text-amber-700', closed: 'bg-slate-100 text-slate-600', cancelled: 'bg-rose-50 text-rose-700' }
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${tone[status] || 'bg-slate-100 text-slate-600'}`}>{status}</span>
}

function LoadingDashboard() {
  return <main className="min-h-screen animate-pulse bg-[#f7f8fc]"><div className="h-[68px] border-b bg-white"/><div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8"><div className="h-4 w-36 rounded bg-slate-200"/><div className="mt-3 h-8 w-72 rounded bg-slate-200"/><div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0,1,2,3].map((x)=><div key={x} className="h-36 rounded-2xl bg-white"/>)}</div><div className="mt-5 grid gap-5 xl:grid-cols-2">{[0,1,2,3].map((x)=><div key={x} className="h-72 rounded-2xl bg-white"/>)}</div></div></main>
}

export default function DashboardPage() {
  const { organization, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [period, setPeriod] = useState('30d')
  const [overview, setOverview] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [publishingId, setPublishingId] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  const loadOverview = useCallback(async (selected = period) => {
    setIsLoading(true)
    setError('')
    try { setOverview(await getDashboardOverview(selected)) }
    catch (requestError) { setError(requestError.response?.data?.message || 'Dashboard data could not be loaded. Please try again.') }
    finally { setIsLoading(false) }
  }, [period])

  useEffect(() => { loadOverview(period) }, [period, loadOverview])

  async function handleLogout() {
    setIsLoggingOut(true)
    try { await logout(); navigate('/login', { replace: true }) }
    catch { setError('Could not log out right now. Please try again.') }
    finally { setIsLoggingOut(false) }
  }

  async function togglePublication(event) {
    setPublishingId(event.id)
    setActionMessage('')
    try {
      await updateEventPublication(event.id, { status: event.status === 'published' ? 'draft' : 'published' })
      setActionMessage(`${event.name} publishing status updated.`)
      await loadOverview(period)
    } catch (requestError) { setActionMessage(requestError.response?.data?.message || 'Publishing status could not be updated.') }
    finally { setPublishingId('') }
  }

  const events = overview?.events || []
  const filteredEvents = useMemo(() => events.filter((event) => `${event.name} ${event.category}`.toLowerCase().includes(search.toLowerCase()) && (statusFilter === 'all' || event.status === statusFilter)), [events, search, statusFilter])
  const stats = overview?.stats
  const topEvent = overview?.eventPerformance?.[0]
  const upcomingPopular = (overview?.events || []).filter((event) => new Date(event.eventDate) >= new Date()).sort((a, b) => b.registrations - a.registrations)[0]
  const capacityData = stats?.ticketCapacity ? [{ name: 'Sold', value: stats.ticketsSold }, { name: 'Remaining', value: stats.remainingTickets }] : []
  const rangeLabel = ranges.find((range) => range.value === period)?.label || 'Selected period'

  if (isLoading && !overview) return <LoadingDashboard />
  if (error && !overview) return <main className="grid min-h-screen place-items-center bg-[#f7f8fc] px-5"><section className="max-w-md rounded-2xl border border-rose-200 bg-white p-7 text-center shadow-sm"><p className="text-sm font-semibold text-rose-700">Dashboard unavailable</p><p className="mt-2 text-sm text-slate-600">{error}</p><button type="button" onClick={() => loadOverview(period)} className="mt-5 rounded-xl bg-[#5546e8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4032c7]">Try again</button></section></main>

  return <main className="min-h-screen overflow-x-hidden bg-[#f7f8fc] text-[#171a2b]">
    <header className="sticky top-0 z-30 border-b border-[#e8eaf1] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-7">
        <Link to="/dashboard" className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#5546e8] text-white shadow-sm"><Building2 size={19}/></span><span className="min-w-0"><span className="block truncate text-sm font-bold tracking-tight">Eventspace</span><span className="hidden text-[11px] text-slate-500 sm:block">Organization workspace</span></span></Link>
        <nav aria-label="Organization navigation" className="flex items-center gap-1 sm:gap-2"><Link to="/dashboard" aria-current="page" className="rounded-lg bg-[#efedff] px-3 py-2 text-xs font-semibold text-[#5546e8] sm:text-sm">Dashboard</Link><Link to="/dashboard/events" className="rounded-lg px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 sm:text-sm">Events</Link><span className="hidden max-w-40 truncate border-l border-slate-200 pl-3 text-xs text-slate-500 md:block">{organization?.organizationName}</span><button type="button" aria-label="Sign out" onClick={handleLogout} disabled={isLoggingOut} className="ml-1 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60 sm:text-sm"><LogOut size={15}/><span className="hidden sm:inline">{isLoggingOut ? 'Signing out…' : 'Sign out'}</span></button></nav>
      </div>
    </header>

    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between"><div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#5546e8]">Organization overview</p><h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#171a2b] sm:text-3xl">Welcome back, {organization?.organizationName || 'your workspace'}</h1><p className="mt-2 text-sm text-slate-500">Track your events, monitor registrations, and understand your audience.</p></div><div className="flex flex-col gap-2 sm:flex-row sm:items-center"><label className="sr-only" htmlFor="dashboard-range">Dashboard date range</label><select id="dashboard-range" value={period} onChange={(event) => setPeriod(event.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#5546e8] focus:ring-4 focus:ring-indigo-100">{ranges.map((range)=><option key={range.value} value={range.value}>{range.label}</option>)}</select><button type="button" onClick={() => loadOverview(period)} disabled={isLoading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={15} className={isLoading ? 'animate-spin' : ''}/>Refresh</button><Link to="/dashboard/events/new" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#5546e8] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4032c7] focus:outline-none focus:ring-4 focus:ring-indigo-200"><Plus size={17}/>Create Event</Link></div></div>

      {location.state?.notice && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{location.state.notice}</p>}
      {actionMessage && <p className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800" role="status">{actionMessage}</p>}
      {error && <div className="mt-5 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between" role="alert"><span>{error}</span><button onClick={() => loadOverview(period)} className="font-semibold underline">Try again</button></div>}
      {isLoading && overview && <p className="mt-4 inline-flex items-center gap-2 text-xs text-slate-500"><RefreshCw size={13} className="animate-spin"/>Updating analytics…</p>}

      <section aria-label="Organization key metrics" className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Total events" value={stats?.totalEvents ?? '—'} description="Events created in this workspace" icon={CalendarDays} tone="bg-[#efedff] text-[#5546e8]"/>
        <MetricCard title="Published events" value={stats?.activeEvents ?? '—'} description="Live and publicly accessible" icon={Activity} tone="bg-emerald-50 text-emerald-600"/>
        <MetricCard title="Registrations" value={stats?.totalRegistrations ?? '—'} description="All attendee records" icon={UsersRound} tone="bg-violet-50 text-violet-600" hint={stats ? `${stats.periodRegistrations} ${rangeLabel.toLowerCase()}` : ''}/>
        <MetricCard title="Upcoming events" value={stats?.upcomingEvents ?? '—'} description="Scheduled from today onward" icon={Clock3} tone="bg-amber-50 text-amber-600"/>
      </section>

      <section className="mt-5 grid gap-3 sm:grid-cols-3"><div className="flex items-center gap-3 rounded-xl border border-[#e8eaf1] bg-white px-4 py-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 text-indigo-600"><Ticket size={17}/></span><div><p className="text-[11px] text-slate-500">Tickets sold</p><p className="text-lg font-semibold">{stats?.ticketsSold ?? '—'} <span className="text-xs font-normal text-slate-400">/ {stats?.ticketCapacity ?? '—'} capacity</span></p></div></div><div className="flex items-center gap-3 rounded-xl border border-[#e8eaf1] bg-white px-4 py-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><Check size={17}/></span><div><p className="text-[11px] text-slate-500">Tickets remaining</p><p className="text-lg font-semibold">{stats?.remainingTickets ?? '—'}</p></div></div><div className="flex items-center gap-3 rounded-xl border border-[#e8eaf1] bg-white px-4 py-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-violet-50 text-violet-600"><BarChart3 size={17}/></span><div><p className="text-[11px] text-slate-500">Registrations in period</p><p className="text-lg font-semibold">{stats?.periodRegistrations ?? '—'} <span className="text-xs font-normal text-slate-400">{rangeLabel.toLowerCase()}</span></p></div></div></section>

      <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(330px,.9fr)]">
        <Panel title="Registration trends" description="Attendee registrations by date · UTC" action={<div role="group" aria-label="Registration trend period" className="flex rounded-lg bg-slate-100 p-0.5">{chartPeriods.map((item)=><button key={item.value} type="button" onClick={()=>setPeriod(item.value)} aria-pressed={period===item.value} className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${period===item.value?'bg-white text-[#5546e8] shadow-sm':'text-slate-500 hover:text-slate-800'}`}>{item.label}</button>)}</div>}>
          {(overview?.registrationTrends || []).some((item) => item.registrations > 0) ? <div className="h-[260px] w-full" role="img" aria-label="Organization registration trend chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={overview.registrationTrends} margin={{ top: 10, right: 8, bottom: 0, left: -16 }}><defs><linearGradient id="registrationFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5546e8" stopOpacity={.22}/><stop offset="100%" stopColor="#5546e8" stopOpacity={.015}/></linearGradient></defs><CartesianGrid stroke="#eef0f5" vertical={false}/><XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: '#8b91a1' }} axisLine={false} tickLine={false} minTickGap={24}/><YAxis allowDecimals={false} width={36} tick={{ fontSize: 11, fill: '#8b91a1' }} axisLine={false} tickLine={false}/><Tooltip labelFormatter={shortDate} formatter={(value) => [value, 'Registrations']} contentStyle={{ border: '1px solid #e8eaf1', borderRadius: 12, fontSize: 12 }}/><Area type="monotone" dataKey="registrations" stroke="#5546e8" strokeWidth={2.5} fill="url(#registrationFill)" activeDot={{ r: 5, strokeWidth: 0 }}/></AreaChart></ResponsiveContainer></div> : <EmptyState icon={BarChart3} title="No registrations in this period" description="Registration activity will appear here as attendees register."/>}
        </Panel>

        <Panel title="Event performance" description="Lifetime registrations by event">
          {(overview?.eventPerformance || []).length ? <div className="h-[260px] w-full" role="img" aria-label="Event registration performance chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={overview.eventPerformance} layout="vertical" margin={{ top: 2, right: 12, bottom: 0, left: 4 }}><CartesianGrid stroke="#eef0f5" horizontal={false}/><XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#8b91a1' }} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10, fill: '#606779' }} axisLine={false} tickLine={false} tickFormatter={(value) => value.length > 18 ? `${value.slice(0, 17)}…` : value}/><Tooltip formatter={(value) => [value, 'Registrations']} contentStyle={{ border: '1px solid #e8eaf1', borderRadius: 12, fontSize: 12 }}/><Bar dataKey="registrations" fill="#5546e8" radius={[0, 5, 5, 0]} maxBarSize={22}/></BarChart></ResponsiveContainer></div> : <EmptyState icon={CalendarDays} title="No events to compare" description="Create events to compare registration activity."/>}
        </Panel>
      </div>

      <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-2">
        <Panel title="Ticket insights" description="Sold and remaining ticket capacity across categories">
          {overview?.ticketInsights?.length ? <div className="space-y-4">{overview.ticketInsights.slice(0, 6).map((ticket, index) => { const percent = ticket.capacity ? Math.round(ticket.sold / ticket.capacity * 100) : 0; return <div key={`${ticket.eventName}-${ticket.name}`}><div className="flex items-center justify-between gap-3 text-sm"><div className="min-w-0"><p className="truncate font-medium text-slate-800">{ticket.name}</p><p className="truncate text-[11px] text-slate-500">{ticket.eventName}</p></div><span className="shrink-0 text-xs text-slate-600">{ticket.sold} sold · {ticket.remaining} left</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${percent}%`, background: chartColors[index] }}/></div></div> })}<p className="pt-1 text-[11px] text-slate-400">Capacity only; no payment or revenue data is available.</p></div> : <EmptyState icon={Ticket} title="No ticket categories yet" description="Ticket quantities will be summarized here when categories are added."/>}
        </Panel>
        <Panel title="Ticket capacity" description="Actual allocated and remaining inventory">
          {capacityData.length ? <div className="grid items-center gap-3 sm:grid-cols-[190px_1fr]"><div className="relative h-[180px]" role="img" aria-label="Ticket capacity sold and remaining chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={capacityData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={78} paddingAngle={3} stroke="none">{capacityData.map((entry, index) => <Cell key={entry.name} fill={index === 0 ? '#5546e8' : '#e7e8f2'}/>)}</Pie><Tooltip formatter={(value, name) => [value, name]} contentStyle={{ border: '1px solid #e8eaf1', borderRadius: 12, fontSize: 12 }}/></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 grid place-content-center text-center"><strong className="text-xl font-semibold text-slate-900">{stats.ticketsSold}</strong><span className="text-[10px] text-slate-500">tickets sold</span></div></div><div className="space-y-3"><div className="flex items-center justify-between text-xs"><span className="inline-flex items-center gap-2 text-slate-600"><i className="h-2.5 w-2.5 rounded-full bg-[#5546e8]"/>Sold</span><strong>{stats.ticketsSold}</strong></div><div className="flex items-center justify-between text-xs"><span className="inline-flex items-center gap-2 text-slate-600"><i className="h-2.5 w-2.5 rounded-full bg-[#e7e8f2]"/>Remaining</span><strong>{stats.remainingTickets}</strong></div><p className="border-t border-slate-100 pt-3 text-[11px] leading-5 text-slate-500">Registration status breakdown is unavailable because the registration model does not store confirmed, pending, or cancelled states.</p></div></div> : <EmptyState icon={Ticket} title="No ticket capacity data" description="Add ticket categories to see sold and remaining capacity."/>}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_.75fr]">
        <Panel title="Your events" description="Search, review, and manage organization events" action={<Link to="/dashboard/events" className="inline-flex items-center gap-1 text-xs font-semibold text-[#5546e8] hover:text-[#4032c7]">View all <ExternalLink size={13}/></Link>}>
          <div className="mb-4 flex flex-col gap-2 sm:flex-row"><label className="relative min-w-0 flex-1"><span className="sr-only">Search events</span><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search your events" className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-[#5546e8] focus:ring-4 focus:ring-indigo-100"/></label><label><span className="sr-only">Filter event status</span><select value={statusFilter} onChange={(e)=>setStatusFilter(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-[#5546e8] sm:w-40"><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="closed">Closed</option><option value="cancelled">Cancelled</option></select></label></div>
          {filteredEvents.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400"><tr>{['Event','Date','Status','Registrations','Tickets','Actions'].map((label)=><th key={label} className="pb-3 pr-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filteredEvents.map((event)=><tr key={event.id} className="align-middle"><td className="py-3 pr-3"><p className="font-semibold text-slate-800">{event.name}</p><p className="mt-1 text-[11px] text-slate-500">{event.category}</p></td><td className="py-3 pr-3 whitespace-nowrap text-slate-600">{formatDate(event.eventDate)}</td><td className="py-3 pr-3"><StatusPill status={event.status}/></td><td className="py-3 pr-3 font-semibold text-slate-700">{event.registrations}</td><td className="py-3 pr-3 text-slate-600">{event.ticketsSold}/{event.ticketCapacity || 0}</td><td className="py-3"><div className="flex items-center gap-1.5"><Link title="Edit event" to={`/dashboard/events/${event.id}/edit`} className="rounded-lg border border-slate-200 px-2 py-1.5 font-medium text-slate-600 hover:bg-slate-50">Edit</Link><Link title="Manage registrations" to={`/dashboard/events/${event.id}/participants`} className="rounded-lg border border-slate-200 px-2 py-1.5 font-medium text-slate-600 hover:bg-slate-50">People</Link><button type="button" onClick={()=>togglePublication(event)} disabled={publishingId===event.id} className="rounded-lg border border-slate-200 px-2 py-1.5 font-medium text-[#5546e8] hover:bg-indigo-50 disabled:opacity-50">{publishingId===event.id?'…':event.status==='published'?'Unpublish':'Publish'}</button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={CalendarDays} title={events.length ? 'No matching events' : 'No events created yet'} description={events.length ? 'Try a different search or status filter.' : 'Create your first event to see its performance here.'}/ >}
        </Panel>

        <Panel title="Insights" description="Based on your organization’s event records">
          <div className="space-y-3">{topEvent ? <div className="rounded-xl bg-[#f7f6ff] p-4"><p className="text-[10px] font-semibold uppercase tracking-wide text-[#5546e8]">Most registrations</p><p className="mt-1 truncate text-sm font-semibold text-slate-900">{topEvent.name}</p><p className="mt-1 text-xs text-slate-500">{topEvent.registrations} attendee registrations</p></div> : <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">No registration insights available yet.</div>}{upcomingPopular ? <div className="rounded-xl border border-slate-100 p-4"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Upcoming event to watch</p><p className="mt-1 truncate text-sm font-semibold text-slate-900">{upcomingPopular.name}</p><p className="mt-1 text-xs text-slate-500">{upcomingPopular.registrations} registrations · {formatDate(upcomingPopular.eventDate)}</p></div> : <div className="rounded-xl border border-slate-100 p-4 text-xs text-slate-500">No upcoming events scheduled.</div>}<div className="flex items-center justify-between rounded-xl border border-slate-100 p-4"><span className="text-xs text-slate-500">Registrations · {rangeLabel}</span><span className="text-lg font-semibold text-slate-900">{stats?.periodRegistrations ?? '—'}</span></div></div>
        </Panel>
      </div>

      <Panel title="Upcoming events" description="Your next scheduled dates" className="mt-5" action={<CalendarPlus size={17} className="text-slate-400"/>}>
        {overview?.upcomingEvents?.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{overview.upcomingEvents.map((event)=><article key={event.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#efedff] text-[#5546e8]"><CalendarDays size={18}/></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{event.name}</p><p className="mt-1 truncate text-[11px] text-slate-500">{formatDate(event.eventDate)} · {event.category} · {event.registrations} registrations</p></div><Link to={`/dashboard/events/${event.id}/edit`} aria-label={`Manage ${event.name}`} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-[#5546e8]"><ArrowUpRight size={16}/></Link></article>)}</div> : <EmptyState icon={CalendarDays} title="Nothing scheduled yet" description="Upcoming organization events will appear here."/>}
      </Panel>

      <Panel title="Recent registrations" description="Latest attendee activity across your events" className="mt-5" action={<UsersRound size={17} className="text-slate-400"/>}>
        {overview?.recentRegistrations?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400"><tr>{['Attendee','Email','Event','Ticket','Registered'].map((label)=><th key={label} className="pb-3 pr-4 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{overview.recentRegistrations.map((registration)=><tr key={registration.id}><td className="py-3 pr-4 font-semibold text-slate-800">{registration.participantName}</td><td className="py-3 pr-4 text-slate-600">{registration.email || '—'}</td><td className="py-3 pr-4 text-slate-600">{registration.eventName}</td><td className="py-3 pr-4 text-slate-600">{registration.ticketCategory}</td><td className="py-3 whitespace-nowrap text-slate-600">{formatDate(registration.registeredAt)}</td></tr>)}</tbody></table></div> : <EmptyState icon={UsersRound} title="No registrations yet" description="New attendee registrations will show here when people sign up."/>}
      </Panel>
    </div>
  </main>
}
