import { Navigate, useLocation } from 'react-router-dom'
import { useAppStore } from '@/stores/app.store'

const roleAccess: Record<string, string[]> = {
  'Super Administrator': ['*'],
  'Academic Administrator': ['/', '/reports', '/announcements', '/students', '/teachers', '/departments', '/programs', '/courses', '/enrollments', '/attendance', '/exams', '/timetable', '/classrooms', '/library', '/settings'],
  'Registrar': ['/', '/reports', '/announcements', '/students', '/departments', '/programs', '/courses', '/enrollments', '/classrooms', '/settings'],
  'Finance Administrator': ['/', '/reports', '/announcements', '/students', '/finance', '/settings'],
  'Department Head': ['/', '/reports', '/announcements', '/students', '/teachers', '/departments', '/programs', '/courses', '/enrollments', '/attendance', '/exams', '/timetable', '/classrooms', '/library', '/settings'],
  'Teacher': ['/', '/announcements', '/courses', '/attendance', '/exams', '/timetable', '/lms', '/assignments', '/online-classes'],
  'Student': ['/', '/announcements', '/courses', '/attendance', '/exams', '/timetable', '/library', '/lms', '/assignments', '/online-classes'],
  'Parent': ['/', '/announcements'],
}

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const session = useAppStore(s => s.settings.currentSession)
  const location = useLocation()

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  const allowed = roleAccess[session.role] || []
  const canAccess = allowed.includes('*') || allowed.some(path =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path)
  )

  if (!canAccess) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
