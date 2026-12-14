import { Outlet, NavLink } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { useState } from 'react'
import { X, LayoutDashboard, Users, GraduationCap, Shield, Building2, BookOpen, LibraryBig, DoorOpen, ClipboardCheck, CalendarCheck, FileSpreadsheet, CalendarDays, Wallet, BarChart3, Megaphone, Settings, BookMarked, ClipboardList, Video } from 'lucide-react'
import { useAppStore } from '@/stores/app.store'

const allMobileItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/students', label: 'Students', icon: GraduationCap },
  { to: '/teachers', label: 'Teachers', icon: Users },
  { to: '/administrators', label: 'Administrators', icon: Shield },
  { to: '/departments', label: 'Departments', icon: Building2 },
  { to: '/programs', label: 'Programs', icon: LibraryBig },
  { to: '/courses', label: 'Courses', icon: BookOpen },
  { to: '/enrollments', label: 'Enrollments', icon: ClipboardCheck },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/exams', label: 'Exams & Grades', icon: FileSpreadsheet },
  { to: '/timetable', label: 'Timetable', icon: CalendarDays },
  { to: '/library', label: 'Library', icon: LibraryBig },
  { to: '/lms', label: 'Course Materials', icon: BookMarked },
  { to: '/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/online-classes', label: 'Online Classes', icon: Video },
  { to: '/classrooms', label: 'Classrooms', icon: DoorOpen },
  { to: '/finance', label: 'Finance', icon: Wallet },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const roleAccess: Record<string, string[]> = {
  'Super Administrator': ['*'],
  'Academic Administrator': ['/', '/reports', '/announcements', '/students', '/teachers', '/departments', '/programs', '/courses', '/enrollments', '/attendance', '/exams', '/timetable', '/classrooms', '/library', '/lms', '/assignments', '/online-classes', '/settings'],
  'Registrar': ['/', '/reports', '/announcements', '/students', '/departments', '/programs', '/courses', '/enrollments', '/classrooms', '/settings'],
  'Finance Administrator': ['/', '/reports', '/announcements', '/students', '/finance', '/settings'],
  'Department Head': ['/', '/reports', '/announcements', '/students', '/teachers', '/departments', '/programs', '/courses', '/enrollments', '/attendance', '/exams', '/timetable', '/classrooms', '/library', '/lms', '/assignments', '/online-classes', '/settings'],
  'Teacher': ['/', '/announcements', '/courses', '/attendance', '/exams', '/timetable', '/lms', '/assignments', '/online-classes'],
  'Student': ['/', '/announcements', '/courses', '/attendance', '/exams', '/timetable', '/library', '/lms', '/assignments', '/online-classes'],
  'Parent': ['/', '/announcements'],
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const settings = useAppStore(s => s.settings)
  const role = settings.currentSession?.role || settings.currentRole
  const allowed = roleAccess[role] || []
  const canSee = (to: string) => allowed.includes('*') || allowed.includes(to)
  const mobileItems = allMobileItems.filter(item => canSee(item.to))

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-sidebar text-sidebar-foreground p-4 overflow-y-auto">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-semibold text-white">Zion Technology</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-sidebar-muted"><X size={18} /></button>
            </div>
            <nav className="space-y-1">
              {mobileItems.map(item => {
                const Icon = item.icon
                return (
                  <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm ${isActive ? 'bg-sidebar-accent text-white' : 'text-sidebar-muted'}`}>
                    <Icon size={18} />{item.label}
                  </NavLink>
                )
              })}
            </nav>
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
