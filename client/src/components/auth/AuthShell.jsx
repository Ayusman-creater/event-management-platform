import { CalendarDays, MoveUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function AuthShell({ title, description, footer, children }) {
  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[0.9fr_1.1fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-slate-950 px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
        <div className="absolute -right-24 top-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
        <Link to="/" className="relative inline-flex items-center gap-3 text-sm font-semibold tracking-wide">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500 text-white"><CalendarDays size={20} /></span>
          Eventspace
        </Link>

        <div className="relative max-w-xl py-12">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-indigo-300">Your organization workspace</p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">Bring every event detail into one clear view.</h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-300">Create your organization account to set up a home for the events and people you bring together.</p>
          <div className="mt-10 flex items-center gap-3 text-sm text-slate-300">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5"><MoveUpRight size={16} /></span>
            A focused workspace, built for your team.
          </div>
        </div>

        <p className="relative text-xs text-slate-500">Event Management &amp; Registration Platform</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-10">
        <div className="w-full max-w-2xl">
          <div className="mb-8 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-3 font-semibold text-slate-900">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><CalendarDays size={20} /></span>
              Eventspace
            </Link>
          </div>
          <div className="mb-7">
            <p className="text-sm font-semibold text-indigo-600">Organization account</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
          </div>
          {children}
          <div className="mt-7 text-center text-sm text-slate-600">{footer}</div>
        </div>
      </section>
    </main>
  )
}
