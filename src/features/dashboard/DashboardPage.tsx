import { useMemo } from 'react'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { GraduationCap, Users, BookOpen, Building2, CalendarCheck, Wallet, TrendingUp } from 'lucide-react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, Legend } from 'recharts'
import { formatCurrency, formatDate, percent } from '@/lib/utils'
import { Badge, statusVariant } from '@/components/ui/badge'

const COLORS = ['#2563eb', '#0f766e', '#d97706', '#7c3aed', '#dc2626', '#0891b2']

export function DashboardPage() {
  const { students, teachers, courses, departments, attendance, payments, announcements, enrollments, grades, examinations, timetables, classrooms } = useAppStore()

  const stats = useMemo(() => {
    const activeStudents = students.filter(s => s.status === 'Active').length
    const today = '2026-10-31'
    const todayAtt = attendance.filter(a => a.date === today)
    const present = todayAtt.filter(a => a.status === 'Present' || a.status === 'Late').length
    const attRate = todayAtt.length ? Math.round((present / todayAtt.length) * 100) : 0
    const totalCollected = payments.filter(p => p.status === 'Paid' || p.status === 'Partial').reduce((sum, p) => sum + p.amount, 0)
    const totalExpected = students.length * 22800
    const outstanding = Math.max(0, totalExpected - totalCollected)
    return { activeStudents, teachers: teachers.length, courses: courses.length, departments: departments.length, attRate, outstanding }
  }, [students, teachers, courses, departments, attendance, payments])

  const enrollmentTrend = [
    { month: 'May', students: 18 }, { month: 'Jun', students: 26 }, { month: 'Jul', students: 31 }, { month: 'Aug', students: 42 }, { month: 'Sep', students: 50 }, { month: 'Oct', students: 58 },
  ]

  const deptDistribution = useMemo(() => departments.map(d => ({ name: d.code, value: students.filter(s => s.departmentId === d.id).length })), [departments, students])

  const attendanceOverview = useMemo(() => {
    const days = ['2026-10-27','2026-10-28','2026-10-29','2026-10-30','2026-10-31']
    return days.map(d => {
      const rows = attendance.filter(a => a.date === d)
      return { day: formatDate(d).slice(0,6), Present: rows.filter(r=>r.status==='Present').length, Absent: rows.filter(r=>r.status==='Absent').length, Late: rows.filter(r=>r.status==='Late').length }
    })
  }, [attendance])

  const performanceByDept = useMemo(() => {
    return departments.map(d => {
      const deptCourseIds = courses.filter(c => c.departmentId === d.id).map(c => c.id)
      const deptExamIds = examinations.filter(e => deptCourseIds.includes(e.courseId)).map(e => e.id)
      const deptGrades = grades.filter(g => deptExamIds.includes(g.examId))
      const avg = deptGrades.length ? Math.round(deptGrades.reduce((s,g) => {
        const exam = examinations.find(e=>e.id===g.examId); return s + (exam ? (g.marks/exam.maxMarks)*100 : 0)
      },0) / deptGrades.length) : 0
      return { dept: d.code, average: avg }
    })
  }, [departments, courses, examinations, grades])

  const revenueOverview = [
    { month: 'May', collected: 185000, outstanding: 95000 },
    { month: 'Jun', collected: 240000, outstanding: 110000 },
    { month: 'Jul', collected: 310000, outstanding: 130000 },
    { month: 'Aug', collected: 420000, outstanding: 150000 },
    { month: 'Sep', collected: 560000, outstanding: 210000 },
    { month: 'Oct', collected: 640000, outstanding: 245000 },
  ]

  const recentStudents = [...students].sort((a,b)=>b.enrollmentDate.localeCompare(a.enrollmentDate)).slice(0,5)
  const recentPayments = [...payments].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5)
  const upcomingExams = examinations.filter(e => e.status === 'Scheduled' || e.date >= '2026-10-31').sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5)
  const todayClasses = timetables.filter(t => t.day === 'Friday').slice(0,5)

  const getDept = (id: string) => departments.find(d=>d.id===id)?.name || '—'
  const getCourse = (id: string) => courses.find(c=>c.id===id)
  const getStudent = (id: string) => { const s = students.find(x=>x.id===id); return s ? `${s.firstName} ${s.lastName}` : '—' }
  const getTeacher = (id: string) => { const t = teachers.find(x=>x.id===id); return t ? `${t.firstName} ${t.lastName}` : '—' }
  const getRoom = (id: string) => classrooms.find(c=>c.id===id)?.name || '—'

  return (
    <div className="space-y-6">
      <PageHeader title="Executive Dashboard" description="Overview of Zion Technology College academic and operational performance." breadcrumbs={[{label:'Home'},{label:'Dashboard'}]} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard title="Total Students" value={students.length} icon={GraduationCap} trend={12} tone="blue" />
        <StatCard title="Total Teachers" value={teachers.length} icon={Users} trend={4} tone="green" />
        <StatCard title="Total Courses" value={courses.length} icon={BookOpen} trend={8} tone="violet" />
        <StatCard title="Active Departments" value={departments.filter(d=>d.status==='Active').length} icon={Building2} trend={0} trendLabel="no change" tone="amber" />
        <StatCard title="Today's Attendance" value={`${stats.attRate}%`} icon={CalendarCheck} trend={2.5} tone="green" />
        <StatCard title="Outstanding Payments" value={formatCurrency(stats.outstanding)} icon={Wallet} trend={-3.2} trendLabel="vs last month" tone="rose" />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Student Enrollment Trends</CardTitle><CardDescription>Monthly enrollment growth for the 2026/2027 intake period.</CardDescription></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={enrollmentTrend} margin={{left:0,right:10,top:10,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{fontSize:12}} />
                <YAxis tick={{fontSize:12}} />
                <Tooltip />
                <Line type="monotone" dataKey="students" stroke="#2563eb" strokeWidth={2.5} dot={{r:3}} />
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

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Attendance Overview</CardTitle><CardDescription>Daily attendance status for the current week.</CardDescription></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceOverview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{fontSize:12}} />
                <YAxis tick={{fontSize:12}} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Present" fill="#16a34a" radius={[4,4,0,0]} />
                <Bar dataKey="Late" fill="#d97706" radius={[4,4,0,0]} />
                <Bar dataKey="Absent" fill="#dc2626" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Academic Performance by Department</CardTitle><CardDescription>Average score percentage from completed examinations.</CardDescription></CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceByDept} layout="vertical" margin={{left:10}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" domain={[0,100]} tick={{fontSize:12}} />
                <YAxis type="category" dataKey="dept" tick={{fontSize:12}} width={50} />
                <Tooltip formatter={(v)=>`${v}%`} />
                <Bar dataKey="average" fill="#2563eb" radius={[0,4,4,0]} />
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
              <XAxis dataKey="month" tick={{fontSize:12}} />
              <YAxis tick={{fontSize:12}} />
              <Tooltip formatter={(v)=>formatCurrency(Number(v))} />
              <Legend />
              <Area type="monotone" dataKey="collected" stroke="#2563eb" fill="#2563eb" fillOpacity={0.12} />
              <Area type="monotone" dataKey="outstanding" stroke="#d97706" fill="#d97706" fillOpacity={0.10} />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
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
                    <p className="text-sm font-medium text-foreground">{getStudent(p.studentId)}</p>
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
            {announcements.slice(0,5).map(a => (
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
            const present = attendance.filter(a=>a.status==='Present').length
            const absent = attendance.filter(a=>a.status==='Absent').length
            const late = attendance.filter(a=>a.status==='Late').length
            const excused = attendance.filter(a=>a.status==='Excused').length
            const items = [
              { label:'Present', value: present, color:'bg-emerald-500', pct: percent(present,total) },
              { label:'Late', value: late, color:'bg-amber-500', pct: percent(late,total) },
              { label:'Absent', value: absent, color:'bg-red-500', pct: percent(absent,total) },
              { label:'Excused', value: excused, color:'bg-slate-400', pct: percent(excused,total) },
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
