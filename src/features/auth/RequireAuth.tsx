import { Navigate, useLocation } from 'react-router-dom'
import { useAppStore } from '@/stores/app.store'

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const session = useAppStore(s => s.settings.currentSession)
  const location = useLocation()

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}
