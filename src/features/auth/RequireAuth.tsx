import { Navigate, useLocation } from 'react-router-dom'
import { useAppStore } from '@/stores/app.store'
import { canAccessPath } from '@/lib/permissions'

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const session = useAppStore(s => s.settings.currentSession)
  const permissions = useAppStore(s => s.settings.permissions)
  const location = useLocation()

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!canAccessPath(session.role, location.pathname, permissions)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
