import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/routes/ProtectedRoute'
import RegisterPage from '@/pages/RegisterPage'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import CreateEventPage from '@/pages/CreateEventPage'
import EventsPage from '@/pages/EventsPage'
import EditEventPage from '@/pages/EditEventPage'
import LandingPageBuilder from '@/pages/LandingPageBuilder'
import RegistrationFormBuilder from '@/pages/RegistrationFormBuilder'
import TicketsPage from '@/pages/TicketsPage'
import PublicRegistrationPage from '@/pages/PublicRegistrationPage'
import PublicEventPage from '@/pages/PublicEventPage'
import EventParticipantsPage from '@/pages/EventParticipantsPage'

function PublicOnly({ children }) {
  const { organization, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <main className="grid min-h-screen place-items-center text-sm text-slate-600">Loading your workspace…</main>
  }
  if (organization) {
    return <Navigate to={location.state?.from?.pathname || '/dashboard'} replace />
  }
  return children
}

function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 text-center">
      <div className="mb-6 rounded-2xl bg-primary/10 p-4 text-primary"><CalendarDays aria-hidden="true" size={32} /></div>
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-primary">Event workspace</p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Plan better events.</h1>
      <p className="mt-4 max-w-xl text-muted-foreground">Your event management and registration platform is ready to take shape.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90" to="/register">Create organization account</Link>
        <Link className="rounded-md border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary" to="/login">Sign in</Link>
      </div>
      <Link className="mt-4 text-sm font-medium text-primary hover:underline" to="/events">Explore events</Link>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
      <Route path="/events/:slug/register" element={<PublicRegistrationPage />} />
      <Route path="/events/:slug" element={<PublicEventPage />} />
      <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
      <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/dashboard/events" element={<ProtectedRoute><EventsPage /></ProtectedRoute>} />
      <Route path="/dashboard/events/new" element={<ProtectedRoute><CreateEventPage /></ProtectedRoute>} />
      <Route path="/dashboard/events/:id/edit" element={<ProtectedRoute><EditEventPage /></ProtectedRoute>} />
      <Route path="/dashboard/events/:id/landing-page" element={<ProtectedRoute><LandingPageBuilder /></ProtectedRoute>} />
      <Route path="/dashboard/events/:id/registration-form" element={<ProtectedRoute><RegistrationFormBuilder /></ProtectedRoute>} />
      <Route path="/dashboard/events/:id/tickets" element={<ProtectedRoute><TicketsPage /></ProtectedRoute>} />
      <Route path="/dashboard/events/:id/participants" element={<ProtectedRoute><EventParticipantsPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
