export const MODULES: { to: string; label: string }[] = [
  { to: '/', label: 'Dashboard' },
  { to: '/platform', label: 'Platform Management' },
  { to: '/chatbot', label: 'AI Assistant' },
  { to: '/messaging', label: 'Messaging' },
  { to: '/reports', label: 'Financial Reports' },
  { to: '/parent', label: 'My Children' },
  { to: '/announcements', label: 'Announcements' },
  { to: '/students', label: 'Students' },
  { to: '/teachers', label: 'Teachers' },
  { to: '/administrators', label: 'Administrators' },
  { to: '/departments', label: 'Departments' },
  { to: '/programs', label: 'Programs' },
  { to: '/courses', label: 'Courses' },
  { to: '/enrollments', label: 'Enrollments' },
  { to: '/attendance', label: 'Student Attendance' },
  { to: '/exams', label: 'Exams & Grades' },
  { to: '/timetable', label: 'Timetable' },
  { to: '/library', label: 'Library' },
  { to: '/classrooms', label: 'Classrooms' },
  { to: '/lms', label: 'Course Materials' },
  { to: '/assignments', label: 'Assignments' },
  { to: '/online-classes', label: 'Online Classes' },
  { to: '/registrar', label: 'Registrar Office' },
  { to: '/finance', label: 'Finance & Payments' },
  { to: '/payments', label: 'My Payments' },
  { to: '/hr', label: 'HR & Staff' },
  { to: '/transport', label: 'Transport Management' },
  { to: '/settings', label: 'Settings' },
]

export const MANAGED_ROLES = [
  'Platform Admin',
  'Super Administrator',
  'Institution Administrator',
  'Academic Dean',
  'Registrar',
  'Finance Administrator',
  'Department Head',
  'Logistics Manager',
  'Librarian',
  'Teacher',
  'Student',
  'Parent',
] as const

export const DEFAULT_ROLE_ACCESS: Record<string, string[]> = {
  'Platform Admin': ['/', '/platform'],
  'Super Administrator': ['*'],
  'Institution Administrator': ['/', '/chatbot', '/messaging', '/hr', '/announcements', '/administrators', '/settings'],
  'Academic Dean': ['/', '/chatbot', '/announcements', '/departments', '/programs', '/courses', '/settings'],
  'Registrar': ['/', '/chatbot', '/registrar', '/announcements', '/students', '/settings'],
  'Finance Administrator': ['/', '/chatbot', '/reports', '/announcements', '/finance', '/settings'],
  'Department Head': ['/', '/chatbot', '/announcements', '/courses', '/enrollments', '/exams', '/timetable', '/settings'],
  'Logistics Manager': ['/', '/chatbot', '/announcements', '/classrooms', '/transport', '/settings'],
  'Librarian': ['/', '/chatbot', '/library', '/announcements'],
  'Teacher': ['/', '/chatbot', '/messaging', '/announcements', '/courses', '/attendance', '/exams', '/timetable', '/lms', '/assignments', '/online-classes'],
  'Student': ['/', '/chatbot', '/messaging', '/announcements', '/courses', '/attendance', '/exams', '/timetable', '/library', '/lms', '/assignments', '/online-classes', '/transport', '/payments'],
  'Parent': ['/', '/chatbot', '/messaging', '/parent', '/announcements', '/transport', '/settings', '/payments'],
}

export function effectiveAccess(role: string, overrides?: Record<string, string[]>): string[] {
  const override = overrides?.[role]
  if (override) return override
  return DEFAULT_ROLE_ACCESS[role] || []
}

export function canAccessPath(role: string, pathname: string, overrides?: Record<string, string[]>): boolean {
  const allowed = effectiveAccess(role, overrides)
  return allowed.includes('*') || allowed.some(path =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)
  )
}
