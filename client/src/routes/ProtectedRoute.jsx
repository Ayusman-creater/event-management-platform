import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { organization, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <main className="grid min-h-screen place-items-center text-sm text-slate-600">Loading your workspace…</main>
  }
  if (!organization) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return children
}
