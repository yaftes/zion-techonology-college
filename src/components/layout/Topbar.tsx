import { Bell, Moon, Sun, Search, Menu, LogOut, User, Settings as SettingsIcon, ChevronDown } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAppStore } from '@/stores/app.store'
import { Input } from '@/components/ui/input'
import { useState, useMemo } from 'react'
import { DEFAULT_ROLE_ACCESS } from '@/lib/permissions'

// Sidebar navigation items for search
const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Students', to: '/students' },
  { label: 'Teachers', to: '/teachers' },
  { label: 'Administrators', to: '/administrators' },
  { label: 'Departments', to: '/departments' },
  { label: 'Programs', to: '/programs' },
  { label: 'Courses', to: '/courses' },
  { label: 'Enrollments', to: '/enrollments' },
  { label: 'Attendance', to: '/attendance' },
  { label: 'Examinations', to: '/exams' },
  { label: 'Timetables', to: '/timetables' },
  { label: 'Classrooms', to: '/classrooms' },
  { label: 'Finance', to: '/finance' },
  { label: 'Library', to: '/library' },
  { label: 'LMS', to: '/lms' },
  { label: 'Assignments', to: '/assignments' },
  { label: 'Online Classes', to: '/online-classes' },
  { label: 'Messaging', to: '/messaging' },
  { label: 'AI Assistant', to: '/chatbot' },
  { label: 'HR & Staff', to: '/hr' },
  { label: 'Registrar', to: '/registrar' },
  { label: 'Parent Portal', to: '/parent' },
  { label: 'Announcements', to: '/announcements' },
  { label: 'Reports', to: '/reports' },
  { label: 'Settings', to: '/settings' },
]

export function Topbar({ onMenu }: { onMenu?: () => void }) {
  const settings = useAppStore(s => s.settings)
  const updateSettings = useAppStore(s => s.updateSettings)
  const logout = useAppStore(s => s.logout)
  const notifications = useAppStore(s => s.notifications)
  const markAll = useAppStore(s => s.markAllNotificationsRead)
  const markOne = useAppStore(s => s.markNotificationRead)
  const students = useAppStore(s => s.students)
  const teachers = useAppStore(s => s.teachers)
  const courses = useAppStore(s => s.courses)
  const [q, setQ] = useState('')
  const [openNotif, setOpenNotif] = useState(false)
  const [openSearch, setOpenSearch] = useState(false)
  const [openProfile, setOpenProfile] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const session = settings.currentSession
  const userRole = session?.role || 'Super Administrator'

  // Filter notifications by user role and userId
  const userNotifications = useMemo(() => {
    return notifications.filter(n => {
      // If notification has userId, only show to that user
      if (n.userId && n.userId !== session?.userId) return false
      // Otherwise show to everyone
      return true
    })
  }, [notifications, session?.userId])

  const unread = userNotifications.filter(n => !n.read).length

  // Get allowed paths for current user role
  const allowedPaths = useMemo(() => {
    const paths = DEFAULT_ROLE_ACCESS[userRole] || []
    return paths.includes('*') ? NAV_ITEMS.map(item => item.to) : paths
  }, [userRole])

  // Search within allowed navigation items
  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return []
    
    // Filter nav items by what user can access
    const navResults = NAV_ITEMS
      .filter(item => allowedPaths.includes(item.to) || allowedPaths.includes('*'))
      .filter(item => item.label.toLowerCase().includes(term))
      .slice(0, 5)
      .map(item => ({ label: item.label, sub: 'Navigation', to: item.to }))
    
    return navResults
  }, [q, allowedPaths])

  const crumbs = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean)
    if (parts.length === 0) return ['Dashboard']
    return parts.map(p => p.replace(/-/g,' ').replace(/\b\w/g, c => c.toUpperCase()))
  }, [location.pathname])

  const handleProfileClick = () => {
    if (!session) return
    
    // Navigate to appropriate profile page based on role
    if (session.role === 'Student') {
      navigate(`/students/${session.userId}`)
    } else if (session.role === 'Teacher') {
      navigate(`/teachers/${session.userId}`)
    } else if (session.role === 'Parent') {
      navigate('/parent')
    } else {
      // For administrators, go to settings
      navigate('/settings')
    }
    setOpenProfile(false)
  }

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur md:px-6">
      <div className="flex items-center gap-3">
        <button className="md:hidden rounded-md p-2 hover:bg-muted" onClick={onMenu}><Menu size={18} /></button>
        <div className="hidden sm:block text-sm text-muted-foreground">
          {crumbs.map((c, i) => <span key={i}>{i>0 && <span className="mx-2 text-slate-300">/</span>}<span className={i===crumbs.length-1?'text-foreground font-medium':''}>{c}</span></span>)}
        </div>
      </div>
      <div className="flex items-center gap-2 md:gap-3">
        <div className="relative hidden md:block w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={e => { setQ(e.target.value); setOpenSearch(true) }} onFocus={() => setOpenSearch(true)} onBlur={() => setTimeout(()=>setOpenSearch(false), 150)} placeholder="Search pages..." className="pl-9 h-9 bg-muted/40" />
          {openSearch && results.length > 0 && (
            <div className="absolute top-full mt-1 w-full rounded-lg border border-border bg-card shadow-lg p-1">
              {results.map((r, i) => (
                <button key={i} onMouseDown={() => { navigate(r.to); setQ(''); setOpenSearch(false) }} className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left hover:bg-muted">
                  <span className="text-sm text-foreground">{r.label}</span>
                  <span className="text-xs text-muted-foreground">{r.sub}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="hidden lg:flex items-center rounded-md border border-border bg-muted/30 px-3 py-1.5 text-xs text-muted-foreground">
          <span className="font-medium text-foreground mr-2">AY</span>{settings.academicYear} · {settings.semester}
        </div>
        <button onClick={() => updateSettings({ appearance: { ...settings.appearance, theme: settings.appearance.theme === 'dark' ? 'light' : 'dark' } })} className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
          {settings.appearance.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="relative">
          <button onClick={() => setOpenNotif(v=>!v)} className="relative rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
            <Bell size={18} />
            {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">{unread}</span>}
          </button>
          {openNotif && (
            <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-border bg-card shadow-xl">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <span className="text-sm font-semibold">Notifications</span>
                {unread > 0 && <button onClick={markAll} className="text-xs text-blue-600 hover:underline">Mark all read</button>}
              </div>
              <div className="max-h-80 overflow-auto">
                {userNotifications.slice(0,10).map(n => (
                  <button key={n.id} onClick={() => { markOne(n.id); if(n.link) navigate(n.link); setOpenNotif(false) }} className={`flex w-full flex-col gap-0.5 px-4 py-3 text-left hover:bg-muted/60 border-b border-border/60 last:border-0 ${!n.read ? 'bg-blue-50/40 dark:bg-blue-950/10' : ''}`}>
                    <span className="text-sm font-medium text-foreground">{n.title}</span>
                    <span className="text-xs text-muted-foreground line-clamp-2">{n.message}</span>
                  </button>
                ))}
                {userNotifications.length === 0 && <div className="p-6 text-center text-sm text-muted-foreground">No notifications</div>}
              </div>
            </div>
          )}
        </div>
        <div className="relative ml-1 border-l border-border pl-3">
          <button 
            onClick={() => setOpenProfile(v => !v)}
            className="flex items-center gap-2 rounded-md hover:bg-muted p-1 transition-colors"
          >
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium text-foreground">{session?.name || 'Zion Admin'}</div>
              <div className="text-xs text-muted-foreground">{session?.role || 'Administrator'}</div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">
              {session ? session.name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase() : 'ZA'}
            </div>
            <ChevronDown size={16} className="text-muted-foreground hidden sm:block" />
          </button>
          
          {openProfile && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-border bg-card shadow-xl overflow-hidden">
              <div className="border-b border-border px-4 py-3">
                <p className="text-sm font-semibold text-foreground">{session?.name}</p>
                <p className="text-xs text-muted-foreground">{session?.email}</p>
                <p className="text-xs text-muted-foreground mt-1">{session?.role}</p>
              </div>
              <div className="p-1">
                <button
                  onClick={handleProfileClick}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <User size={16} className="text-muted-foreground" />
                  <span>My Profile</span>
                </button>
                <button
                  onClick={() => { navigate('/settings'); setOpenProfile(false) }}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <SettingsIcon size={16} className="text-muted-foreground" />
                  <span>Settings</span>
                </button>
              </div>
              <div className="border-t border-border p-1">
                <button
                  onClick={() => { logout(); navigate('/login'); setOpenProfile(false) }}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                >
                  <LogOut size={16} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
