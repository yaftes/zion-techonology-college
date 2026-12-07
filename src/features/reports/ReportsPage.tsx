import { useMemo, useState } from 'react'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { downloadCSV, formatCurrency, percent } from '@/lib/utils'
import { Download } from 'lucide-react'
import { toast } from 'sonner'

export function ReportsPage() {
  const { students, teachers, departments, programs, courses, enrollments, examinations, grades, attendance, payments, settings } = useAppStore()
  const [dept, setDept] = useState('')
  const [course, setCourse] = useState('')

  const filteredStudents = useMemo(()=>students.filter(s=>!dept||s.departmentId===dept),[students,dept])
  const filteredEnrollments = useMemo(()=>enrollments.filter(e=>!course||e.courseId===course),[enrollments,course])
  const filteredAttendance = useMemo(()=>attendance.filter(a=>(!dept||a.departmentId===dept)&&(!course||a.courseId===course)),[attendance,dept,course])
  const filteredPayments = useMemo(()=>payments.filter(p=>!dept||students.find(s=>s.id===p.studentId)?.departmentId===dept),[payments,students,dept])

  const gpaLike = (studentId:string) => {
    const gs = grades.filter(g=>g.studentId===studentId)
    if (!gs.length) return 0
    const avg = gs.reduce((sum,g)=>{const ex=examinations.find(e=>e.id===g.examId); return sum + (ex? (g.marks/ex.maxMarks)*100:0)},0)/gs.length
    return Math.round((avg/25)*100)/100
  }

  const reportRows = {
    students: filteredStudents.map(s=>({Student_ID:s.studentId,Name:`${s.firstName} ${s.lastName}`,Department:departments.find(d=>d.id===s.departmentId)?.name||'',Program:programs.find(p=>p.id===s.programId)?.name||'',Academic_Year:s.academicYear,Status:s.status})),
    academic: filteredEnrollments.map(e=>{const s=students.find(x=>x.id===e.studentId); const c=courses.find(x=>x.id===e.courseId); return {Student:s?`${s.firstName} ${s.lastName}`:'',Course:c?.name||'',Course_Code:c?.code||'',Semester:e.semester,Status:e.status}}),
    attendance: filteredAttendance.map(a=>{const s=students.find(x=>x.id===a.studentId); const c=courses.find(x=>x.id===a.courseId); return {Date:a.date,Student:s?`${s.firstName} ${s.lastName}`:'',Course:c?.code||'',Status:a.status}}),
    finance: filteredPayments.map(p=>{const s=students.find(x=>x.id===p.studentId); return {Payment_ID:p.paymentId,Student:s?`${s.firstName} ${s.lastName}`:'',Type:p.feeType,Amount:p.amount,Date:p.date,Status:p.status}})
  }

  const exportReport = (key: keyof typeof reportRows, name: string) => { downloadCSV(name, reportRows[key] as any); toast.success('Report exported.') }

  const deptPerf = departments.map(d=>{
    const deptCourseIds = courses.filter(c=>c.departmentId===d.id).map(c=>c.id)
    const examIds = examinations.filter(e=>deptCourseIds.includes(e.courseId)).map(e=>e.id)
    const gs = grades.filter(g=>examIds.includes(g.examId))
    const avg = gs.length ? Math.round(gs.reduce((s,g)=>{const ex=examinations.find(e=>e.id===g.examId); return s + (ex?(g.marks/ex.maxMarks)*100:0)},0)/gs.length) : 0
    return { name:d.name, avg }
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Reports & Analytics" description="Generate operational, academic, attendance, and financial reports." breadcrumbs={[{label:'Home'},{label:'Reports'}]} />

      <Card>
        <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full sm:w-64"><Label>Department</Label><Select value={dept} onChange={e=>setDept(e.target.value)}><option value="">All Departments</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
          <div className="w-full sm:w-64"><Label>Course</Label><Select value={course} onChange={e=>setCourse(e.target.value)}><option value="">All Courses</option>{courses.map(c=><option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</Select></div>
          <div className="text-sm text-muted-foreground sm:ml-auto">Academic Year: <span className="font-medium text-foreground">{settings.academicYear}</span></div>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Student Reports</CardTitle><CardDescription>Registration, department, and status breakdown.</CardDescription></div><Button variant="outline" size="sm" onClick={()=>exportReport('students','zion-student-report.csv')}><Download size={15}/>CSV</Button></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Total Students</p><p className="text-xl font-semibold">{filteredStudents.length}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Active Students</p><p className="text-xl font-semibold">{filteredStudents.filter(s=>s.status==='Active').length}</p></div>
            </div>
            <div className="space-y-2">{departments.map(d=>{const count=filteredStudents.filter(s=>s.departmentId===d.id).length; return <div key={d.id} className="flex items-center justify-between border-b border-border/60 pb-2"><span>{d.name}</span><span className="font-medium">{count}</span></div>})}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Academic Reports</CardTitle><CardDescription>Enrollment and performance summary.</CardDescription></div><Button variant="outline" size="sm" onClick={()=>exportReport('academic','zion-academic-report.csv')}><Download size={15}/>CSV</Button></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Enrollments</p><p className="text-xl font-semibold">{filteredEnrollments.length}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Avg Performance</p><p className="text-xl font-semibold">{Math.round(deptPerf.reduce((s,d)=>s+d.avg,0)/(deptPerf.length||1))}%</p></div>
            </div>
            <div className="space-y-2">{deptPerf.map(d=><div key={d.name} className="flex items-center justify-between border-b border-border/60 pb-2"><span>{d.name}</span><span className="font-medium">{d.avg}%</span></div>)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Attendance Reports</CardTitle><CardDescription>Attendance distribution and rate.</CardDescription></div><Button variant="outline" size="sm" onClick={()=>exportReport('attendance','zion-attendance-report.csv')}><Download size={15}/>CSV</Button></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {(()=>{ const total=filteredAttendance.length||1; const p=filteredAttendance.filter(a=>a.status==='Present').length; const a=filteredAttendance.filter(a=>a.status==='Absent').length; const l=filteredAttendance.filter(a=>a.status==='Late').length; const e=filteredAttendance.filter(a=>a.status==='Excused').length; return <div className="space-y-2">
              {[['Present',p],['Late',l],['Absent',a],['Excused',e]].map(([k,v])=><div key={k as string} className="flex items-center justify-between border-b border-border/60 pb-2"><span>{k}</span><span className="font-medium">{v as number} ({percent(v as number,total)}%)</span></div>)}
              <div className="rounded-lg bg-muted/40 p-3 mt-2"><p className="text-muted-foreground">Overall Rate (Present + Late)</p><p className="text-xl font-semibold">{percent(p+l,total)}%</p></div>
            </div> })()}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Financial Reports</CardTitle><CardDescription>Collections and outstanding balances.</CardDescription></div><Button variant="outline" size="sm" onClick={()=>exportReport('finance','zion-finance-report.csv')}><Download size={15}/>CSV</Button></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {(()=>{ const collected=filteredPayments.filter(p=>p.status==='Paid'||p.status==='Partial').reduce((s,p)=>s+p.amount,0); const expected=filteredStudents.length*22800; const outstanding=Math.max(0,expected-collected); return <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-border/60 pb-2"><span>Expected Revenue</span><span className="font-medium">{formatCurrency(expected)}</span></div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2"><span>Collected</span><span className="font-medium text-emerald-600">{formatCurrency(collected)}</span></div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2"><span>Outstanding</span><span className="font-medium text-amber-600">{formatCurrency(outstanding)}</span></div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2"><span>Transactions</span><span className="font-medium">{filteredPayments.length}</span></div>
            </div> })()}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Printable Summary</CardTitle><CardDescription>A clean snapshot report for administration.</CardDescription></CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border p-6 bg-card">
            <div className="flex items-start justify-between border-b border-border pb-4 mb-4">
              <div><h3 className="text-lg font-semibold">Zion Technology College</h3><p className="text-sm text-muted-foreground">Institutional Performance Summary · {settings.academicYear}</p></div>
              <Button variant="outline" onClick={()=>window.print()}><Download size={16}/>Print</Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div><p className="text-muted-foreground">Students</p><p className="text-xl font-semibold">{students.length}</p></div>
              <div><p className="text-muted-foreground">Teachers</p><p className="text-xl font-semibold">{teachers.length}</p></div>
              <div><p className="text-muted-foreground">Courses</p><p className="text-xl font-semibold">{courses.length}</p></div>
              <div><p className="text-muted-foreground">Collected Revenue</p><p className="text-xl font-semibold">{formatCurrency(payments.filter(p=>p.status!=='Pending').reduce((s,p)=>s+p.amount,0))}</p></div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
