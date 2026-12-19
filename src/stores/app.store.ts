import { create } from 'zustand'
import { storageService } from '@/services/storage.service'
import { createSeedData } from '@/services/seed.service'
import type { AppData, Student, Teacher, Administrator, Staff, Department, Program, Course, Enrollment, AttendanceRecord, Examination, Grade, TimetableEntry, Classroom, FeeStructure, Payment, Announcement, AppNotification, Settings, BorrowRecord, Book, CurrentSession, CourseMaterial, Assignment, AssignmentSubmission, OnlineClass, Discount, Invoice, InstallmentPlan, AdmissionApplication, StudentDocument, StudentTransfer, StaffQualification, StaffAttendanceRecord, Parent, Message, MessageThread, Vehicle, Driver, TransportRoute, TransportSchedule, TransportAssignment, Tenant, Question, ExamSubmission } from '@/types'

type EntityMap = {
  tenants: Tenant;
  students: Student; teachers: Teacher; admins: Administrator; staff: Staff; departments: Department; programs: Program; courses: Course;
  enrollments: Enrollment; attendance: AttendanceRecord; examinations: Examination; grades: Grade; timetables: TimetableEntry;
  classrooms: Classroom; fees: FeeStructure; payments: Payment; announcements: Announcement; notifications: AppNotification;
  books: Book; borrowRecords: BorrowRecord;
  admissions: AdmissionApplication; studentDocuments: StudentDocument; transfers: StudentTransfer;
  staffQualifications: StaffQualification; staffAttendance: StaffAttendanceRecord;
  parents: Parent;
  messages: Message; messageThreads: MessageThread;
  vehicles: Vehicle; drivers: Driver; transportRoutes: TransportRoute; transportSchedules: TransportSchedule; transportAssignments: TransportAssignment;
  materials: CourseMaterial; assignments: Assignment; submissions: AssignmentSubmission; onlineClasses: OnlineClass; discounts: Discount; invoices: Invoice; installmentPlans: InstallmentPlan;
  questions: Question; examSubmissions: ExamSubmission;
}

interface AppStore extends AppData {
  initialized: boolean;
  init: () => void;
  persist: () => void;
  add: <K extends keyof EntityMap>(key: K, item: EntityMap[K]) => void;
  update: <K extends keyof EntityMap>(key: K, id: string, patch: Partial<EntityMap[K]>) => void;
  remove: <K extends keyof EntityMap>(key: K, id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  login: (session: CurrentSession) => void;
  logout: () => void;
  resetDemo: () => void;
  clearAll: () => void;
  importData: (json: string) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
}

const nowIso = () => new Date().toISOString()

const DEFAULT_PASSWORDS = { admins: 'admin123', teachers: 'teacher123', students: 'student123', parents: 'parent123' } as const

// Data saved before sign-in existed has accounts without passwords, which can never log in.
// Only fills in missing passwords; ones that are already set are left alone.
function backfillPasswords(data: AppData) {
  for (const key of Object.keys(DEFAULT_PASSWORDS) as (keyof typeof DEFAULT_PASSWORDS)[]) {
    for (const account of data[key] ?? []) {
      if (!account.password) account.password = DEFAULT_PASSWORDS[key]
    }
  }
}

export const useAppStore = create<AppStore>((set, get) => ({
  ...createSeedData(),
  initialized: false,
  init: () => {
    const existing = storageService.load()
    if (existing) {
      const seeded = createSeedData()
      if (!Array.isArray(existing.tenants)) existing.tenants = seeded.tenants
      if (!Array.isArray(existing.staff)) existing.staff = []
      if (!Array.isArray(existing.books)) existing.books = seeded.books
      if (!Array.isArray(existing.borrowRecords)) existing.borrowRecords = seeded.borrowRecords
      if (!Array.isArray(existing.admissions)) existing.admissions = seeded.admissions
      if (!Array.isArray(existing.studentDocuments)) existing.studentDocuments = seeded.studentDocuments
      if (!Array.isArray(existing.transfers)) existing.transfers = seeded.transfers
      if (!Array.isArray(existing.staffQualifications)) existing.staffQualifications = seeded.staffQualifications
      if (!Array.isArray(existing.staffAttendance)) existing.staffAttendance = seeded.staffAttendance
      if (!Array.isArray(existing.parents)) existing.parents = seeded.parents
      if (!Array.isArray(existing.messages)) existing.messages = []
      if (!Array.isArray(existing.messageThreads)) existing.messageThreads = []
      if (!Array.isArray(existing.vehicles)) existing.vehicles = []
      if (!Array.isArray(existing.drivers)) existing.drivers = []
      if (!Array.isArray(existing.transportRoutes)) existing.transportRoutes = []
      if (!Array.isArray(existing.transportSchedules)) existing.transportSchedules = []
      if (!Array.isArray(existing.transportAssignments)) existing.transportAssignments = []

      const existingAdminIds = new Set((existing.admins || []).map((a: any) => a.adminId))
      const missingAdmins = seeded.admins.filter((a: any) => !existingAdminIds.has(a.adminId))
      if (missingAdmins.length > 0) existing.admins = [...(existing.admins || []), ...missingAdmins]

      const existingTeacherIds = new Set((existing.teachers || []).map((t: any) => t.teacherId))
      const missingTeachers = seeded.teachers.filter((t: any) => !existingTeacherIds.has(t.teacherId))
      if (missingTeachers.length > 0) existing.teachers = [...(existing.teachers || []), ...missingTeachers]
      if (!Array.isArray(existing.materials)) existing.materials = []
      if (!Array.isArray(existing.assignments)) existing.assignments = []
      if (!Array.isArray(existing.submissions)) existing.submissions = []
      if (!Array.isArray(existing.onlineClasses)) existing.onlineClasses = []
      if (!Array.isArray(existing.discounts)) existing.discounts = []
      if (!Array.isArray(existing.invoices)) existing.invoices = []
      if (!Array.isArray(existing.installmentPlans)) existing.installmentPlans = []
      backfillPasswords(existing)
      const merged = {
        ...seeded,
        ...existing,
        settings: {
          ...seeded.settings,
          ...existing.settings,
          appearance: { ...seeded.settings.appearance, ...(existing.settings?.appearance || {}) },
          libraryIncidentsSeen: existing.settings?.libraryIncidentsSeen ?? 0,
          finance: existing.settings?.finance ?? seeded.settings.finance,
          permissions: existing.settings?.permissions ?? seeded.settings.permissions,
          currentSession: existing.settings?.currentSession ?? null,
        },
      }
      set({ ...merged, initialized: true })
      storageService.save(merged as AppData)
    } else {
      const seeded = createSeedData()
      storageService.save(seeded)
      set({ ...seeded, initialized: true })
    }
  },
  persist: () => {
    const s = get()
    const data: AppData = {
      tenants: s.tenants,
      students: s.students, teachers: s.teachers, admins: s.admins, staff: s.staff, departments: s.departments, programs: s.programs, courses: s.courses,
      enrollments: s.enrollments, attendance: s.attendance, examinations: s.examinations, grades: s.grades, timetables: s.timetables,
      classrooms: s.classrooms, fees: s.fees, payments: s.payments, announcements: s.announcements, notifications: s.notifications,
      books: s.books, borrowRecords: s.borrowRecords,
      admissions: s.admissions, studentDocuments: s.studentDocuments, transfers: s.transfers,
      staffQualifications: s.staffQualifications, staffAttendance: s.staffAttendance,
      parents: s.parents,
      messages: s.messages, messageThreads: s.messageThreads,
      vehicles: s.vehicles, drivers: s.drivers, transportRoutes: s.transportRoutes, transportSchedules: s.transportSchedules, transportAssignments: s.transportAssignments,
      materials: s.materials, assignments: s.assignments, submissions: s.submissions, onlineClasses: s.onlineClasses, discounts: s.discounts, invoices: s.invoices, installmentPlans: s.installmentPlans,
      questions: s.questions, examSubmissions: s.examSubmissions,
      settings: s.settings,
    }
    storageService.save(data)
  },
  add: (key, item) => {
    set((s) => ({ ...s, [key]: [item, ...(s[key] as any[])] } as any))
    get().persist()
  },
  update: (key, id, patch) => {
    set((s) => ({ ...s, [key]: (s[key] as any[]).map((it: any) => it.id === id ? { ...it, ...patch, updatedAt: nowIso() } : it) } as any))
    get().persist()
  },
  remove: (key, id) => {
    set((s) => ({ ...s, [key]: (s[key] as any[]).filter((it: any) => it.id !== id) } as any))
    get().persist()
  },
  updateSettings: (patch) => {
    set((s) => ({ settings: { ...s.settings, ...patch } }))
    get().persist()
  },
  login: (session: CurrentSession) => {
    set((s) => ({ settings: { ...s.settings, currentSession: session } }))
    get().persist()
  },
  logout: () => {
    set((s) => ({ settings: { ...s.settings, currentSession: null } }))
    get().persist()
  },
  resetDemo: () => {
    const seeded = createSeedData()
    storageService.save(seeded)
    set({ ...seeded, initialized: true })
  },
  clearAll: () => {
    const empty = createSeedData()
    const cleared: AppData = {
      ...empty,
      tenants: [],
      students: [], teachers: [], admins: [], staff: [], departments: [], programs: [], courses: [],
      enrollments: [], attendance: [], examinations: [], grades: [], timetables: [], classrooms: [],
      fees: [], payments: [], announcements: [], notifications: [],
      books: [], borrowRecords: [], materials: [], assignments: [], submissions: [], onlineClasses: [], discounts: [], invoices: [], installmentPlans: [],
      admissions: [], studentDocuments: [], transfers: [], staffQualifications: [], staffAttendance: [], parents: [],
      messages: [], messageThreads: [],
      vehicles: [], drivers: [], transportRoutes: [], transportSchedules: [], transportAssignments: [],
    }
    storageService.save(cleared)
    set({ ...cleared, initialized: true })
  },
  importData: (json: string) => {
    const data = storageService.import(json)
    backfillPasswords(data)
    storageService.save(data)
    set({ ...data, initialized: true })
  },
  markAllNotificationsRead: () => {
    set((s) => ({ notifications: s.notifications.map(n => ({ ...n, read: true })) }))
    get().persist()
  },
  markNotificationRead: (id) => {
    set((s) => ({ notifications: s.notifications.map(n => n.id === id ? { ...n, read: true } : n) }))
    get().persist()
  },
}))
