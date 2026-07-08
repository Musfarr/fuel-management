import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { FullPageSpinner } from '../ui/Spinner'

export function RequireRole({ roles, children }) {
  const { profile, loading } = useAuth()

  if (loading) return <FullPageSpinner />
  if (!profile) return <Navigate to="/login" replace />
  if (!roles.includes(profile.role)) return <Navigate to="/dashboard" replace />

  return children
}
