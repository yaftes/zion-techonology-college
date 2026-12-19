import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, GraduationCap, Shield, Building2, BookOpen, LibraryBig, DoorOpen, ClipboardCheck, CalendarCheck, FileSpreadsheet, CalendarDays, Wallet, BarChart3, Megaphone, Settings, ChevronLeft, ChevronRight, BookMarked, ClipboardList, Video, UserPlus, Briefcase, Baby, Bot, MessageSquare, Bus, Cloud, CreditCard } from 'lucide-react'
import { cn } from '@/lib/utils'
import { effectiveAccess } from '@/lib/permissions'
import { useAppStore } from '@/stores/app.store'

const groups = [
  { label: 'Platform', items: [
    { to: '/platform', label: 'Platform Management', icon: Cloud },
  ]},
  { label: 'Overview', items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/chatbot', label: 'AI Assistant', icon: Bot },
    { to: '/reports', label: 'Financial Reports', icon: BarChart3 },
    { to: '/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/messaging', label: 'Messages', icon: MessageSquare },
    { to: '/parent', label: 'My Children', icon: Baby },
  ]},
  { label: 'People', items: [
    { to: '/students', label: 'Students', icon: GraduationCap },
    { to: '/teachers', label: 'Teachers', icon: Users },
    { to: '/administrators', label: 'Administrators', icon: Shield },
  ]},
  { label: 'Academics', items: [
    { to: '/departments', label: 'Departments', icon: Building2 },
    { to: '/programs', label: 'Programs', icon: LibraryBig },
    { to: '/courses', label: 'Courses', icon: BookOpen },
    { to: '/enrollments', label: 'Enrollments', icon: ClipboardCheck },
    { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
    { to: '/exams', label: 'Exams & Grades', icon: FileSpreadsheet },
    { to: '/timetable', label: 'Timetable', icon: CalendarDays },
    { to: '/library', label: 'Library', icon: LibraryBig },
    { to: '/classrooms', label: 'Classrooms', icon: DoorOpen },
  ]},
  { label: 'Learning', items: [
    { to: '/lms', label: 'Course Materials', icon: BookMarked },
    { to: '/assignments', label: 'Assignments', icon: ClipboardList },
    { to: '/online-classes', label: 'Online Classes', icon: Video },
  ]},
  { label: 'Operations', items: [
    { to: '/registrar', label: 'Registrar Office', icon: UserPlus },
    { to: '/finance', label: 'Finance & Payments', icon: Wallet },
    { to: '/payments', label: 'My Payments', icon: CreditCard },
    { to: '/hr', label: 'HR & Staff', icon: Briefcase },
    { to: '/transport', label: 'Transport', icon: Bus },
    { to: '/settings', label: 'Settings', icon: Settings },
  ]},
]

export function Sidebar() {
  const collapsed = useAppStore(s => s.settings.appearance.sidebarCollapsed)
  const updateSettings = useAppStore(s => s.updateSettings)
  const settings = useAppStore(s => s.settings)

  const role = settings.currentSession?.role || settings.currentRole
  const allowed = effectiveAccess(role, settings.permissions)
  const canSee = (to: string) => allowed.includes('*') || allowed.includes(to)

  return (
    <aside className={cn('no-print hidden md:flex md:flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-200', collapsed ? 'w-[76px]' : 'w-[260px]')}>
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-300 font-bold text-sm ring-1 ring-blue-400/20">Z</div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-wide text-white">Zion Technology</div>
            <div className="truncate text-[11px] text-sidebar-muted">College Management</div>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map(group => {
          const items = group.items.filter(item => canSee(item.to))
          if (items.length === 0) return null
          return (
            <div key={group.label} className="mb-4">
              {!collapsed && <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted/80">{group.label}</div>}
              <div className="space-y-1">
                {items.map(item => {
                  const Icon = item.icon
                  return (
                    <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => cn('group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors', isActive ? 'bg-sidebar-accent text-white shadow-sm' : 'text-sidebar-muted hover:bg-sidebar-accent/70 hover:text-white')}>
                      <Icon size={18} className="shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <button onClick={() => updateSettings({ appearance: { ...settings.appearance, sidebarCollapsed: !collapsed } })} className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-muted hover:bg-sidebar-accent hover:text-white">
          {collapsed ? <ChevronRight size={18} /> : <><ChevronLeft size={18} /><span>Collapse</span></>}
        </button>
      </div>
    </aside>
  )
}
