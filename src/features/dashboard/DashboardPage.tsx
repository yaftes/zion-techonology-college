import { useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { GraduationCap, Users, BookOpen, Building2, CalendarCheck, Wallet, TrendingUp, Bell, ClipboardList, UserPlus, FileText, ArrowLeftRight, FileCheck2, ClipboardCheck, Briefcase, LibraryBig } from 'lucide-react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, Legend } from 'recharts'
import { Avatar } from '@/components/common/Avatar'
import { formatCurrency, formatDate, percent } from '@/lib/utils'
import { Badge, statusVariant } from '@/components/ui/badge'
import { toast } from 'sonner'

const COLORS = ['#2563eb', '#0f766e', '#d97706', '#7c3aed', '#dc2626', '#0891b2']

export function DashboardPage() {
  const { students, teachers, admins, courses, departments, programs, attendance, payments, announcements, enrollments, grades, examinations, timetables, classrooms, notifications, admissions, transfers, studentDocuments, fees, discounts, invoices, staffAttendance, parents, books, borrowRecords, settings } = useAppStore()

  const session = settings.currentSession
  const navigate = useNavigate()
  
  
  useEffect(() => {
    if (session?.role === 'Platform Admin') {
      navigate('/platform', { replace: true })
    }
  }, [session?.role, navigate])
  
  const isStudent = session?.role === 'Student'
  const isTeacher = session?.role === 'Teacher'
  const isRegistrar = session?.role === 'Registrar'
  const isHR = session?.role === 'Institution Administrator'
  const isParent = session?.role === 'Parent'
  const isLibrarian = session?.role === 'Librarian'
  const isAcademicDean = session?.role === 'Academic Dean'
  const isDepartmentHead = session?.role === 'Department Head'
  const isLogisticsManager = session?.role === 'Logistics Manager'
  const isFinanceAdmin = session?.role === 'Finance Administrator'

  const getDept = (id: string) => departments.find(d => d.id === id)?.name || '—'
  const getCourse = (id: string) => courses.find(c => c.id === id)
  const getStudentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }
  const getTeacher = (id: string) => { const t = teachers.find(x => x.id === id); return t ? `${t.firstName} ${t.lastName}` : '—' }
  const getRoom = (id: string) => classrooms.find(c => c.id === id)?.name || '—'

  const studentData = useMemo(() => {
    if (!isStudent || !session) return null
    const myEnrollments = enrollments.filter(e => e.studentId === session.userId && e.status !== 'Withdrawn')
    const myCourseIds = myEnrollments.map(e => e.courseId)
    const myCourses = courses.filter(c => myCourseIds.includes(c.id))
    const myAttendance = attendance.filter(a => a.studentId === session.userId)
    const attTotal = myAttendance.length || 1
    const attPresent = myAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length
    const attRate = percent(attPresent, attTotal)
    const myPayments = payments.filter(p => p.studentId === session.userId)
    const totalPaid = myPayments.filter(p => p.status === 'Paid' || p.status === 'Partial').reduce((s, p) => s + p.amount, 0)
    const stu = students.find(s => s.id === session.userId)
    const billedTotal = invoices.filter(i => i.studentId === session.userId).reduce((t, i) => t + i.netAmount + i.penaltyAmount, 0)
    const feeBase = fees.filter(f => !f.programId || f.programId === stu?.programId).reduce((t, f) => t + f.amount, 0)
    const feeDeduction = discounts.filter(d => d.studentId === session.userId && d.status === 'Active').reduce((t, d) => t + (d.isPercentage ? Math.round(feeBase * d.amount / 100) : d.amount), 0)
    const totalFees = billedTotal > 0 ? billedTotal : Math.max(0, feeBase - feeDeduction)
    const outstanding = Math.max(0, totalFees - totalPaid)
    const myGrades = grades.filter(g => g.studentId === session.userId)
    const myExamIds = examinations.filter(e => myCourseIds.includes(e.courseId)).map(e => e.id)
    const myUpcomingExams = examinations.filter(e => myCourseIds.includes(e.courseId) && e.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }) as 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'
    const myTodayClasses = timetables.filter(t => myCourseIds.includes(t.courseId) && t.day === today).sort((a, b) => a.startTime.localeCompare(b.startTime))
    const myResults = myGrades.map(g => {
      const exam = examinations.find(e => e.id === g.examId)
      const course = courses.find(c => c.id === g.courseId)
      const pct = exam ? Math.round((g.marks / exam.maxMarks) * 100) : 0
      return { examName: exam?.name || '—', courseName: course?.code || '—', marks: g.marks, max: exam?.maxMarks || 0, pct }
    }).sort((a, b) => b.pct - a.pct).slice(0, 5)
    const attendanceByDate = myAttendance.slice(-7).map(a => {
      const c = courses.find(x => x.id === a.courseId)
      return { date: a.date.slice(5), course: c?.code || '—', status: a.status }
    })
    const unreadNotifications = notifications.filter(n => !n.read && (!n.userId || n.userId === session.userId)).slice(0, 5)
    return { myEnrollments, myCourses, myAttendance, attRate, attPresent, attTotal, myPayments, totalPaid, totalFees, outstanding, myGrades, myUpcomingExams, myTodayClasses, myResults, attendanceByDate, unreadNotifications }
  }, [isStudent, session, enrollments, courses, attendance, payments, grades, examinations, timetables, notifications, students, fees, discounts, invoices])

  const teacherData = useMemo(() => {
    if (!isTeacher || !session) return null
    const myCourses = courses.filter(c => c.teacherId === session.userId)
    const myCourseIds = myCourses.map(c => c.id)
    const myStudentIds = [...new Set(enrollments.filter(e => myCourseIds.includes(e.courseId) && e.status !== 'Withdrawn').map(e => e.studentId))]
    const myStudents = students.filter(s => myStudentIds.includes(s.id))
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }) as 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'
    const myTodayClasses = timetables.filter(t => t.teacherId === session.userId && t.day === today).sort((a, b) => a.startTime.localeCompare(b.startTime))
    const myUpcomingExams = examinations.filter(e => myCourseIds.includes(e.courseId) && e.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
    const myRecentAttendance = attendance.filter(a => myCourseIds.includes(a.courseId))
    const totalAttendanceRecords = myRecentAttendance.length || 1
    const presentCount = myRecentAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length
    const overallAttRate = percent(presentCount, totalAttendanceRecords)
    const pendingGrades = examinations.filter(e => myCourseIds.includes(e.courseId) && e.status === 'Completed').filter(e => {
      const enrolled = enrollments.filter(en => en.courseId === e.courseId && en.status !== 'Withdrawn')
      const graded = grades.filter(g => g.examId === e.id)
      return graded.length < enrolled.length
    })
    return { myCourses, myStudents, myTodayClasses, myUpcomingExams, overallAttRate, pendingGrades }
  }, [isTeacher, session, courses, enrollments, students, timetables, examinations, attendance, grades])

  const adminStats = useMemo(() => {
    if (isStudent || isTeacher || isRegistrar || isHR || isParent || isLibrarian) return null
    const today = '2026-10-31'
    const todayAtt = attendance.filter(a => a.date === today)
    const present = todayAtt.filter(a => a.status === 'Present' || a.status === 'Late').length
    const attRate = todayAtt.length ? Math.round((present / todayAtt.length) * 100) : 0
    const totalCollected = payments.filter(p => p.status === 'Paid' || p.status === 'Partial').reduce((sum, p) => sum + p.amount, 0)
    const totalExpected = students.length * 22800
    const outstanding = Math.max(0, totalExpected - totalCollected)
    return { attRate, outstanding }
  }, [isStudent, attendance, payments, students])

  if (isTeacher && teacherData) {
    const { myCourses, myStudents, myTodayClasses, myUpcomingExams, overallAttRate, pendingGrades } = teacherData
    const teacher = teachers.find(t => t.id === session?.userId)
    const dept = departments.find(d => d.id === teacher?.departmentId)

    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${teacher?.firstName || 'Teacher'}`}
          description={`${teacher?.teacherId} · ${dept?.name || ''} · ${teacher?.specialization || ''}`}
          breadcrumbs={[{ label: 'Home' }, { label: 'Dashboard' }]}
        />

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="My Courses" value={myCourses.length} icon={BookOpen} tone="blue" onClick={() => navigate('/courses')} />
          <StatCard title="My Students" value={myStudents.length} icon={GraduationCap} tone="green" onClick={() => navigate('/students')} />
          <StatCard title="Attendance Rate" value={`${overallAttRate}%`} icon={CalendarCheck} tone={overallAttRate >= 75 ? 'green' : 'rose'} onClick={() => navigate('/attendance')} />
          <StatCard title="Pending Grades" value={pendingGrades.length} icon={TrendingUp} tone={pendingGrades.length > 0 ? 'amber' : 'green'} onClick={() => navigate('/exams')} />
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>My Courses</CardTitle>
              <CardDescription>Courses assigned to you this semester.</CardDescription>
            </CardHeader>
            <CardContent>
              {myCourses.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No courses assigned.</p>
              ) : (
                <div className="space-y-3">
                  {myCourses.map(c => {
                    const enrolled = enrollments.filter(e => e.courseId === c.id && e.status !== 'Withdrawn').length
                    return (
                      <div key={c.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div>
                          <p className="text-sm font-medium text-foreground">{c.name}</p>
                          <p className="text-xs text-muted-foreground">{c.code} · {c.creditHours} credits · {enrolled} students</p>
                        </div>
                        <Badge variant="info">{c.semester}</Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Today's Schedule</CardTitle>
              <CardDescription>Your classes scheduled for today.</CardDescription>
            </CardHeader>
            <CardContent>
              {myTodayClasses.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No classes today.</p>
              ) : (
                <div className="space-y-3">
                  {myTodayClasses.map(t => {
                    const c = getCourse(t.courseId)
                    return (
                      <div key={t.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div>
                          <p className="text-sm font-medium">{c?.name}</p>
                          <p className="text-xs text-muted-foreground">{c?.code} · {getRoom(t.classroomId)}</p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{t.startTime} - {t.endTime}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Examinations</CardTitle>
              <CardDescription>Scheduled exams for your courses.</CardDescription>
            </CardHeader>
            <CardContent>
              {myUpcomingExams.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No upcoming exams.</p>
              ) : (
                <div className="space-y-3">
                  {myUpcomingExams.map(e => {
                    const c = getCourse(e.courseId)
                    return (
                      <div key={e.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div>
                          <p className="text-sm font-medium">{e.name}</p>
                          <p className="text-xs text-muted-foreground">{c?.code} · Max {e.maxMarks} marks</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">{formatDate(e.date)}</p>
                          <Badge variant="info">{e.type}</Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pending Grades</CardTitle>
              <CardDescription>Completed exams that still have ungraded students.</CardDescription>
            </CardHeader>
            <CardContent>
              {pendingGrades.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">All exams are fully graded.</p>
              ) : (
                <div className="space-y-3">
                  {pendingGrades.map(e => {
                    const c = getCourse(e.courseId)
                    const enrolled = enrollments.filter(en => en.courseId === e.courseId && en.status !== 'Withdrawn').length
                    const graded = grades.filter(g => g.examId === e.id).length
                    return (
                      <div key={e.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div>
                          <p className="text-sm font-medium">{e.name}</p>
                          <p className="text-xs text-muted-foreground">{c?.code} · {graded}/{enrolled} graded</p>
                        </div>
                        <Badge variant="warning">Pending</Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>My Students</CardTitle>
              <CardDescription>Students enrolled in your courses.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {myStudents.slice(0, 6).map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium">{s.firstName} {s.lastName}</p>
                      <p className="text-xs text-muted-foreground">{s.studentId} · {getDept(s.departmentId)}</p>
                    </div>
                    <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                  </div>
                ))}
                {myStudents.length === 0 && <p className="text-sm text-muted-foreground">No students enrolled.</p>}
                {myStudents.length > 6 && <p className="text-xs text-muted-foreground text-center pt-2">+{myStudents.length - 6} more students</p>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Announcements</CardTitle>
              <CardDescription>Latest communications from the college.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {announcements.slice(0, 5).map(a => (
                  <div key={a.id} className="border-b border-border/60 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="info">{a.category}</Badge>
                      <span className="text-xs text-muted-foreground">{formatDate(a.publishDate)}</span>
                    </div>
                    <p className="text-sm font-medium text-foreground">{a.title}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (isStudent && studentData) {
    const { myCourses, attRate, attTotal, attPresent, totalPaid, totalFees, outstanding, myUpcomingExams, myTodayClasses, myResults, unreadNotifications } = studentData
    const student = students.find(s => s.id === session?.userId)

    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome, ${student?.firstName || 'Student'}`}
          description={`${student?.studentId} · ${getDept(student?.departmentId || '')} · ${student?.academicYear}`}
          breadcrumbs={[{ label: 'Home' }, { label: 'Dashboard' }]}
        />

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Enrolled Courses" value={myCourses.length} icon={BookOpen} tone="blue" onClick={() => navigate('/courses')} />
          <StatCard title="Attendance Rate" value={`${attRate}%`} icon={CalendarCheck} tone={attRate >= 75 ? 'green' : 'rose'} onClick={() => navigate('/attendance')} />
          <StatCard title="Outstanding Fees" value={formatCurrency(outstanding)} icon={Wallet} tone={outstanding > 0 ? 'rose' : 'green'} onClick={() => navigate('/finance')} />
          <StatCard title="Notifications" value={unreadNotifications.length} icon={Bell} tone="amber" onClick={() => toast.info('Check notifications in the top bar')} />
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>My Enrolled Courses</CardTitle>
              <CardDescription>Courses you are currently registered in.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {myCourses.length === 0 && <p className="text-sm text-muted-foreground">No enrolled courses.</p>}
                {myCourses.map(c => {
                  const teacher = teachers.find(t => t.id === c.teacherId)
                  return (
                    <div key={c.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium text-foreground">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{c.code} · {teacher ? `${teacher.firstName} ${teacher.lastName}` : 'Unassigned'}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="info">{c.semester}</Badge>
                        <p className="mt-1 text-xs text-muted-foreground">{c.creditHours} credits</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Attendance Summary</CardTitle>
              <CardDescription>Your attendance across all courses.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold text-foreground">{attRate}%</p>
                  <p className="text-sm text-muted-foreground">{attPresent} of {attTotal} sessions attended</p>
                </div>
                <div className={`rounded-full px-3 py-1 text-sm font-medium ${attRate >= 75 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                  {attRate >= 75 ? 'Good Standing' : 'Below Minimum'}
                </div>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${attRate}%` }} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                {[
                  ['Present/Late', attPresent, 'text-emerald-600'],
                  ['Absent/Excused', attTotal - attPresent, 'text-red-600'],
                ].map(([label, val, color]) => (
                  <div key={label as string} className="rounded-lg bg-muted/40 p-3">
                    <p className="text-muted-foreground text-xs">{label}</p>
                    <p className={`text-xl font-semibold ${color}`}>{val}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Today's Classes</CardTitle>
              <CardDescription>Your schedule for today.</CardDescription>
            </CardHeader>
            <CardContent>
              {myTodayClasses.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No classes scheduled for today.</p>
              ) : (
                <div className="space-y-3">
                  {myTodayClasses.map(t => {
                    const c = getCourse(t.courseId)
                    return (
                      <div key={t.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div>
                          <p className="text-sm font-medium">{c?.name}</p>
                          <p className="text-xs text-muted-foreground">{getTeacher(t.teacherId)} · {getRoom(t.classroomId)}</p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{t.startTime} - {t.endTime}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upcoming Examinations</CardTitle>
              <CardDescription>Scheduled exams for your enrolled courses.</CardDescription>
            </CardHeader>
            <CardContent>
              {myUpcomingExams.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No upcoming exams.</p>
              ) : (
                <div className="space-y-3">
                  {myUpcomingExams.map(e => {
                    const c = getCourse(e.courseId)
                    return (
                      <div key={e.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div>
                          <p className="text-sm font-medium">{e.name}</p>
                          <p className="text-xs text-muted-foreground">{c?.code} · Max {e.maxMarks} marks</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">{formatDate(e.date)}</p>
                          <Badge variant="info">{e.type}</Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>My Exam Results</CardTitle>
              <CardDescription>Latest graded examination results.</CardDescription>
            </CardHeader>
            <CardContent>
              {myResults.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No results recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {myResults.map((r, i) => (
                    <div key={i} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium">{r.examName}</p>
                        <p className="text-xs text-muted-foreground">{r.courseName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">{r.marks}/{r.max}</p>
                        <Badge variant={r.pct >= 50 ? 'success' : 'danger'}>{r.pct}%</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>Your fee payments and outstanding balance.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4 grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground">Total Fees</p>
                  <p className="text-sm font-semibold">{formatCurrency(totalFees)}</p>
                </div>
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 p-3">
                  <p className="text-xs text-muted-foreground">Paid</p>
                  <p className="text-sm font-semibold text-emerald-600">{formatCurrency(totalPaid)}</p>
                </div>
                <div className={`rounded-lg p-3 ${outstanding > 0 ? 'bg-red-50 dark:bg-red-950/20' : 'bg-emerald-50 dark:bg-emerald-950/20'}`}>
                  <p className="text-xs text-muted-foreground">Balance</p>
                  <p className={`text-sm font-semibold ${outstanding > 0 ? 'text-red-600' : 'text-emerald-600'}`}>{formatCurrency(outstanding)}</p>
                </div>
              </div>
              <div className="space-y-2">
                {studentData.myPayments.slice(0, 4).map(p => (
                  <div key={p.id} className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0">
                    <div>
                      <p className="text-sm">{p.feeType}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(p.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatCurrency(p.amount)}</p>
                      <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                    </div>
                  </div>
                ))}
                {studentData.myPayments.length === 0 && <p className="text-sm text-muted-foreground text-center py-2">No payments recorded.</p>}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Your recent unread notifications.</CardDescription>
            </CardHeader>
            <CardContent>
              {unreadNotifications.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No unread notifications.</p>
              ) : (
                <div className="space-y-3">
                  {unreadNotifications.map(n => (
                    <div key={n.id} className="flex items-start gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <div className={`mt-0.5 h-2 w-2 rounded-full shrink-0 ${n.type === 'success' ? 'bg-emerald-500' : n.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                      <div>
                        <p className="text-sm font-medium">{n.title}</p>
                        <p className="text-xs text-muted-foreground">{n.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Announcements</CardTitle>
              <CardDescription>Latest communications from the college.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {announcements.slice(0, 4).map(a => (
                  <div key={a.id} className="border-b border-border/60 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="info">{a.category}</Badge>
                      <span className="text-xs text-muted-foreground">{formatDate(a.publishDate)}</span>
                    </div>
                    <p className="text-sm font-medium text-foreground">{a.title}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const registrarData = useMemo(() => {
    if (!isRegistrar) return null
    const latestEnrollment = students.reduce((m, s) => (s.enrollmentDate > m ? s.enrollmentDate : m), '0000-00-00')
    const cutoff = new Date(new Date(latestEnrollment).getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    const recentStudents = students.filter(s => s.enrollmentDate >= cutoff).sort((a, b) => (a.enrollmentDate < b.enrollmentDate ? 1 : -1))
    const pendingAdmissions = admissions.filter(a => a.status === 'Pending' || a.status === 'Under Review')
    const activeEnrollments = enrollments.filter(e => e.status === 'Active')
    const progName = (id: string) => programs.find(p => p.id === id)?.name || '—'
    const activities = [
      ...admissions.map(a => ({ at: a.createdAt, date: a.appliedDate, kind: 'application', title: `${a.firstName} ${a.lastName} applied for admission`, detail: `${progName(a.programId)} · ${a.status}` })),
      ...admissions.filter(a => a.status === 'Accepted').map(a => ({ at: a.updatedAt, date: a.updatedAt.slice(0, 10), kind: 'accepted', title: `${a.firstName} ${a.lastName} admitted`, detail: 'Registered with a generated student ID' })),
      ...students.map(s => ({ at: s.createdAt, date: s.enrollmentDate, kind: 'student', title: `${s.firstName} ${s.lastName} registered`, detail: `${s.studentId} · ${getDept(s.departmentId)}` })),
      ...transfers.map(t => ({ at: t.createdAt, date: t.date, kind: 'transfer', title: `${getStudentName(t.studentId)} transferred program`, detail: `${progName(t.fromProgramId)} → ${progName(t.toProgramId)}` })),
      ...studentDocuments.map(d => ({ at: d.createdAt, date: d.submittedDate || d.createdAt.slice(0, 10), kind: 'document', title: `Document recorded for ${getStudentName(d.studentId)}`, detail: `${d.type} · ${d.status}` })),
    ].sort((x, y) => (x.at < y.at ? 1 : x.at > y.at ? -1 : x.date < y.date ? 1 : -1)).slice(0, 8)
    return { recentStudents, pendingAdmissions, activeEnrollments, activities }
  }, [isRegistrar, students, admissions, enrollments, transfers, studentDocuments, programs, departments])

  const hrData = useMemo(() => {
    if (!isHR) return null

    const allStaff = [
      ...teachers.map(t => ({ id: t.id, type: 'Teacher' as const, name: `${t.firstName} ${t.lastName}`, deptId: t.departmentId, employmentDate: t.employmentDate, status: t.status, createdAt: t.createdAt })),
      ...admins.map(a => ({ id: a.id, type: 'Administrator' as const, name: a.fullName, deptId: a.departmentId, employmentDate: a.employmentDate, status: a.status, createdAt: a.createdAt })),
    ]

    const totalEmployees = allStaff.length
    const activeEmployees = allStaff.filter(s => s.status === 'Active').length
    const onLeave = allStaff.filter(s => s.status === 'On Leave').length
    const inactive = allStaff.filter(s => s.status === 'Inactive').length

const latestHire = allStaff.reduce((m, s) => (s.employmentDate > m ? s.employmentDate : m), '0000-00-00')
    const newCutoff = new Date(new Date(latestHire).getTime() - 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    const newEmployees = allStaff.filter(s => s.employmentDate >= newCutoff)

    const totalTeachers = teachers.length
    const activeTeachers = teachers.filter(t => t.status === 'Active').length

const deptBreakdown = departments.map(d => ({
      dept: d.name, teachers: teachers.filter(t => t.departmentId === d.id).length,
      active: teachers.filter(t => t.departmentId === d.id && t.status === 'Active').length,
    })).filter(r => r.teachers > 0).sort((a, b) => b.teachers - a.teachers)

const teacherAttendance = staffAttendance.filter(a => a.staffType === 'Teacher')
    const latestAttDate = teacherAttendance.reduce((m, a) => (a.date > m ? a.date : m), '')
    const latestDateRecords = teacherAttendance.filter(a => a.date === latestAttDate)
    const attPresent = latestDateRecords.filter(a => a.status === 'Present' || a.status === 'Late').length
    const attAbsent = latestDateRecords.filter(a => a.status === 'Absent').length
    const attLeave = latestDateRecords.filter(a => a.status === 'Leave').length
    const attRate = latestDateRecords.length ? percent(attPresent, latestDateRecords.length) : 0

const dates = [...new Set(teacherAttendance.map(a => a.date))].sort().slice(-7)
    const attendanceTrend = dates.map(date => {
      const recs = teacherAttendance.filter(a => a.date === date)
      const present = recs.filter(a => a.status === 'Present' || a.status === 'Late').length
      return { date: date.slice(5), rate: recs.length ? percent(present, recs.length) : 0, present, total: recs.length }
    })

const recentHires = [...allStaff].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 6)

    return { allStaff, totalEmployees, activeEmployees, onLeave, inactive, newEmployees, totalTeachers, activeTeachers, deptBreakdown, latestAttDate, attPresent, attAbsent, attLeave, attRate, latestDateRecords, attendanceTrend, recentHires }
  }, [isHR, teachers, admins, departments, staffAttendance])

  if (isHR && hrData) {    const { totalEmployees, activeEmployees, onLeave, newEmployees, totalTeachers, activeTeachers, deptBreakdown, latestAttDate, attPresent, attAbsent, attLeave, attRate, attendanceTrend, recentHires } = hrData

    return (
      <div className="space-y-6">
        <PageHeader
          title="HR Dashboard"
          description="Employee overview, teacher statistics, department staffing, and teacher attendance."
          breadcrumbs={[{ label: 'Home' }, { label: 'HR Dashboard' }]}
          action={<Button onClick={() => navigate('/hr')}><Users size={16} />Open HR Office</Button>}
        />

        {}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Employees" value={totalEmployees} icon={Users} tone="blue" onClick={() => navigate('/hr')} />
          <StatCard title="Active Employees" value={activeEmployees} icon={Users} tone="green" onClick={() => navigate('/hr')} />
          <StatCard title="On Leave" value={onLeave} icon={CalendarCheck} tone="amber" onClick={() => navigate('/hr')} />
          <StatCard title="New Employees (12 mo.)" value={newEmployees.length} icon={UserPlus} tone="violet" onClick={() => navigate('/hr')} />
        </div>

        {}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard title="Total Teachers" value={totalTeachers} icon={GraduationCap} tone="blue" onClick={() => navigate('/teachers')} />
          <StatCard title="Active Teachers" value={activeTeachers} icon={GraduationCap} tone="green" onClick={() => navigate('/teachers')} />
          <StatCard title="Departments with Teachers" value={deptBreakdown.length} icon={Building2} tone="violet" onClick={() => navigate('/departments')} />
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          {}
          <Card>
            <CardHeader>
              <CardTitle>Teacher Attendance</CardTitle>
              <CardDescription>{latestAttDate ? `Latest recorded: ${formatDate(latestAttDate)}` : 'No attendance recorded yet'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {latestAttDate ? (
                <>
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 p-3 text-center">
                      <p className="text-xs text-muted-foreground">Present / Late</p>
                      <p className="text-2xl font-semibold text-emerald-600">{attPresent}</p>
                    </div>
                    <div className="rounded-lg bg-red-50 dark:bg-red-950/20 p-3 text-center">
                      <p className="text-xs text-muted-foreground">Absent</p>
                      <p className="text-2xl font-semibold text-red-600">{attAbsent}</p>
                    </div>
                    <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 p-3 text-center">
                      <p className="text-xs text-muted-foreground">On Leave</p>
                      <p className="text-2xl font-semibold text-amber-600">{attLeave}</p>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Attendance rate</span><span className="font-medium text-foreground">{attRate}%</span></div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${attRate}%` }} />
                    </div>
                  </div>
                  {attendanceTrend.length > 1 && (
                    <div className="h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={attendanceTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(v) => `${Number(v)}%`} />
                          <Area type="monotone" dataKey="rate" stroke="#10b981" fill="#10b981" fillOpacity={0.15} name="Attendance %" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  No staff attendance recorded yet. Use <button onClick={() => navigate('/hr')} className="text-blue-600 underline">HR &amp; Staff → Staff Attendance</button> to start.
                </div>
              )}
            </CardContent>
          </Card>

          {}
          <Card>
            <CardHeader>
              <CardTitle>Active Teachers per Department</CardTitle>
              <CardDescription>Current teacher headcount across active departments.</CardDescription>
            </CardHeader>
            <CardContent>
              {deptBreakdown.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No departments with teachers yet.</p>
              ) : (
                <div className="space-y-3">
                  {deptBreakdown.map(d => (
                    <div key={d.dept}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="font-medium truncate pr-2">{d.dept}</span>
                        <span className="text-muted-foreground shrink-0">{d.active} / {d.teachers}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${d.teachers ? percent(d.active, d.teachers) : 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          {}
          <Card>
            <CardHeader>
              <CardTitle>Recent Staff</CardTitle>
              <CardDescription>Latest registered teachers and administrators.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentHires.map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.type} · {getDept(s.deptId || '')} · hired {formatDate(s.employmentDate)}</p>
                    </div>
                    <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                  </div>
                ))}
                {recentHires.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No staff registered yet.</p>}
              </div>
            </CardContent>
          </Card>

          {}
          <Card>
            <CardHeader>
              <CardTitle>New Employees (last 12 months)</CardTitle>
              <CardDescription>Staff hired within the past 12 months.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {newEmployees.slice(0, 6).map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.type} · {getDept(s.deptId || '')} · {formatDate(s.employmentDate)}</p>
                    </div>
                    <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                  </div>
                ))}
                {newEmployees.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No new hires in the last 12 months.</p>}
                {newEmployees.length > 6 && <p className="pt-2 text-center text-xs text-muted-foreground">+{newEmployees.length - 6} more</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }
  if (isRegistrar && registrarData) {
    const { recentStudents, pendingAdmissions, activeEnrollments, activities } = registrarData
    const activityIcons: Record<string, { icon: typeof UserPlus; className: string }> = {
      application: { icon: FileText, className: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300' },
      accepted: { icon: UserPlus, className: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300' },
      student: { icon: GraduationCap, className: 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300' },
      transfer: { icon: ArrowLeftRight, className: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300' },
      document: { icon: FileCheck2, className: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/40 dark:text-cyan-300' },
    }

    return (
      <div className="space-y-6">
        <PageHeader
          title="Registrar Dashboard"
          description="Student registration, admissions, class assignment, transfers, and document activity."
          breadcrumbs={[{ label: 'Home' }, { label: 'Registrar Dashboard' }]}
          action={<Button onClick={() => navigate('/registrar')}><ClipboardList size={16} />Open Registrar Office</Button>}
        />

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Students" value={students.length} icon={GraduationCap} tone="blue" onClick={() => navigate('/students')} />
          <StatCard title="Recently Added Students" value={recentStudents.length} icon={UserPlus} tone="green" onClick={() => navigate('/students')} />
          <StatCard title="Pending Admissions" value={pendingAdmissions.length} icon={FileText} tone={pendingAdmissions.length > 0 ? 'amber' : 'green'} onClick={() => navigate('/registrar')} />
          <StatCard title="Active Enrollments" value={activeEnrollments.length} icon={ClipboardCheck} tone="violet" onClick={() => navigate('/enrollments')} />
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Students</CardTitle>
              <CardDescription>Latest student registrations by enrollment date.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentStudents.slice(0, 6).map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-medium">{s.firstName} {s.lastName}</p>
                      <p className="text-xs text-muted-foreground">{s.studentId} · {getDept(s.departmentId)} · enrolled {formatDate(s.enrollmentDate)}</p>
                    </div>
                    <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                  </div>
                ))}
                {recentStudents.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No recent student registrations.</p>}
                {recentStudents.length > 6 && <p className="pt-2 text-center text-xs text-muted-foreground">+{recentStudents.length - 6} more recent registrations</p>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activities</CardTitle>
              <CardDescription>Latest admissions, registrations, transfers, and document activity.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {activities.map((a, i) => {
                  const meta = activityIcons[a.kind] || activityIcons.student
                  const Icon = meta.icon
                  return (
                    <div key={i} className="flex items-start gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <span className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.className}`}><Icon size={15} /></span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{a.title}</p>
                        <p className="text-xs text-muted-foreground">{a.detail}</p>
                      </div>
                      <span className="ml-auto whitespace-nowrap text-xs text-muted-foreground">{formatDate(a.date)}</span>
                    </div>
                  )
                })}
                {activities.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No registrar activity recorded yet.</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

if (isLibrarian) {
    const totalBooks = books.reduce((s, b) => s + b.totalCopies, 0)
    const totalAvailable = books.reduce((s, b) => s + b.availableCopies, 0)
    const totalBorrowed = borrowRecords.filter(r => r.status === 'Borrowed').length
    const totalOverdue = borrowRecords.filter(r => r.status === 'Overdue').length
    const totalLost = borrowRecords.filter(r => r.status === 'Lost').length
    const totalDamaged = borrowRecords.filter(r => r.status === 'Damaged').length
    const totalFines = borrowRecords.reduce((s, r) => s + (r.fine || 0), 0)
    const getBookTitle = (id: string) => books.find(b => b.id === id)?.title || 'Unknown'
    const getSName = (id: string) => { const s = students.find(x => x.id === id); return s ? s.firstName + ' ' + s.lastName : 'Unknown' }
    const getSCode = (id: string) => students.find(x => x.id === id)?.studentId || 'N/A'
    const nowMs = Date.now()
    const syncedForDash = borrowRecords.map(r => {
      if (r.status === 'Returned' || r.status === 'Lost' || r.status === 'Damaged') return r
      const due = new Date(r.dueDate).getTime()
      const isOverdue = nowMs > due
      const days = isOverdue ? Math.floor((nowMs - due) / (1000 * 60 * 60 * 24)) : 0
      return { ...r, status: isOverdue ? 'Overdue' as const : 'Borrowed' as const, fine: days * 5 }
    })
    const overdueRecords = syncedForDash.filter(r => r.status === 'Overdue').sort((a, b) => a.dueDate < b.dueDate ? -1 : 1).slice(0, 6)
    const recentReturns = syncedForDash.filter(r => r.status === 'Returned').sort((a, b) => (a.returnDate || '') < (b.returnDate || '') ? 1 : -1).slice(0, 5)
    const recentBorrows = syncedForDash.filter(r => r.status === 'Borrowed' || r.status === 'Overdue').sort((a, b) => a.borrowDate < b.borrowDate ? 1 : -1).slice(0, 5)
    const incidents = syncedForDash.filter(r => r.status === 'Lost' || r.status === 'Damaged').sort((a, b) => (a.returnDate || '') < (b.returnDate || '') ? 1 : -1).slice(0, 5)
    const availabilityRate = totalBooks > 0 ? Math.round((totalAvailable / totalBooks) * 100) : 0
    const categoryBreakdown = [...new Set(books.map(b => b.category))].map(cat => ({
      cat, available: books.filter(b => b.category === cat).reduce((s, b) => s + b.availableCopies, 0),
      total: books.filter(b => b.category === cat).reduce((s, b) => s + b.totalCopies, 0),
    })).sort((a, b) => b.total - a.total)
    return (
      <div className='space-y-6'>
        <PageHeader title='Librarian Dashboard' description='Library overview, borrow activity, overdue tracking, and incident reports.' breadcrumbs={[{ label: 'Home' }, { label: 'Library Dashboard' }]} action={<Button onClick={() => navigate('/library')}><BookOpen size={16} />Open Library</Button>} />
        <div className='grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'>
          <StatCard title='Total Book Copies' value={totalBooks} icon={BookOpen} tone='blue' onClick={() => navigate('/library')} />
          <StatCard title='Available Now' value={totalAvailable} icon={BookOpen} tone='green' onClick={() => navigate('/library')} />
          <StatCard title='Currently Borrowed' value={totalBorrowed} icon={TrendingUp} tone='amber' onClick={() => navigate('/library')} />
          <StatCard title='Overdue' value={totalOverdue} icon={Bell} tone='rose' onClick={() => navigate('/library')} />
        </div>
        <div className='grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'>
          <StatCard title='Lost Books' value={totalLost} icon={Bell} tone='rose' onClick={() => navigate('/library')} />
          <StatCard title='Damaged Books' value={totalDamaged} icon={Bell} tone='amber' onClick={() => navigate('/library')} />
          <StatCard title='Total Fines (ETB)' value={totalFines} icon={Wallet} tone='violet' onClick={() => navigate('/library')} />
          <StatCard title='Availability Rate' value={availabilityRate + '%'} icon={TrendingUp} tone={availabilityRate >= 70 ? 'green' : 'rose'} onClick={() => navigate('/library')} />
        </div>
        <div className='grid gap-4 grid-cols-1 lg:grid-cols-2'>
          <Card>
            <CardHeader><CardTitle>Overdue Books</CardTitle><CardDescription>Books past their due date — oldest first.</CardDescription></CardHeader>
            <CardContent>
              {overdueRecords.length === 0 ? <p className='py-6 text-center text-sm text-muted-foreground'>No overdue books.</p> : (
                <div className='space-y-3'>
                  {overdueRecords.map(r => (
                    <div key={r.id} className='flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0'>
                      <div><p className='text-sm font-medium'>{getBookTitle(r.bookId)}</p><p className='text-xs text-muted-foreground'>{getSName(r.studentId)} · {getSCode(r.studentId)}</p><p className='text-xs text-red-600'>Due: {formatDate(r.dueDate)} · Fine: ETB {r.fine}</p></div>
                      <Badge variant='danger'>Overdue</Badge>
                    </div>
                  ))}
                  {totalOverdue > 6 && <p className='pt-1 text-center text-xs text-muted-foreground'>+{totalOverdue - 6} more overdue</p>}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recent Borrow Activity</CardTitle><CardDescription>Latest books issued to students.</CardDescription></CardHeader>
            <CardContent>
              {recentBorrows.length === 0 ? <p className='py-6 text-center text-sm text-muted-foreground'>No active borrows.</p> : (
                <div className='space-y-3'>
                  {recentBorrows.map(r => (
                    <div key={r.id} className='flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0'>
                      <div><p className='text-sm font-medium'>{getBookTitle(r.bookId)}</p><p className='text-xs text-muted-foreground'>{getSName(r.studentId)} · borrowed {formatDate(r.borrowDate)}</p><p className='text-xs text-muted-foreground'>Due: {formatDate(r.dueDate)}</p></div>
                      <Badge variant={r.status === 'Overdue' ? 'danger' : 'warning'}>{r.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recent Returns</CardTitle><CardDescription>Books returned recently.</CardDescription></CardHeader>
            <CardContent>
              {recentReturns.length === 0 ? <p className='py-6 text-center text-sm text-muted-foreground'>No recent returns.</p> : (
                <div className='space-y-3'>
                  {recentReturns.map(r => (
                    <div key={r.id} className='flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0'>
                      <div><p className='text-sm font-medium'>{getBookTitle(r.bookId)}</p><p className='text-xs text-muted-foreground'>{getSName(r.studentId)} · returned {formatDate(r.returnDate)}</p>{r.fine > 0 && <p className='text-xs text-amber-600'>Fine: ETB {r.fine}</p>}</div>
                      <Badge variant='success'>Returned</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Lost &amp; Damaged Incidents</CardTitle><CardDescription>Books reported lost or damaged.</CardDescription></CardHeader>
            <CardContent>
              {incidents.length === 0 ? <p className='py-6 text-center text-sm text-muted-foreground'>No incidents recorded.</p> : (
                <div className='space-y-3'>
                  {incidents.map(r => (
                    <div key={r.id} className='flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0'>
                      <div><p className='text-sm font-medium'>{getBookTitle(r.bookId)}</p><p className='text-xs text-muted-foreground'>{getSName(r.studentId)} · reported {formatDate(r.returnDate)}</p><p className='text-xs text-red-600'>Fine: ETB {r.fine}</p></div>
                      <Badge variant={r.status === 'Lost' ? 'danger' : 'warning'}>{r.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader><CardTitle>Book Availability by Category</CardTitle><CardDescription>Available vs total copies per category.</CardDescription></CardHeader>
          <CardContent className='space-y-3'>
            {categoryBreakdown.map(c => (
              <div key={c.cat}>
                <div className='flex justify-between text-sm mb-1'><span className='font-medium'>{c.cat}</span><span className='text-muted-foreground'>{c.available} / {c.total} available</span></div>
                <div className='h-2 overflow-hidden rounded-full bg-muted'><div className='h-full rounded-full bg-blue-500 transition-all' style={{ width: (c.total > 0 ? Math.round((c.available / c.total) * 100) : 0) + '%' }} /></div>
              </div>
            ))}
            {categoryBreakdown.length === 0 && <p className='py-4 text-center text-sm text-muted-foreground'>No books in catalog.</p>}
          </CardContent>
        </Card>
      </div>
    )
  }

if (isLibrarian) {
    const totalBooks = books.reduce((s, b) => s + b.totalCopies, 0)
    const totalAvailable = books.reduce((s, b) => s + b.availableCopies, 0)
    const totalBorrowed = borrowRecords.filter(r => r.status === 'Borrowed').length
    const totalOverdue = borrowRecords.filter(r => r.status === 'Overdue').length
    const totalLost = borrowRecords.filter(r => r.status === 'Lost').length
    const totalDamaged = borrowRecords.filter(r => r.status === 'Damaged').length
    const totalFines = borrowRecords.reduce((s, r) => s + (r.fine || 0), 0)
    const getBookTitle = (id: string) => books.find(b => b.id === id)?.title || '—'
    const getSName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }
    const getSCode = (id: string) => students.find(x => x.id === id)?.studentId || '—'

    const now = Date.now()
    const syncedForDash = borrowRecords.map(r => {
      if (r.status === 'Returned' || r.status === 'Lost' || r.status === 'Damaged') return r
      const due = new Date(r.dueDate).getTime()
      const overdue = now > due
      const days = overdue ? Math.floor((now - due) / (1000 * 60 * 60 * 24)) : 0
      return { ...r, status: overdue ? 'Overdue' as const : 'Borrowed' as const, fine: days * 5 }
    })

    const overdueRecords = syncedForDash.filter(r => r.status === 'Overdue').sort((a, b) => a.dueDate < b.dueDate ? -1 : 1).slice(0, 6)
    const recentReturns = syncedForDash.filter(r => r.status === 'Returned').sort((a, b) => (a.returnDate || '') < (b.returnDate || '') ? 1 : -1).slice(0, 5)
    const recentBorrows = syncedForDash.filter(r => r.status === 'Borrowed' || r.status === 'Overdue').sort((a, b) => a.borrowDate < b.borrowDate ? 1 : -1).slice(0, 5)
    const incidents = syncedForDash.filter(r => r.status === 'Lost' || r.status === 'Damaged').sort((a, b) => (a.returnDate || '') < (b.returnDate || '') ? 1 : -1).slice(0, 5)
    const availabilityRate = totalBooks > 0 ? Math.round((totalAvailable / totalBooks) * 100) : 0
    const categoryBreakdown = [...new Set(books.map(b => b.category))].map(cat => ({
      cat, available: books.filter(b => b.category === cat).reduce((s, b) => s + b.availableCopies, 0),
      total: books.filter(b => b.category === cat).reduce((s, b) => s + b.totalCopies, 0),
    })).sort((a, b) => b.total - a.total)

    return (
      <div className="space-y-6">
        <PageHeader
          title="Librarian Dashboard"
          description="Library overview, borrow activity, overdue tracking, and incident reports."
          breadcrumbs={[{ label: 'Home' }, { label: 'Library Dashboard' }]}
          action={<Button onClick={() => navigate('/library')}><BookOpen size={16} />Open Library</Button>}
        />

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Books (copies)" value={totalBooks} icon={BookOpen} tone="blue" onClick={() => navigate('/library')} />
          <StatCard title="Available Now" value={totalAvailable} icon={BookOpen} tone="green" onClick={() => navigate('/library')} />
          <StatCard title="Currently Borrowed" value={totalBorrowed} icon={TrendingUp} tone="amber" onClick={() => navigate('/library')} />
          <StatCard title="Overdue" value={totalOverdue} icon={Bell} tone="rose" onClick={() => navigate('/library')} />
        </div>

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Lost Books" value={totalLost} icon={Bell} tone="rose" onClick={() => navigate('/library')} />
          <StatCard title="Damaged Books" value={totalDamaged} icon={Bell} tone="amber" onClick={() => navigate('/library')} />
          <StatCard title="Total Fines (ETB)" value={totalFines} icon={Wallet} tone="violet" onClick={() => navigate('/library')} />
          <StatCard title="Availability Rate" value={`${availabilityRate}%`} icon={TrendingUp} tone={availabilityRate >= 70 ? 'green' : 'rose'} onClick={() => navigate('/library')} />
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Overdue Books</CardTitle><CardDescription>Books past their due date — oldest first.</CardDescription></CardHeader>
            <CardContent>
              {overdueRecords.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No overdue books.</p> : (
                <div className="space-y-3">
                  {overdueRecords.map(r => (
                    <div key={r.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium">{getBookTitle(r.bookId)}</p>
                        <p className="text-xs text-muted-foreground">{getSName(r.studentId)} · {getSCode(r.studentId)}</p>
                        <p className="text-xs text-red-600">Due: {formatDate(r.dueDate)} · Fine: ETB {r.fine}</p>
                      </div>
                      <Badge variant="danger">Overdue</Badge>
                    </div>
                  ))}
                  {totalOverdue > 6 && <p className="pt-1 text-center text-xs text-muted-foreground">+{totalOverdue - 6} more overdue</p>}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Recent Borrow Activity</CardTitle><CardDescription>Latest books issued to students.</CardDescription></CardHeader>
            <CardContent>
              {recentBorrows.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No active borrows.</p> : (
                <div className="space-y-3">
                  {recentBorrows.map(r => (
                    <div key={r.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium">{getBookTitle(r.bookId)}</p>
                        <p className="text-xs text-muted-foreground">{getSName(r.studentId)} · borrowed {formatDate(r.borrowDate)}</p>
                        <p className="text-xs text-muted-foreground">Due: {formatDate(r.dueDate)}</p>
                      </div>
                      <Badge variant={r.status === 'Overdue' ? 'danger' : 'warning'}>{r.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Recent Returns</CardTitle><CardDescription>Books returned recently.</CardDescription></CardHeader>
            <CardContent>
              {recentReturns.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No recent returns.</p> : (
                <div className="space-y-3">
                  {recentReturns.map(r => (
                    <div key={r.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium">{getBookTitle(r.bookId)}</p>
                        <p className="text-xs text-muted-foreground">{getSName(r.studentId)} · returned {formatDate(r.returnDate)}</p>
                        {r.fine > 0 && <p className="text-xs text-amber-600">Fine collected: ETB {r.fine}</p>}
                      </div>
                      <Badge variant="success">Returned</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Lost & Damaged Incidents</CardTitle><CardDescription>Recent books reported lost or damaged.</CardDescription></CardHeader>
            <CardContent>
              {incidents.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No incidents recorded.</p> : (
                <div className="space-y-3">
                  {incidents.map(r => (
                    <div key={r.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium">{getBookTitle(r.bookId)}</p>
                        <p className="text-xs text-muted-foreground">{getSName(r.studentId)} · reported {formatDate(r.returnDate)}</p>
                        <p className="text-xs text-red-600">Fine: ETB {r.fine}</p>
                      </div>
                      <Badge variant={r.status === 'Lost' ? 'danger' : 'warning'}>{r.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Book Availability by Category</CardTitle><CardDescription>Available vs total copies per category.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {categoryBreakdown.map(c => (
              <div key={c.cat}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">{c.cat}</span>
                  <span className="text-muted-foreground">{c.available} / {c.total} available</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${c.total > 0 ? Math.round((c.available / c.total) * 100) : 0}%` }} />
                </div>
              </div>
            ))}
            {categoryBreakdown.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No books in catalog.</p>}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isParent) {
    const parent = parents.find(p => p.id === session?.userId)
    const linkedStudents = students.filter(s => parent?.studentIds.includes(s.id))
    const relevantAnnouncements = announcements.filter(a => a.audience === 'Everyone' || a.audience === 'Students').slice(0, 4)

    const childSummaries = linkedStudents.map(child => {
      const myEnrollments = enrollments.filter(e => e.studentId === child.id)
      const myCourseIds = myEnrollments.map(e => e.courseId)
      const myAttendance = attendance.filter(a => a.studentId === child.id)
      const attPresent = myAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length
      const attRate = percent(attPresent, myAttendance.length || 1)
      const myGrades = grades.filter(g => g.studentId === child.id)
      const myPayments = payments.filter(p => p.studentId === child.id)
      const totalPaid = myPayments.filter(p => p.status !== 'Pending').reduce((s, p) => s + p.amount, 0)
      const billed = invoices.filter(i => i.studentId === child.id).reduce((t, i) => t + i.netAmount + i.penaltyAmount, 0)
      const feeBase = fees.filter(f => !f.programId || f.programId === child.programId).reduce((t, f) => t + f.amount, 0)
      const feeDiscount = discounts.filter(d => d.studentId === child.id && d.status === 'Active').reduce((t, d) => t + (d.isPercentage ? Math.round(feeBase * d.amount / 100) : d.amount), 0)
      const totalBilled = billed > 0 ? billed : Math.max(0, feeBase - feeDiscount)
      const balance = Math.max(0, totalBilled - totalPaid)
      const myUpcomingExams = examinations.filter(e => myCourseIds.includes(e.courseId) && e.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
      const gpa = myGrades.length ? Math.min(4, Math.round((myGrades.reduce((s, g) => { const ex = examinations.find(e => e.id === g.examId); return s + (ex ? (g.marks / ex.maxMarks) * 100 : 0) }, 0) / myGrades.length / 25) * 100) / 100) : 0
      return { child, attRate, attPresent, totalSessions: myAttendance.length, balance, totalBilled, totalPaid, myUpcomingExams, gpa, enrolledCount: myCourseIds.length }
    })

    return (
      <div className="space-y-6">
        <PageHeader title="Parent Dashboard" description={parent ? `Welcome, ${parent.fullName}` : ''} breadcrumbs={[{ label: 'Home' }, { label: 'Dashboard' }]}
          action={<Button onClick={() => navigate('/parent')}><GraduationCap size={16} />View Full Portal</Button>} />

        {}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {childSummaries.map(({ child, attRate, totalSessions, balance, totalBilled, totalPaid, gpa, enrolledCount }) => (
            <Card key={child.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/parent')}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <Avatar name={`${child.firstName} ${child.lastName}`} src={child.photo} size={48} className="shrink-0" />
                  <div className="min-w-0"><p className="font-semibold truncate">{child.firstName} {child.lastName}</p><p className="text-xs text-muted-foreground">{child.studentId}</p><Badge variant={statusVariant(child.status)}>{child.status}</Badge></div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-muted/40 p-2"><p className="text-xs text-muted-foreground">Courses</p><p className="font-semibold">{enrolledCount}</p></div>
                  <div className={`rounded-lg p-2 ${attRate >= 75 ? 'bg-emerald-50 dark:bg-emerald-950/20' : 'bg-red-50 dark:bg-red-950/20'}`}><p className="text-xs text-muted-foreground">Attendance</p><p className={`font-semibold ${attRate >= 75 ? 'text-emerald-600' : 'text-red-600'}`}>{attRate}%</p></div>
                  <div className="rounded-lg bg-muted/40 p-2"><p className="text-xs text-muted-foreground">GPA</p><p className="font-semibold">{gpa.toFixed(2)}</p></div>
                  <div className={`rounded-lg p-2 ${balance > 0 ? 'bg-amber-50 dark:bg-amber-950/20' : 'bg-emerald-50 dark:bg-emerald-950/20'}`}><p className="text-xs text-muted-foreground">Balance</p><p className={`font-semibold ${balance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{formatCurrency(balance)}</p></div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1"><span>Attendance</span><span>{attRate}%</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${attRate >= 75 ? 'bg-emerald-500' : 'bg-red-500'}`} style={{ width: `${attRate}%` }} /></div>
                </div>
              </CardContent>
            </Card>
          ))}
          {childSummaries.length === 0 && <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No linked children found. Contact the registrar to link your children.</CardContent></Card>}
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          {}
          <Card>
            <CardHeader><CardTitle>Attendance Summaries</CardTitle><CardDescription>Attendance rate across all linked children.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              {childSummaries.map(({ child, attRate, attPresent, totalSessions }) => (
                <div key={child.id} className="space-y-1">
                  <div className="flex justify-between text-sm"><span className="font-medium">{child.firstName} {child.lastName}</span><span className="text-muted-foreground">{attPresent}/{totalSessions} · {attRate}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-all ${attRate >= 75 ? 'bg-emerald-500' : 'bg-red-500'}`} style={{ width: `${attRate}%` }} /></div>
                  {attRate < 75 && <p className="text-xs text-red-600">Below minimum 75% attendance</p>}
                </div>
              ))}
              {childSummaries.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No attendance data.</p>}
            </CardContent>
          </Card>

          {}
          <Card>
            <CardHeader><CardTitle>Academic Performance</CardTitle><CardDescription>Estimated GPA per child.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              {childSummaries.map(({ child, gpa }) => (
                <div key={child.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                  <div><p className="text-sm font-medium">{child.firstName} {child.lastName}</p><p className="text-xs text-muted-foreground">{child.studentId} · {departments.find(d => d.id === child.departmentId)?.name || '—'}</p></div>
                  <div className="text-right"><p className="text-lg font-semibold">{gpa.toFixed(2)}</p><p className="text-xs text-muted-foreground">/ 4.00</p></div>
                </div>
              ))}
              {childSummaries.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No grade data.</p>}
            </CardContent>
          </Card>

          {}
          <Card>
            <CardHeader><CardTitle>Payment Status</CardTitle><CardDescription>Fee balances for all linked children.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              {childSummaries.map(({ child, balance, totalBilled, totalPaid }) => (
                <div key={child.id} className="border-b border-border/60 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between mb-1"><p className="text-sm font-medium">{child.firstName} {child.lastName}</p><Badge variant={balance > 0 ? 'warning' : 'success'}>{balance > 0 ? 'Outstanding' : 'Paid'}</Badge></div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                    <div>Billed: <span className="font-medium text-foreground">{formatCurrency(totalBilled)}</span></div>
                    <div>Paid: <span className="font-medium text-emerald-600">{formatCurrency(totalPaid)}</span></div>
                    <div>Balance: <span className={`font-medium ${balance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{formatCurrency(balance)}</span></div>
                  </div>
                </div>
              ))}
              {childSummaries.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No payment data.</p>}
            </CardContent>
          </Card>

          {}
          <Card>
            <CardHeader><CardTitle>School Announcements</CardTitle><CardDescription>Latest from Zion Technology College.</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              {relevantAnnouncements.map(a => (
                <div key={a.id} className="border-b border-border/60 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 mb-1"><Badge variant="info">{a.category}</Badge><span className="text-xs text-muted-foreground">{formatDate(a.publishDate)}</span></div>
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>
                </div>
              ))}
              {relevantAnnouncements.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No announcements.</p>}
            </CardContent>
          </Card>
        </div>

        {}
        {childSummaries.some(c => c.myUpcomingExams.length > 0) && (
          <Card>
            <CardHeader><CardTitle>Upcoming Examinations</CardTitle><CardDescription>Scheduled exams for your children's courses.</CardDescription></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Child</th><th className="py-2 pr-4">Exam</th><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Type</th><th className="py-2">Date</th></tr></thead>
                  <tbody>
                    {childSummaries.flatMap(({ child, myUpcomingExams }) =>
                      myUpcomingExams.map(e => {
                        const c = courses.find(x => x.id === e.courseId)
                        return <tr key={`${child.id}-${e.id}`} className="border-b border-border/60"><td className="py-2.5 pr-4 font-medium">{child.firstName}</td><td className="py-2.5 pr-4">{e.name}</td><td className="py-2.5 pr-4">{c?.code} - {c?.name}</td><td className="py-2.5 pr-4"><Badge variant="info">{e.type}</Badge></td><td className="py-2.5">{formatDate(e.date)}</td></tr>
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  const enrollmentTrend = [
    { month: 'May', students: 18 }, { month: 'Jun', students: 26 }, { month: 'Jul', students: 31 },
    { month: 'Aug', students: 42 }, { month: 'Sep', students: 50 }, { month: 'Oct', students: 58 },
  ]
  const deptDistribution = departments.map(d => ({ name: d.code, value: students.filter(s => s.departmentId === d.id).length }))
  const attendanceOverview = useMemo(() => {
    const days = ['2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31']
    return days.map(d => {
      const rows = attendance.filter(a => a.date === d)
      return { day: formatDate(d).slice(0, 6), Present: rows.filter(r => r.status === 'Present').length, Absent: rows.filter(r => r.status === 'Absent').length, Late: rows.filter(r => r.status === 'Late').length }
    })
  }, [attendance])
  const performanceByDept = useMemo(() => departments.map(d => {
    const deptCourseIds = courses.filter(c => c.departmentId === d.id).map(c => c.id)
    const deptExamIds = examinations.filter(e => deptCourseIds.includes(e.courseId)).map(e => e.id)
    const deptGrades = grades.filter(g => deptExamIds.includes(g.examId))
    const avg = deptGrades.length ? Math.round(deptGrades.reduce((s, g) => { const exam = examinations.find(e => e.id === g.examId); return s + (exam ? (g.marks / exam.maxMarks) * 100 : 0) }, 0) / deptGrades.length) : 0
    return { dept: d.code, average: avg }
  }), [departments, courses, examinations, grades])
  const revenueOverview = [
    { month: 'May', collected: 185000, outstanding: 95000 }, { month: 'Jun', collected: 240000, outstanding: 110000 },
    { month: 'Jul', collected: 310000, outstanding: 130000 }, { month: 'Aug', collected: 420000, outstanding: 150000 },
    { month: 'Sep', collected: 560000, outstanding: 210000 }, { month: 'Oct', collected: 640000, outstanding: 245000 },
  ]
  const recentStudents = [...students].sort((a, b) => b.enrollmentDate.localeCompare(a.enrollmentDate)).slice(0, 5)
  const recentPayments = [...payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const upcomingExams = examinations.filter(e => e.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
  const todayClasses = timetables.filter(t => t.day === 'Friday').slice(0, 5)

  if (isAcademicDean) {
    return (
      <div className="space-y-6">
        <PageHeader title="Academic Dean Dashboard" description="Strategic oversight of academic structure and programs." breadcrumbs={[{ label: 'Home' }, { label: 'Dashboard' }]} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Courses" value={courses.length} icon={BookOpen} tone="violet" onClick={() => navigate('/courses')} />
          <StatCard title="Active Departments" value={departments.filter(d => d.status === 'Active').length} icon={Building2} tone="amber" onClick={() => navigate('/departments')} />
          <StatCard title="Active Programs" value={programs.filter(p => p.status === 'Active').length} icon={LibraryBig} tone="blue" onClick={() => navigate('/programs')} />
          <StatCard title="Courses This Semester" value={courses.filter(c => c.semester === settings.semester && c.academicYear === settings.academicYear).length} icon={BookOpen} tone="green" />
        </div>
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Programs by Department</CardTitle><CardDescription>Program distribution across departments.</CardDescription></CardHeader>
            <CardContent>
              {departments.map(dept => {
                const deptPrograms = programs.filter(p => p.departmentId === dept.id)
                return (
                  <div key={dept.id} className="flex items-center justify-between py-2 border-b border-border/60 last:border-0">
                    <span className="text-sm font-medium">{dept.name}</span>
                    <Badge variant="outline">{deptPrograms.length} programs</Badge>
                  </div>
                )
              })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Courses by Department</CardTitle><CardDescription>Course offerings per department.</CardDescription></CardHeader>
            <CardContent>
              {departments.map(dept => {
                const deptCourses = courses.filter(c => c.departmentId === dept.id)
                return (
                  <div key={dept.id} className="flex items-center justify-between py-2 border-b border-border/60 last:border-0">
                    <span className="text-sm font-medium">{dept.name}</span>
                    <Badge variant="outline">{deptCourses.length} courses</Badge>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader><CardTitle>Recent Announcements</CardTitle><CardDescription>Latest institutional announcements.</CardDescription></CardHeader>
          <CardContent>
            {announcements.slice(0, 5).map(a => (
              <div key={a.id} className="flex items-start gap-3 border-b border-border/60 pb-3 mb-3 last:border-0 last:mb-0">
                <div className="flex-1">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(a.publishDate)}</p>
                </div>
                <Badge variant={a.category === 'Academic' ? 'default' : 'secondary'}>{a.category}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isDepartmentHead) {
    const deptHead = admins.find(a => a.id === session?.userId)
    const myDept = departments.find(d => d.id === deptHead?.departmentId)
    const myDeptCourses = courses.filter(c => c.departmentId === myDept?.id)
    const myDeptEnrollments = enrollments.filter(e => myDeptCourses.some(c => c.id === e.courseId))
    const myDeptExams = examinations.filter(e => myDeptCourses.some(c => c.id === e.courseId))
    const upcomingExams = myDeptExams.filter(e => e.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
    
    return (
      <div className="space-y-6">
        <PageHeader 
          title={`${myDept?.name || 'Department'} Head Dashboard`} 
          description="Manage courses, enrollments, exams, and timetables for your department." 
          breadcrumbs={[{ label: 'Home' }, { label: 'Dashboard' }]} 
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Department Courses" value={myDeptCourses.length} icon={BookOpen} tone="violet" onClick={() => navigate('/courses')} />
          <StatCard title="Enrolled Students" value={myDeptEnrollments.filter(e => e.status === 'Active').length} icon={GraduationCap} tone="blue" onClick={() => navigate('/enrollments')} />
          <StatCard title="Scheduled Exams" value={myDeptExams.filter(e => e.status === 'Scheduled').length} icon={FileText} tone="amber" onClick={() => navigate('/exams')} />
          <StatCard title="This Semester" value={myDeptCourses.filter(c => c.semester === settings.semester && c.academicYear === settings.academicYear).length} icon={BookOpen} tone="green" onClick={() => navigate('/courses')} />
        </div>
        
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Courses in {myDept?.name}</CardTitle><CardDescription>All courses offered by your department.</CardDescription></CardHeader>
            <CardContent>
              {myDeptCourses.slice(0, 8).map(course => {
                const teacher = teachers.find(t => t.id === course.teacherId)
                const enrolled = enrollments.filter(e => e.courseId === course.id && e.status === 'Active').length
                return (
                  <div key={course.id} className="flex items-center justify-between py-2 border-b border-border/60 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{course.code} - {course.name}</p>
                      <p className="text-xs text-muted-foreground">{teacher ? `${teacher.firstName} ${teacher.lastName}` : 'No teacher assigned'}</p>
                    </div>
                    <Badge variant="outline">{enrolled} enrolled</Badge>
                  </div>
                )
              })}
              {myDeptCourses.length === 0 && <p className="text-sm text-muted-foreground py-4 text-center">No courses in this department yet.</p>}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader><CardTitle>Upcoming Exams</CardTitle><CardDescription>Scheduled examinations for your department.</CardDescription></CardHeader>
            <CardContent>
              {upcomingExams.map(exam => {
                const course = courses.find(c => c.id === exam.courseId)
                return (
                  <div key={exam.id} className="flex items-start justify-between py-2 border-b border-border/60 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{exam.name}</p>
                      <p className="text-xs text-muted-foreground">{course?.code} - {formatDate(exam.date)}</p>
                    </div>
                    <Badge variant="outline">{exam.maxMarks} marks</Badge>
                  </div>
                )
              })}
              {upcomingExams.length === 0 && <p className="text-sm text-muted-foreground py-4 text-center">No upcoming exams scheduled.</p>}
            </CardContent>
          </Card>
        </div>
        
        <Card>
          <CardHeader><CardTitle>Recent Announcements</CardTitle><CardDescription>Latest institutional announcements.</CardDescription></CardHeader>
          <CardContent>
            {announcements.slice(0, 5).map(a => (
              <div key={a.id} className="flex items-start gap-3 border-b border-border/60 pb-3 mb-3 last:border-0 last:mb-0">
                <div className="flex-1">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(a.publishDate)}</p>
                </div>
                <Badge variant={a.category === 'Academic' ? 'default' : 'secondary'}>{a.category}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isLogisticsManager) {
    return (
      <div className="space-y-6">
        <PageHeader 
          title="Logistics Manager Dashboard" 
          description="Manage classrooms and transport resources for the institution." 
          breadcrumbs={[{ label: 'Home' }, { label: 'Dashboard' }]} 
        />
        
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Classrooms" value={classrooms.length} icon={Building2} tone="blue" onClick={() => navigate('/classrooms')} />
          <StatCard title="Available Rooms" value={classrooms.filter(c => c.status === 'Available').length} icon={Building2} tone="green" onClick={() => navigate('/classrooms')} />
          <StatCard title="In Maintenance" value={classrooms.filter(c => c.status === 'Maintenance').length} icon={Building2} tone="amber" onClick={() => navigate('/classrooms')} />
          <StatCard title="Total Capacity" value={classrooms.reduce((sum, c) => sum + c.capacity, 0)} icon={Users} tone="violet" onClick={() => navigate('/classrooms')} />
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Classroom Overview</CardTitle><CardDescription>All institutional classrooms by building and status.</CardDescription></CardHeader>
            <CardContent>
              {classrooms.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No classrooms registered yet.</p>
              ) : (
                <div className="space-y-3">
                  {classrooms.slice(0, 8).map(room => (
                    <div key={room.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                      <div>
                        <p className="text-sm font-medium text-foreground">{room.name}</p>
                        <p className="text-xs text-muted-foreground">{room.building} · Floor {room.floor} · {room.type}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">Cap: {room.capacity}</span>
                        <Badge variant={statusVariant(room.status)}>{room.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Recent Announcements</CardTitle><CardDescription>Latest institutional announcements.</CardDescription></CardHeader>
            <CardContent>
              {announcements.slice(0, 5).map(a => (
                <div key={a.id} className="flex items-start gap-3 border-b border-border/60 pb-3 mb-3 last:border-0 last:mb-0">
                  <div className="flex-1">
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(a.publishDate)}</p>
                  </div>
                  <Badge variant={a.category === 'Academic' ? 'default' : 'secondary'}>{a.category}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (isFinanceAdmin) {
    const totalCollected = payments.filter(p => p.status === 'Paid' || p.status === 'Partial').reduce((sum, p) => sum + p.amount, 0)
    const totalInvoiced = invoices.reduce((sum, i) => sum + i.netAmount + i.penaltyAmount, 0)
    const totalOutstanding = totalInvoiced - totalCollected
    const paidInvoices = invoices.filter(i => i.status === 'Paid').length
    const unpaidInvoices = invoices.filter(i => i.status === 'Unpaid').length
    const partialInvoices = invoices.filter(i => i.status === 'Partial').length
    const recentPayments = payments.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8)
    const overdueInvoices = invoices.filter(i => i.status !== 'Paid' && new Date(i.dueDate) < new Date())
    const activeDiscounts = discounts.filter(d => d.status === 'Active')
    
    const paymentsByMonth = [...new Set(payments.map(p => p.date.slice(0, 7)))].sort().slice(-6).map(month => {
      const monthPayments = payments.filter(p => p.date.startsWith(month))
      return {
        month: month.slice(5),
        amount: monthPayments.reduce((sum, p) => sum + p.amount, 0)
      }
    })

    return (
      <div className="space-y-6">
        <PageHeader 
          title="Finance Dashboard" 
          description="Financial overview, payments, invoices, and revenue tracking." 
          breadcrumbs={[{ label: 'Home' }, { label: 'Dashboard' }]} 
          action={<Button onClick={() => navigate('/finance')}><Wallet size={16} />Open Finance Module</Button>}
        />
        
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Collected" value={formatCurrency(totalCollected, settings.finance?.currency || 'ETB')} icon={Wallet} tone="green" onClick={() => navigate('/finance')} />
          <StatCard title="Outstanding" value={formatCurrency(totalOutstanding, settings.finance?.currency || 'ETB')} icon={TrendingUp} tone="amber" onClick={() => navigate('/finance')} />
          <StatCard title="Total Invoiced" value={formatCurrency(totalInvoiced, settings.finance?.currency || 'ETB')} icon={FileText} tone="blue" onClick={() => navigate('/finance')} />
          <StatCard title="Overdue Invoices" value={overdueInvoices.length} icon={Bell} tone="rose" onClick={() => navigate('/finance')} />
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Invoice Status</CardTitle><CardDescription>Breakdown of invoice payment statuses.</CardDescription></CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-green-50 dark:bg-green-950/20">
                  <span className="text-sm font-medium">Paid</span>
                  <span className="text-lg font-bold text-green-600">{paidInvoices}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20">
                  <span className="text-sm font-medium">Partial</span>
                  <span className="text-lg font-bold text-amber-600">{partialInvoices}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 dark:bg-red-950/20">
                  <span className="text-sm font-medium">Unpaid</span>
                  <span className="text-lg font-bold text-red-600">{unpaidInvoices}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Revenue Trend (Last 6 Months)</CardTitle><CardDescription>Monthly payment collection overview.</CardDescription></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={paymentsByMonth}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatCurrency(Number(value), settings.finance?.currency || 'ETB')} />
                  <Area type="monotone" dataKey="amount" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Recent Payments</CardTitle><CardDescription>Latest payment transactions received.</CardDescription></CardHeader>
            <CardContent>
              {recentPayments.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No payments recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {recentPayments.map(payment => {
                    const student = students.find(s => s.id === payment.studentId)
                    return (
                      <div key={payment.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div className="flex-1">
                          <p className="text-sm font-medium">{student ? `${student.firstName} ${student.lastName}` : 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground">{payment.feeType} · {formatDate(payment.date)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-green-600">{formatCurrency(payment.amount, settings.finance?.currency || 'ETB')}</p>
                          <Badge variant={statusVariant(payment.status)} className="text-xs">{payment.status}</Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Overdue Invoices</CardTitle><CardDescription>Invoices past their due date.</CardDescription></CardHeader>
            <CardContent>
              {overdueInvoices.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No overdue invoices.</p>
              ) : (
                <div className="space-y-3">
                  {overdueInvoices.slice(0, 8).map(invoice => {
                    const student = students.find(s => s.id === invoice.studentId)
                    const daysOverdue = Math.floor((new Date().getTime() - new Date(invoice.dueDate).getTime()) / (1000 * 60 * 60 * 24))
                    return (
                      <div key={invoice.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div className="flex-1">
                          <p className="text-sm font-medium">{student ? `${student.firstName} ${student.lastName}` : 'Unknown'}</p>
                          <p className="text-xs text-muted-foreground">{invoice.invoiceId} · {daysOverdue} days overdue</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-red-600">{formatCurrency(invoice.netAmount - invoice.paidAmount, settings.finance?.currency || 'ETB')}</p>
                          <p className="text-xs text-muted-foreground">Due: {formatDate(invoice.dueDate)}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Active Discounts & Scholarships</CardTitle><CardDescription>Currently active financial aid and discounts.</CardDescription></CardHeader>
          <CardContent>
            {activeDiscounts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No active discounts.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeDiscounts.slice(0, 6).map(discount => {
                  const student = students.find(s => s.id === discount.studentId)
                  return (
                    <div key={discount.id} className="rounded-lg border border-border p-3">
                      <p className="text-sm font-medium">{student ? `${student.firstName} ${student.lastName}` : 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground mt-1">{discount.type}: {discount.name}</p>
                      <p className="text-sm font-bold text-green-600 mt-2">
                        {discount.isPercentage ? `${discount.amount}%` : formatCurrency(discount.amount, settings.finance?.currency || 'ETB')}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Executive Dashboard" description="Overview of Zion Technology College academic and operational performance." breadcrumbs={[{ label: 'Home' }, { label: 'Dashboard' }]} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard title="Total Students" value={students.length} icon={GraduationCap} trend={12} tone="blue" onClick={() => navigate('/students')} />
        <StatCard title="Total Teachers" value={teachers.length} icon={Users} trend={4} tone="green" onClick={() => navigate('/teachers')} />
        <StatCard title="Total Courses" value={courses.length} icon={BookOpen} trend={8} tone="violet" onClick={() => navigate('/courses')} />
        <StatCard title="Active Departments" value={departments.filter(d => d.status === 'Active').length} icon={Building2} trend={0} trendLabel="no change" tone="amber" onClick={() => navigate('/departments')} />
        <StatCard title="Today's Attendance" value={`${adminStats?.attRate ?? 0}%`} icon={CalendarCheck} trend={2.5} tone="green" onClick={() => navigate('/attendance')} />
        <StatCard title="Outstanding Payments" value={formatCurrency(adminStats?.outstanding ?? 0)} icon={Wallet} trend={-3.2} trendLabel="vs last month" tone="rose" onClick={() => navigate('/finance')} />
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Student Enrollment Trends</CardTitle><CardDescription>Monthly enrollment growth for the 2026/2027 intake period.</CardDescription></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={enrollmentTrend} margin={{ left: 0, right: 10, top: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="students" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Student Distribution by Department</CardTitle><CardDescription>Current student distribution across academic departments.</CardDescription></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={deptDistribution} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={3} label>
                  {deptDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Attendance Overview</CardTitle><CardDescription>Daily attendance status for the current week.</CardDescription></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Present" fill="#16a34a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Late" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Absent" fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Academic Performance by Department</CardTitle><CardDescription>Average score percentage from completed examinations.</CardDescription></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceByDept} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="dept" tick={{ fontSize: 12 }} width={50} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="average" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Revenue Overview</CardTitle><CardDescription>Monthly collected payments versus outstanding balances (ETB).</CardDescription></CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueOverview}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => formatCurrency(Number(v))} />
              <Legend />
              <Area type="monotone" dataKey="collected" stroke="#2563eb" fill="#2563eb" fillOpacity={0.12} />
              <Area type="monotone" dataKey="outstanding" stroke="#d97706" fill="#d97706" fillOpacity={0.10} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Recent Student Registrations</CardTitle><CardDescription>Latest students added to the system.</CardDescription></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentStudents.map(s => (
                <div key={s.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{s.firstName} {s.lastName}</p>
                    <p className="text-xs text-muted-foreground">{s.studentId} · {getDept(s.departmentId)}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(s.enrollmentDate)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Recent Payments</CardTitle><CardDescription>Latest payment transactions recorded.</CardDescription></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentPayments.map(p => (
                <div key={p.id} className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{getStudentName(p.studentId)}</p>
                    <p className="text-xs text-muted-foreground">{p.paymentId} · {p.feeType}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{formatCurrency(p.amount)}</p>
                    <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Today's Classes</CardTitle><CardDescription>Friday schedule snapshot.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {todayClasses.map(t => { const c = getCourse(t.courseId); return (
              <div key={t.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                <div><p className="text-sm font-medium">{c?.name}</p><p className="text-xs text-muted-foreground">{getTeacher(t.teacherId)} · {getRoom(t.classroomId)}</p></div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{t.startTime} - {t.endTime}</span>
              </div>
            )})}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Upcoming Examinations</CardTitle><CardDescription>Scheduled and recent exams.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {upcomingExams.map(e => { const c = getCourse(e.courseId); return (
              <div key={e.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                <div><p className="text-sm font-medium">{e.name}</p><p className="text-xs text-muted-foreground">{c?.name}</p></div>
                <div className="text-right"><p className="text-xs text-muted-foreground">{formatDate(e.date)}</p><Badge variant={statusVariant(e.status)}>{e.status}</Badge></div>
              </div>
            )})}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Recent Announcements</CardTitle><CardDescription>Latest college communications.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {announcements.slice(0, 5).map(a => (
              <div key={a.id} className="border-b border-border/60 pb-3 last:border-0 last:pb-0">
                <div className="flex items-center gap-2 mb-1"><Badge variant="info">{a.category}</Badge><span className="text-xs text-muted-foreground">{formatDate(a.publishDate)}</span></div>
                <p className="text-sm font-medium text-foreground">{a.title}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Attendance Summary</CardTitle><CardDescription>Overall attendance distribution across all recorded sessions.</CardDescription></CardHeader>
        <CardContent>
          {(() => {
            const total = attendance.length || 1
            const present = attendance.filter(a => a.status === 'Present').length
            const absent = attendance.filter(a => a.status === 'Absent').length
            const late = attendance.filter(a => a.status === 'Late').length
            const excused = attendance.filter(a => a.status === 'Excused').length
            const items = [
              { label: 'Present', value: present, color: 'bg-emerald-500', pct: percent(present, total) },
              { label: 'Late', value: late, color: 'bg-amber-500', pct: percent(late, total) },
              { label: 'Absent', value: absent, color: 'bg-red-500', pct: percent(absent, total) },
              { label: 'Excused', value: excused, color: 'bg-slate-400', pct: percent(excused, total) },
            ]
            return (
              <div className="space-y-4">
                <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                  {items.map(it => <div key={it.label} className={it.color} style={{ width: `${it.pct}%` }} />)}
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {items.map(it => (
                    <div key={it.label} className="flex items-center gap-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${it.color}`} />
                      <div><p className="text-sm font-medium">{it.label}</p><p className="text-xs text-muted-foreground">{it.value} records ({it.pct}%)</p></div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })()}
        </CardContent>
      </Card>
    </div>
  )
}
