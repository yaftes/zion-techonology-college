import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { StudentsPage } from '@/features/students/StudentsPage'
import { StudentProfilePage } from '@/features/students/StudentProfilePage'
import { TeachersPage } from '@/features/teachers/TeachersPage'
import { TeacherProfilePage } from '@/features/teachers/TeacherProfilePage'
import { AdministratorsPage } from '@/features/administrators/AdministratorsPage'
import { DepartmentsPage } from '@/features/departments/DepartmentsPage'
import { ProgramsPage } from '@/features/programs/ProgramsPage'
import { CoursesPage } from '@/features/courses/CoursesPage'
import { EnrollmentsPage } from '@/features/enrollments/EnrollmentsPage'
import { AttendancePage } from '@/features/attendance/AttendancePage'
import { ExamsPage } from '@/features/examinations/ExamsPage'
import { TimetablePage } from '@/features/timetable/TimetablePage'
import { FinancePage } from '@/features/finance/FinancePage'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { AnnouncementsPage } from '@/features/announcements/AnnouncementsPage'
import { ClassroomsPage } from '@/features/classrooms/ClassroomsPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { LibraryPage } from '@/features/library/LibraryPage'
import { LMSPage } from '@/features/lms/LMSPage'
import { AssignmentsPage } from '@/features/assignments/AssignmentsPage'
import { OnlineClassesPage } from '@/features/online-classes/OnlineClassesPage'
import { RegistrarPage } from '@/features/registrar/RegistrarPage'
import { HRPage } from '@/features/hr/HRPage'
import { ParentPage } from '@/features/parent/ParentPage'
import { ChatbotPage } from '@/features/chatbot/ChatbotPage'
import { MessagingPage } from '@/features/messaging/MessagingPage'
import { TransportPage } from '@/features/transport/TransportPage'
import { PlatformPage } from '@/features/platform/PlatformPage'
import PaymentsPage from '@/features/payments/PaymentsPage'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'students', element: <StudentsPage /> },
      { path: 'students/:id', element: <StudentProfilePage /> },
      { path: 'teachers', element: <TeachersPage /> },
      { path: 'teachers/:id', element: <TeacherProfilePage /> },
      { path: 'administrators', element: <AdministratorsPage /> },
      { path: 'departments', element: <DepartmentsPage /> },
      { path: 'programs', element: <ProgramsPage /> },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'enrollments', element: <EnrollmentsPage /> },
      { path: 'attendance', element: <AttendancePage /> },
      { path: 'exams', element: <ExamsPage /> },
      { path: 'timetable', element: <TimetablePage /> },
      { path: 'finance', element: <FinancePage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'announcements', element: <AnnouncementsPage /> },
      { path: 'classrooms', element: <ClassroomsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'library', element: <LibraryPage /> },
      { path: 'lms', element: <LMSPage /> },
      { path: 'assignments', element: <AssignmentsPage /> },
      { path: 'online-classes', element: <OnlineClassesPage /> },
      { path: 'registrar', element: <RegistrarPage /> },
      { path: 'hr', element: <HRPage /> },
      { path: 'parent', element: <ParentPage /> },
      { path: 'chatbot', element: <ChatbotPage /> },
      { path: 'messaging', element: <MessagingPage /> },
      { path: 'transport', element: <TransportPage /> },
      { path: 'platform', element: <PlatformPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
