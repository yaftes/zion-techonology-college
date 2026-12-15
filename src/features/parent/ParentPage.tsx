import { useMemo, useState } from 'react'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Avatar } from '@/components/common/Avatar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDate, formatCurrency, percent } from '@/lib/utils'
import { GraduationCap, CalendarCheck, Wallet, Bell, BookOpen, AlertCircle, KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import type { Student } from '@/types'

export function ParentPage() {
  const { students, departments, programs, courses, enrollments, attendance, examinations, grades, payments, fees, discounts, invoices, announcements, notifications, settings, update } = useAppStore()
  const session = settings.currentSession
  const { parents } = useAppStore()

  const parent = useMemo(() => parents.find(p => p.id === session?.userId), [parents, session])
  const linkedStudents = useMemo(() => students.filter(s => parent?.studentIds.includes(s.id)), [students, parent])

  const [selectedStudentId, setSelectedStudentId] = useState<string>('')
  const [tab, setTab] = useState<'overview' | 'attendance' | 'academics' | 'payments' | 'exams' | 'settings'>('overview')
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })

  const activeStudentId = selectedStudentId || linkedStudents[0]?.id || ''
  const child = linkedStudents.find(s => s.id === activeStudentId)

  const deptName = (id?: string) => departments.find(d => d.id === id)?.name || '—'
  const progName = (id?: string) => programs.find(p => p.id === id)?.name || '—'

  const childData = useMemo(() => {
    if (!child) return null
    const myEnrollments = enrollments.filter(e => e.studentId === child.id)
    const myCourseIds = myEnrollments.map(e => e.courseId)
    const myCourses = courses.filter(c => myCourseIds.includes(c.id))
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
    const myUpcomingExams = examinations.filter(e => myCourseIds.includes(e.courseId) && e.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)
    const gradeChart = myGrades.map(g => {
      const ex = examinations.find(e => e.id === g.examId)
      const c = courses.find(x => x.id === g.courseId)
      return { name: c?.code || '—', score: ex ? Math.round((g.marks / ex.maxMarks) * 100) : 0, exam: ex?.name || '' }
    }).slice(0, 8)
    const gpa = myGrades.length ? Math.min(4, Math.round((myGrades.reduce((s, g) => { const ex = examinations.find(e => e.id === g.examId); return s + (ex ? (g.marks / ex.maxMarks) * 100 : 0) }, 0) / myGrades.length / 25) * 100) / 100) : 0
    const unreadNotifs = notifications.filter(n => !n.read && (!n.userId || n.userId === child.id)).slice(0, 5)
    const attendanceByCourse = myCourses.map(c => {
      const records = myAttendance.filter(a => a.courseId === c.id)
      const present = records.filter(a => a.status === 'Present' || a.status === 'Late').length
      return { name: c.code, present, total: records.length, rate: percent(present, records.length || 1) }
    })
    return { myEnrollments, myCourses, myAttendance, attPresent, attRate, myGrades, myPayments, totalPaid, totalBilled, balance, myUpcomingExams, gradeChart, gpa, unreadNotifs, attendanceByCourse }
  }, [child, enrollments, courses, attendance, grades, payments, invoices, fees, discounts, examinations, notifications])

  if (!parent) {
    return (
      <div className="space-y-6">
        <PageHeader title="Parent Portal" breadcrumbs={[{ label: 'Home' }, { label: 'Parent Portal' }]} />
        <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">Your parent account is not linked to any students. Please contact the registrar office.</CardContent></Card>
      </div>
    )
  }

  if (linkedStudents.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Parent Portal" description={`Welcome, ${parent.fullName}`} breadcrumbs={[{ label: 'Home' }, { label: 'Parent Portal' }]} />
        <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">No linked children found. Please contact the registrar office to link your children to this account.</CardContent></Card>
      </div>
    )
  }

  const tabs = ['overview', 'attendance', 'academics', 'payments', 'exams', 'settings'] as const
  const tabLabels: Record<string, string> = { overview: 'Overview', attendance: 'Attendance', academics: 'Academic Performance', payments: 'Payments', exams: 'Examinations', settings: 'Account Settings' }
  const relevantAnnouncements = announcements.filter(a => a.audience === 'Everyone' || a.audience === 'Students').slice(0, 5)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Parent Portal"
        description={`Welcome, ${parent.fullName} · ${parent.relationship}`}
        breadcrumbs={[{ label: 'Home' }, { label: 'Parent Portal' }]}
      />

      {}
      {linkedStudents.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {linkedStudents.map(s => (
            <button key={s.id} onClick={() => { setSelectedStudentId(s.id); setTab('overview') }}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${activeStudentId === s.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted'}`}>
              <Avatar name={`${s.firstName} ${s.lastName}`} src={s.photo} size={28} />
              <span>{s.firstName} {s.lastName}</span>
              <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
            </button>
          ))}
        </div>
      )}

      {child && childData && (
        <>
          {}
          <Card>
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <Avatar name={`${child.firstName} ${child.lastName}`} src={child.photo} size={72} className="shrink-0" />
              <div className="flex-1 space-y-1">
                <h2 className="text-lg font-semibold">{child.firstName} {child.middleName} {child.lastName}</h2>
                <p className="text-sm text-muted-foreground">{child.studentId} · {deptName(child.departmentId)} · {progName(child.programId)}</p>
                <p className="text-sm text-muted-foreground">Year: {child.academicYear} · {child.semester} · Enrolled: {formatDate(child.enrollmentDate)}</p>
              </div>
              <Badge variant={statusVariant(child.status)} className="text-sm px-3 py-1">{child.status}</Badge>
            </CardContent>
          </Card>

          {}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="rounded-lg bg-blue-50 dark:bg-blue-950/40 p-2.5 text-blue-600 dark:text-blue-300"><GraduationCap size={20} /></div>
                <div><p className="text-sm text-muted-foreground">Enrolled Courses</p><p className="text-2xl font-semibold">{childData.myCourses.length}</p></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className={`rounded-lg p-2.5 ${childData.attRate >= 75 ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300' : 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300'}`}><CalendarCheck size={20} /></div>
                <div><p className="text-sm text-muted-foreground">Attendance Rate</p><p className={`text-2xl font-semibold ${childData.attRate >= 75 ? 'text-emerald-600' : 'text-red-600'}`}>{childData.attRate}%</p></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="rounded-lg bg-violet-50 dark:bg-violet-950/40 p-2.5 text-violet-600 dark:text-violet-300"><BookOpen size={20} /></div>
                <div><p className="text-sm text-muted-foreground">GPA (est.)</p><p className="text-2xl font-semibold">{childData.gpa.toFixed(2)}</p></div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 p-5">
                <div className={`rounded-lg p-2.5 ${childData.balance > 0 ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-300' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300'}`}><Wallet size={20} /></div>
                <div><p className="text-sm text-muted-foreground">Balance Due</p><p className={`text-2xl font-semibold ${childData.balance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{formatCurrency(childData.balance)}</p></div>
              </CardContent>
            </Card>
          </div>

          {}
          <div className="flex flex-wrap gap-2 border-b border-border pb-2">
            {tabs.map(key => (
              <button key={key} onClick={() => setTab(key)} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
                {tabLabels[key]}
                {key === 'overview' && childData.balance > 0 && <span className="ml-2 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">{childData.balance > 0 ? '!' : ''}</span>}
              </button>
            ))}
          </div>

          {}
          {tab === 'overview' && (
            <div className="grid gap-4 xl:grid-cols-2">
              {}
              <Card>
                <CardHeader><CardTitle>Linked Children</CardTitle><CardDescription>Children linked to your parent account.</CardDescription></CardHeader>
                <CardContent className="space-y-3">
                  {linkedStudents.map(s => {
                    const att = attendance.filter(a => a.studentId === s.id)
                    const present = att.filter(a => a.status === 'Present' || a.status === 'Late').length
                    const rate = percent(present, att.length || 1)
                    return (
                      <div key={s.id} className="flex items-center gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <Avatar name={`${s.firstName} ${s.lastName}`} src={s.photo} size={40} className="shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{s.firstName} {s.lastName}</p>
                          <p className="text-xs text-muted-foreground">{s.studentId} · {progName(s.programId)}</p>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${rate}%` }} /></div>
                          <p className="mt-0.5 text-xs text-muted-foreground">Attendance: {rate}%</p>
                        </div>
                        <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>

              {}
              <Card>
                <CardHeader><CardTitle>Upcoming Examinations</CardTitle><CardDescription>Scheduled exams for {child.firstName}'s enrolled courses.</CardDescription></CardHeader>
                <CardContent>
                  {childData.myUpcomingExams.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No upcoming exams scheduled.</p> : (
                    <div className="space-y-3">
                      {childData.myUpcomingExams.map(e => {
                        const c = courses.find(x => x.id === e.courseId)
                        return (
                          <div key={e.id} className="flex items-start justify-between gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                            <div><p className="text-sm font-medium">{e.name}</p><p className="text-xs text-muted-foreground">{c?.code} · Max {e.maxMarks} marks</p></div>
                            <div className="text-right"><p className="text-xs text-muted-foreground">{formatDate(e.date)}</p><Badge variant="info">{e.type}</Badge></div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {}
              <Card>
                <CardHeader><CardTitle>Payment Status</CardTitle><CardDescription>Fee summary for {child.firstName} this semester.</CardDescription></CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div className="rounded-lg bg-muted/40 p-3 text-center"><p className="text-xs text-muted-foreground">Total Billed</p><p className="font-semibold">{formatCurrency(childData.totalBilled)}</p></div>
                    <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 p-3 text-center"><p className="text-xs text-muted-foreground">Paid</p><p className="font-semibold text-emerald-600">{formatCurrency(childData.totalPaid)}</p></div>
                    <div className={`rounded-lg p-3 text-center ${childData.balance > 0 ? 'bg-amber-50 dark:bg-amber-950/20' : 'bg-emerald-50 dark:bg-emerald-950/20'}`}><p className="text-xs text-muted-foreground">Balance</p><p className={`font-semibold ${childData.balance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{formatCurrency(childData.balance)}</p></div>
                  </div>
                  {childData.balance > 0 && <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-3 text-sm text-amber-700 dark:text-amber-300"><AlertCircle size={16} className="shrink-0" /><span>Outstanding balance of {formatCurrency(childData.balance)}. Please contact the finance office.</span></div>}
                </CardContent>
              </Card>

              {}
              <Card>
                <CardHeader><CardTitle>School Announcements</CardTitle><CardDescription>Latest communications from Zion Technology College.</CardDescription></CardHeader>
                <CardContent className="space-y-3">
                  {relevantAnnouncements.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No announcements.</p> : (
                    relevantAnnouncements.map(a => (
                      <div key={a.id} className="border-b border-border/60 pb-3 last:border-0 last:pb-0">
                        <div className="flex items-center gap-2 mb-1"><Badge variant="info">{a.category}</Badge><span className="text-xs text-muted-foreground">{formatDate(a.publishDate)}</span></div>
                        <p className="text-sm font-medium">{a.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {}
          {tab === 'attendance' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Sessions</p><p className="mt-1 text-2xl font-semibold">{childData.myAttendance.length}</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Present / Late</p><p className="mt-1 text-2xl font-semibold text-emerald-600">{childData.attPresent}</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Attendance Rate</p><p className={`mt-1 text-2xl font-semibold ${childData.attRate >= 75 ? 'text-emerald-600' : 'text-red-600'}`}>{childData.attRate}%{childData.attRate < 75 && <span className="ml-2 text-xs font-normal text-red-500">Below 75% minimum</span>}</p></CardContent></Card>
              </div>
              <Card>
                <CardHeader><CardTitle>Attendance by Course</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {childData.attendanceByCourse.map(c => (
                    <div key={c.name}>
                      <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{c.name}</span><span className="text-muted-foreground">{c.present}/{c.total} sessions · {c.rate}%</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-all ${c.rate >= 75 ? 'bg-emerald-500' : 'bg-red-500'}`} style={{ width: `${c.rate}%` }} /></div>
                    </div>
                  ))}
                  {childData.attendanceByCourse.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No attendance records yet.</p>}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Recent Attendance Records</CardTitle></CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Course</th><th className="py-2">Status</th></tr></thead>
                      <tbody>
                        {childData.myAttendance.slice(0, 15).map(a => {
                          const c = courses.find(x => x.id === a.courseId)
                          return <tr key={a.id} className="border-b border-border/60"><td className="py-2.5 pr-4">{formatDate(a.date)}</td><td className="py-2.5 pr-4">{c?.code} - {c?.name}</td><td className="py-2.5"><Badge variant={statusVariant(a.status)}>{a.status}</Badge></td></tr>
                        })}
                        {childData.myAttendance.length === 0 && <tr><td colSpan={3} className="py-6 text-center text-muted-foreground">No attendance records.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {}
          {tab === 'academics' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Estimated GPA</p><p className="mt-1 text-2xl font-semibold">{childData.gpa.toFixed(2)} / 4.00</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Grades Recorded</p><p className="mt-1 text-2xl font-semibold">{childData.myGrades.length}</p></CardContent></Card>
              </div>
              {childData.gradeChart.length > 0 && (
                <Card>
                  <CardHeader><CardTitle>Performance Chart</CardTitle><CardDescription>Exam scores as a percentage per course.</CardDescription></CardHeader>
                  <CardContent className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={childData.gradeChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(v) => `${Number(v)}%`} />
                        <Bar dataKey="score" fill="#2563eb" radius={[4, 4, 0, 0]} name="Score %" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardHeader><CardTitle>Enrolled Courses</CardTitle></CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">Credits</th><th className="py-2 pr-4">Semester</th><th className="py-2">Status</th></tr></thead>
                      <tbody>
                        {childData.myEnrollments.map(e => {
                          const c = courses.find(x => x.id === e.courseId)
                          return <tr key={e.id} className="border-b border-border/60"><td className="py-2.5 pr-4 font-medium">{c?.name || '—'}</td><td className="py-2.5 pr-4">{c?.code || '—'}</td><td className="py-2.5 pr-4">{c?.creditHours || '—'}</td><td className="py-2.5 pr-4">{e.semester}</td><td className="py-2.5"><Badge variant={statusVariant(e.status)}>{e.status}</Badge></td></tr>
                        })}
                        {childData.myEnrollments.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">No enrollments found.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Examination Results</CardTitle></CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Exam</th><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Marks</th><th className="py-2">Score</th></tr></thead>
                      <tbody>
                        {childData.myGrades.map(g => {
                          const ex = examinations.find(e => e.id === g.examId)
                          const c = courses.find(x => x.id === g.courseId)
                          const pct = ex ? Math.round((g.marks / ex.maxMarks) * 100) : 0
                          return <tr key={g.id} className="border-b border-border/60"><td className="py-2.5 pr-4 font-medium">{ex?.name || '—'}</td><td className="py-2.5 pr-4">{c?.code || '—'}</td><td className="py-2.5 pr-4">{ex?.type || '—'}</td><td className="py-2.5 pr-4">{g.marks} / {ex?.maxMarks || '—'}</td><td className="py-2.5"><Badge variant={pct >= 50 ? 'success' : 'danger'}>{pct}%</Badge></td></tr>
                        })}
                        {childData.myGrades.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">No grades recorded yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {}
          {tab === 'payments' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Billed</p><p className="mt-1 text-2xl font-semibold">{formatCurrency(childData.totalBilled)}</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Paid</p><p className="mt-1 text-2xl font-semibold text-emerald-600">{formatCurrency(childData.totalPaid)}</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Outstanding Balance</p><p className={`mt-1 text-2xl font-semibold ${childData.balance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{formatCurrency(childData.balance)}</p></CardContent></Card>
              </div>
              {childData.balance > 0 && (
                <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-4 text-sm text-amber-800 dark:text-amber-200">
                  <AlertCircle size={18} className="shrink-0" />
                  <span>There is an outstanding balance of <strong>{formatCurrency(childData.balance)}</strong> for {child.firstName}. Please visit the finance office or contact us at {settings.phone}.</span>
                </div>
              )}
              <Card>
                <CardHeader><CardTitle>Payment History</CardTitle><CardDescription>All recorded payments for {child.firstName}.</CardDescription></CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Payment ID</th><th className="py-2 pr-4">Fee Type</th><th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Date</th><th className="py-2">Status</th></tr></thead>
                      <tbody>
                        {childData.myPayments.map(p => <tr key={p.id} className="border-b border-border/60"><td className="py-2.5 pr-4">{p.paymentId}</td><td className="py-2.5 pr-4">{p.feeType}</td><td className="py-2.5 pr-4">{p.method}</td><td className="py-2.5 pr-4">{formatCurrency(p.amount)}</td><td className="py-2.5 pr-4">{formatDate(p.date)}</td><td className="py-2.5"><Badge variant={statusVariant(p.status)}>{p.status}</Badge></td></tr>)}
                        {childData.myPayments.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">No payments recorded yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {}
          {tab === 'exams' && (
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle>Upcoming Examinations</CardTitle><CardDescription>Scheduled exams for {child.firstName}'s courses.</CardDescription></CardHeader>
                <CardContent>
                  {childData.myUpcomingExams.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No upcoming exams.</p> : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Exam</th><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Date</th><th className="py-2">Max Marks</th></tr></thead>
                        <tbody>
                          {childData.myUpcomingExams.map(e => {
                            const c = courses.find(x => x.id === e.courseId)
                            return <tr key={e.id} className="border-b border-border/60"><td className="py-2.5 pr-4 font-medium">{e.name}</td><td className="py-2.5 pr-4">{c?.code} - {c?.name}</td><td className="py-2.5 pr-4">{e.type}</td><td className="py-2.5 pr-4">{formatDate(e.date)}</td><td className="py-2.5">{e.maxMarks}</td></tr>
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Past Examination Results</CardTitle></CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Exam</th><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Marks</th><th className="py-2">Grade</th></tr></thead>
                      <tbody>
                        {childData.myGrades.map(g => {
                          const ex = examinations.find(e => e.id === g.examId)
                          const c = courses.find(x => x.id === g.courseId)
                          const pct = ex ? Math.round((g.marks / ex.maxMarks) * 100) : 0
                          const letter = settings.gradingScale.find(gs => pct >= gs.min && pct <= gs.max)?.grade || '—'
                          return <tr key={g.id} className="border-b border-border/60"><td className="py-2.5 pr-4 font-medium">{ex?.name || '—'}</td><td className="py-2.5 pr-4">{c?.code || '—'}</td><td className="py-2.5 pr-4">{ex?.type || '—'}</td><td className="py-2.5 pr-4">{g.marks} / {ex?.maxMarks || '—'}</td><td className="py-2.5 font-semibold"><Badge variant={pct >= 50 ? 'success' : 'danger'}>{letter} · {pct}%</Badge></td></tr>
                        })}
                        {childData.myGrades.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">No results recorded yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {}
          {tab === 'settings' && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><KeyRound size={18} />Change Password</CardTitle><CardDescription>Update your parent portal login password. This change is saved immediately in local storage.</CardDescription></CardHeader>
              <CardContent className="max-w-md space-y-4">
                <div><Label>Current Password</Label><Input type="password" value={pwForm.current} onChange={e => setPwForm({ ...pwForm, current: e.target.value })} /></div>
                <div><Label>New Password</Label><Input type="password" value={pwForm.next} onChange={e => setPwForm({ ...pwForm, next: e.target.value })} /></div>
                <div><Label>Confirm New Password</Label><Input type="password" value={pwForm.confirm} onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })} /></div>
                <Button onClick={() => {
                  if (!parent) return
                  if (pwForm.current !== parent.password) { toast.error('Current password is incorrect.'); return }
                  if (pwForm.next.length < 6) { toast.error('New password must be at least 6 characters.'); return }
                  if (pwForm.next !== pwForm.confirm) { toast.error('New passwords do not match.'); return }
                  update('parents', parent.id, { password: pwForm.next })
                  setPwForm({ current: '', next: '', confirm: '' })
                  toast.success('Password updated successfully.')
                }}>Update Password</Button>
                <div className="mt-2 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">About your account</p>
                  <p>Name: {parent?.fullName}</p>
                  <p>Email: {parent?.email}</p>
                  <p>Relationship: {parent?.relationship}</p>
                  <p>Linked children: {linkedStudents.map(s => `${s.firstName} ${s.lastName} (${s.studentId})`).join(', ')}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {}
          {childData.unreadNotifs.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Bell size={18} />Notifications <span className="rounded-full bg-blue-500 px-2 py-0.5 text-xs font-semibold text-white">{childData.unreadNotifs.length}</span></CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {childData.unreadNotifs.map(n => (
                  <div key={n.id} className="flex items-start gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0">
                    <div className={`mt-0.5 h-2 w-2 rounded-full shrink-0 ${n.type === 'success' ? 'bg-emerald-500' : n.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'}`} />
                    <div><p className="text-sm font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{n.message}</p></div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
