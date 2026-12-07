import { useParams, Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Avatar } from '@/components/common/Avatar'
import { formatDate, formatCurrency, percent } from '@/lib/utils'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'

export function StudentProfilePage() {
  const { id } = useParams()
  const { students, departments, programs, courses, enrollments, attendance, examinations, grades, payments } = useAppStore()
  const [tab, setTab] = useState('overview')
  const student = students.find(s => s.id === id)

  const dept = departments.find(d => d.id === student?.departmentId)
  const prog = programs.find(p => p.id === student?.programId)
  const myEnrollments = enrollments.filter(e => e.studentId === id)
  const myCourses = courses.filter(c => myEnrollments.some(e => e.courseId === c.id))
  const myAttendance = attendance.filter(a => a.studentId === id)
  const myGrades = grades.filter(g => g.studentId === id)
  const myPayments = payments.filter(p => p.studentId === id)

  const gpa = useMemo(() => {
    if (!myGrades.length) return 0
    // simple GPA: average percentage mapped to 4.0
    const avgPct = myGrades.reduce((s,g) => { const ex = examinations.find(e=>e.id===g.examId); return s + (ex ? (g.marks / ex.maxMarks) * 100 : 0) }, 0) / myGrades.length
    return Math.round((avgPct / 25) * 100) / 100
  }, [myGrades, examinations])

  const gradeChart = useMemo(() => myGrades.map(g => {
    const ex = examinations.find(e=>e.id===g.examId); const c = courses.find(x=>x.id===g.courseId)
    return { name: ex?.type || 'Exam', score: ex ? Math.round((g.marks/ex.maxMarks)*100) : 0, course: c?.code || '' }
  }).slice(0,8), [myGrades, examinations, courses])

  if (!student) return <div className="space-y-4"><PageHeader title="Student Not Found" breadcrumbs={[{label:'Students'},{label:'Not Found'}]} /><Card><CardContent className="p-8 text-center text-muted-foreground">Student not found. <Link to="/students" className="text-blue-600 underline">Back to students</Link></CardContent></Card></div>

  const attTotal = myAttendance.length || 1
  const attPresent = myAttendance.filter(a=>a.status==='Present' || a.status==='Late').length
  const totalPaid = myPayments.filter(p=>p.status==='Paid'||p.status==='Partial').reduce((s,p)=>s+p.amount,0)
  const totalFees = 22800

  const tabs = ['overview','courses','attendance','grades','payments']

  return (
    <div className="space-y-6">
      <PageHeader title={`${student.firstName} ${student.lastName}`} description={`${student.studentId} · ${dept?.name || ''}`} breadcrumbs={[{label:'Home'},{label:'Students'},{label:student.studentId}]} />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center">
              <Avatar name={`${student.firstName} ${student.lastName}`} size={72} className="mb-4" />
              <h2 className="text-lg font-semibold">{student.firstName} {student.middleName} {student.lastName}</h2>
              <p className="text-sm text-muted-foreground">{student.studentId}</p>
              <div className="mt-2"><Badge variant={statusVariant(student.status)}>{student.status}</Badge></div>
            </div>
            <div className="mt-6 space-y-3 text-sm">
              {[
                ['Email', student.email], ['Phone', student.phone], ['Gender', student.gender], ['Date of Birth', formatDate(student.dateOfBirth)],
                ['Department', dept?.name || '—'], ['Program', prog?.name || '—'], ['Academic Year', student.academicYear], ['Semester', student.semester],
                ['Enrollment Date', formatDate(student.enrollmentDate)], ['Address', student.address], ['Nationality', student.nationality],
              ].map(([k,v]) => <div key={k} className="flex justify-between gap-4 border-b border-border/60 pb-2 last:border-0"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium text-foreground">{v}</span></div>)}
            </div>
            <div className="mt-6 border-t border-border pt-4">
              <p className="text-sm font-semibold mb-2">Emergency Contact</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span>{student.emergencyName || '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Relationship</span><span>{student.emergencyRelation || '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Phone</span><span>{student.emergencyPhone || '—'}</span></div>
              </div>
            </div>
          </CardContent>
        </Card>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 border-b border-border pb-2">
            {tabs.map(t => <button key={t} onClick={()=>setTab(t)} className={`rounded-md px-3 py-2 text-sm font-medium capitalize ${tab===t?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-muted'}`}>{t}</button>)}
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">GPA (est.)</p><p className="mt-2 text-2xl font-semibold">{gpa.toFixed(2)}</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Attendance Rate</p><p className="mt-2 text-2xl font-semibold">{percent(attPresent, attTotal)}%</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Balance Due</p><p className="mt-2 text-2xl font-semibold">{formatCurrency(Math.max(0,totalFees-totalPaid))}</p></CardContent></Card>
              </div>
              <Card>
                <CardHeader><CardTitle>Academic Performance</CardTitle></CardHeader>
                <CardContent className="h-72">
                  {gradeChart.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={gradeChart}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="course" tick={{fontSize:12}} /><YAxis domain={[0,100]} tick={{fontSize:12}} /><Tooltip formatter={(v)=>`${v}%`} /><Bar dataKey="score" fill="#2563eb" radius={[4,4,0,0]} /></BarChart>
                    </ResponsiveContainer>
                  ) : <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No grade records yet.</div>}
                </CardContent>
              </Card>
            </div>
          )}

          {tab === 'courses' && (
            <Card><CardHeader><CardTitle>Enrolled Courses</CardTitle></CardHeader><CardContent>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">Semester</th><th className="py-2">Status</th></tr></thead><tbody>
                {myEnrollments.map(e => { const c = courses.find(x=>x.id===e.courseId); return <tr key={e.id} className="border-b border-border/60"><td className="py-3 pr-4 font-medium">{c?.name||'—'}</td><td className="py-3 pr-4">{c?.code||'—'}</td><td className="py-3 pr-4">{e.semester}</td><td className="py-3"><Badge variant={statusVariant(e.status)}>{e.status}</Badge></td></tr> })}
                {myEnrollments.length===0 && <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No enrollments found.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}

          {tab === 'attendance' && (
            <Card><CardHeader><CardTitle>Attendance History</CardTitle></CardHeader><CardContent>
              <div className="mb-4 text-sm text-muted-foreground">Present/Late: <span className="font-medium text-foreground">{attPresent}</span> / {myAttendance.length} sessions ({percent(attPresent,attTotal)}%)</div>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Course</th><th className="py-2">Status</th></tr></thead><tbody>
                {myAttendance.slice(0,20).map(a => { const c = courses.find(x=>x.id===a.courseId); return <tr key={a.id} className="border-b border-border/60"><td className="py-3 pr-4">{formatDate(a.date)}</td><td className="py-3 pr-4">{c?.code} - {c?.name}</td><td className="py-3"><Badge variant={statusVariant(a.status)}>{a.status}</Badge></td></tr> })}
                {myAttendance.length===0 && <tr><td colSpan={3} className="py-8 text-center text-muted-foreground">No attendance records.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}

          {tab === 'grades' && (
            <Card><CardHeader><CardTitle>Examination Results</CardTitle></CardHeader><CardContent>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Exam</th><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Marks</th><th className="py-2">Percentage</th></tr></thead><tbody>
                {myGrades.map(g => { const ex = examinations.find(e=>e.id===g.examId); const c = courses.find(x=>x.id===g.courseId); const pct = ex ? Math.round((g.marks/ex.maxMarks)*100) : 0; return <tr key={g.id} className="border-b border-border/60"><td className="py-3 pr-4">{ex?.name||'—'}</td><td className="py-3 pr-4">{c?.code||'—'}</td><td className="py-3 pr-4">{g.marks} / {ex?.maxMarks||'—'}</td><td className="py-3 font-medium">{pct}%</td></tr> })}
                {myGrades.length===0 && <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No grades recorded.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}

          {tab === 'payments' && (
            <Card><CardHeader><CardTitle>Payment History</CardTitle></CardHeader><CardContent>
              <div className="mb-4 grid gap-4 sm:grid-cols-3 text-sm">
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Total Fees</p><p className="font-semibold">{formatCurrency(totalFees)}</p></div>
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Amount Paid</p><p className="font-semibold text-emerald-600">{formatCurrency(totalPaid)}</p></div>
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Balance</p><p className="font-semibold text-amber-600">{formatCurrency(Math.max(0,totalFees-totalPaid))}</p></div>
              </div>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Payment ID</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Date</th><th className="py-2">Status</th></tr></thead><tbody>
                {myPayments.map(p => <tr key={p.id} className="border-b border-border/60"><td className="py-3 pr-4">{p.paymentId}</td><td className="py-3 pr-4">{p.feeType}</td><td className="py-3 pr-4">{formatCurrency(p.amount)}</td><td className="py-3 pr-4">{formatDate(p.date)}</td><td className="py-3"><Badge variant={statusVariant(p.status)}>{p.status}</Badge></td></tr>)}
                {myPayments.length===0 && <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">No payments recorded.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}
        </div>
      </div>
    </div>
  )
}
