export const MODULES: { to: string; label: string }[] = [
  { to: '/', label: 'Dashboard' },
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
  { to: '/hr', label: 'HR & Staff' },
  { to: '/transport', label: 'Transport Management' },
  { to: '/settings', label: 'Settings' },
]

export const MANAGED_ROLES = [
  'Super Administrator',
  'Institution Administrator',
  'Academic Administrator',
  'Registrar',
  'Finance Administrator',
  'Department Head',
  'Librarian',
  'Teacher',
  'Student',
  'Parent',
] as const

export const DEFAULT_ROLE_ACCESS: Record<string, string[]> = {
  'Super Administrator': ['*'],
  'Institution Administrator': ['/', '/chatbot', '/messaging', '/hr', '/transport', '/announcements', '/students', '/teachers', '/administrators', '/departments', '/programs', '/courses', '/enrollments', '/timetable', '/classrooms', '/settings'],
  'Academic Administrator': ['/', '/chatbot', '/messaging', '/reports', '/registrar', '/announcements', '/students', '/teachers', '/departments', '/programs', '/courses', '/enrollments', '/attendance', '/exams', '/timetable', '/classrooms', '/library', '/lms', '/assignments', '/online-classes', '/settings'],
  'Registrar': ['/', '/chatbot', '/messaging', '/registrar', '/announcements', '/students', '/settings'],
  'Finance Administrator': ['/', '/chatbot', '/messaging', '/reports', '/announcements', '/students', '/finance', '/settings'],
  'Department Head': ['/', '/chatbot', '/messaging', '/reports', '/announcements', '/students', '/teachers', '/departments', '/programs', '/courses', '/enrollments', '/attendance', '/exams', '/timetable', '/classrooms', '/library', '/lms', '/assignments', '/online-classes', '/settings'],
  'Librarian': ['/', '/chatbot', '/messaging', '/library', '/announcements'],
  'Teacher': ['/', '/chatbot', '/messaging', '/announcements', '/courses', '/attendance', '/exams', '/timetable', '/lms', '/assignments', '/online-classes'],
  'Student': ['/', '/chatbot', '/messaging', '/announcements', '/courses', '/attendance', '/exams', '/timetable', '/library', '/lms', '/assignments', '/online-classes', '/transport'],
  'Parent': ['/', '/chatbot', '/messaging', '/parent', '/announcements', '/transport'],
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
