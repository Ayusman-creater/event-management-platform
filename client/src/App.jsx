import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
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
import HomePage from '@/pages/HomePage'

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
