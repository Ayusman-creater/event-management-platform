import { Link, Route, Routes } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'

function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 text-center">
      <div className="mb-6 rounded-2xl bg-primary/10 p-4 text-primary"><CalendarDays aria-hidden="true" size={32} /></div>
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">Event workspace</p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Plan better events.</h1>
      <p className="mt-4 max-w-xl text-muted-foreground">Your event management and registration platform is ready to take shape.</p>
      <Link className="mt-8 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90" to="/events">Explore events</Link>
    </main>
  )
}

function EventsPage() {
  return <main className="mx-auto max-w-5xl px-6 py-16"><h1 className="text-3xl font-semibold">Events</h1><p className="mt-3 text-muted-foreground">Your events will appear here.</p></main>
}

export default function App() {
  return <Routes><Route path="/" element={<HomePage />} /><Route path="/events" element={<EventsPage />} /><Route path="*" element={<HomePage />} /></Routes>
}
