import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Badge, statusVariant } from '@/components/ui/badge'
import { downloadCSV, uid, percent } from '@/lib/utils'
import type { AttendanceStatus } from '@/types'
import { Download } from 'lucide-react'

export function AttendancePage() {
  const { departments, courses, enrollments, students, attendance, settings, add, update } = useAppStore()
  const session = settings.currentSession
  const isStudent = session?.role === 'Student'
  const isTeacher = session?.role === 'Teacher'
  const [deptId, setDeptId] = useState(departments[0]?.id || '')
  const [courseId, setCourseId] = useState('')
  const [date, setDate] = useState('2026-10-31')
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({})
  const [reportCourse, setReportCourse] = useState('')

  const deptCourses = useMemo(() => {
    if (isTeacher && session) return courses.filter(c => c.teacherId === session.userId)
    return courses.filter(c => c.departmentId === deptId)
  }, [courses, deptId, isTeacher, session])
  const selectedCourse = courses.find(c => c.id === (courseId || deptCourses[0]?.id))
  const effectiveCourseId = selectedCourse?.id || ''
  const enrolledStudents = useMemo(() => {
    const ids = enrollments.filter(e => e.courseId === effectiveCourseId && e.status !== 'Withdrawn').map(e => e.studentId)
    return students.filter(s => ids.includes(s.id))
  }, [enrollments, students, effectiveCourseId])

  const existingForSession = useMemo(() => attendance.filter(a => a.courseId === effectiveCourseId && a.date === date), [attendance, effectiveCourseId, date])

  const loadExisting = () => {
    const map: Record<string, AttendanceStatus> = {}
    enrolledStudents.forEach(s => {
      const rec = existingForSession.find(a => a.studentId === s.id)
      map[s.id] = rec?.status || 'Present'
    })
    setMarks(map)
    toast.success('Attendance sheet loaded.')
  }

  const setStatus = (studentId: string, status: AttendanceStatus) => setMarks(m => ({ ...m, [studentId]: status }))

  const save = () => {
    if (!effectiveCourseId) { toast.error('Select a course.'); return }
    if (enrolledStudents.length === 0) { toast.error('No enrolled students for this course.'); return }
    const finalMarks = { ...marks }
    enrolledStudents.forEach(s => { if (!finalMarks[s.id]) finalMarks[s.id] = 'Present' })
    let created = 0, updatedCount = 0
    Object.entries(finalMarks).forEach(([studentId, status]) => {
      const existing = existingForSession.find(a => a.studentId === studentId)
      if (existing) { update('attendance', existing.id, { status }); updatedCount++ }
      else { add('attendance', { id: uid('att'), date, courseId: effectiveCourseId, departmentId: deptId || selectedCourse?.departmentId || '', studentId, status, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); created++ }
    })
    toast.success(`Attendance saved. ${created} new, ${updatedCount} updated.`)
  }

  const today = '2026-10-31'
  const todayAtt = isStudent && session
    ? attendance.filter(a => a.date === today && a.studentId === session.userId)
    : attendance.filter(a => a.date === today)
  const present = todayAtt.filter(a => a.status === 'Present').length
  const absent = todayAtt.filter(a => a.status === 'Absent').length
  const late = todayAtt.filter(a => a.status === 'Late').length
  const myTotal = isStudent && session ? attendance.filter(a => a.studentId === session.userId).length : todayAtt.length
  const rate = isStudent && session
    ? percent(attendance.filter(a => a.studentId === session.userId && (a.status === 'Present' || a.status === 'Late')).length, myTotal)
    : percent(present + late, todayAtt.length)

  const reportRows = useMemo(() => {
    let rows = attendance.filter(a => !reportCourse || a.courseId === reportCourse)
    if (isStudent && session) {
      rows = rows.filter(a => a.studentId === session.userId)
    }
    if (isTeacher && session) {
      const myIds = courses.filter(c => c.teacherId === session.userId).map(c => c.id)
      rows = rows.filter(a => myIds.includes(a.courseId))
    }
    return rows.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0, 200)
  }, [attendance, reportCourse, isStudent, isTeacher, session, courses])

  const exportReport = () => {
    downloadCSV('zion-attendance.csv', reportRows.map(a => {
      const s = students.find(x=>x.id===a.studentId); const c = courses.find(x=>x.id===a.courseId); const d = departments.find(x=>x.id===a.departmentId)
      return { Date:a.date, Student: s?`${s.firstName} ${s.lastName}`:'', Student_ID: s?.studentId||'', Course: c?.code||'', Department: d?.name||'', Status:a.status }
    }))
    toast.success('Attendance CSV exported.')
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance Management" description="Record daily attendance and review attendance reports." breadcrumbs={[{label:'Home'},{label:'Attendance'}]} action={<Button variant="outline" onClick={exportReport}><Download size={16}/>Export CSV</Button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Today's Records</p><p className="mt-2 text-2xl font-semibold">{todayAtt.length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Present</p><p className="mt-2 text-2xl font-semibold text-emerald-600">{present}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Absent / Late</p><p className="mt-2 text-2xl font-semibold"><span className="text-red-600">{absent}</span> <span className="text-muted-foreground text-base">/</span> <span className="text-amber-600">{late}</span></p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Attendance Rate</p><p className="mt-2 text-2xl font-semibold">{rate}%</p></CardContent></Card>
      </div>

      <div className={isStudent ? '' : 'grid gap-6 xl:grid-cols-[420px_1fr]'}>
        {!isStudent && (
        <Card>
          <CardHeader><CardTitle>Record Attendance</CardTitle><CardDescription>Select class context and mark each student.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            {!isTeacher && <div><Label>Department</Label><Select value={deptId} onChange={e=>{setDeptId(e.target.value); setCourseId('')}}><option value="">Select department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>}
            <div><Label>Course</Label><Select value={effectiveCourseId} onChange={e=>setCourseId(e.target.value)}><option value="">Select course</option>{deptCourses.map(c=><option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</Select></div>
            <div><Label>Date</Label><Input type="date" value={date} onChange={e=>setDate(e.target.value)} /></div>
            <div className="flex gap-2"><Button variant="outline" onClick={loadExisting} className="flex-1">Load Sheet</Button><Button onClick={save} className="flex-1">Save Attendance</Button></div>
            <p className="text-xs text-muted-foreground">Tip: Load sheet to prefill existing marks for the selected date and course.</p>
          </CardContent>
        </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>{isStudent ? 'My Attendance History' : 'Attendance Sheet'}</CardTitle>
            <CardDescription>{isStudent ? 'Your personal attendance records across all courses.' : selectedCourse ? `${selectedCourse.code} - ${selectedCourse.name}` : 'Select a course'} {!isStudent && `· ${date}`}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                {isStudent ? (
                  <>
                    <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Course</th><th className="py-2">Status</th></tr></thead>
                    <tbody>
                      {reportRows.slice(0, 50).map(a => {
                        const c = courses.find(x => x.id === a.courseId)
                        return (
                          <tr key={a.id} className="border-b border-border/60">
                            <td className="py-3 pr-4">{a.date}</td>
                            <td className="py-3 pr-4">{c?.code} - {c?.name}</td>
                            <td className="py-3"><Badge variant={statusVariant(a.status)}>{a.status}</Badge></td>
                          </tr>
                        )
                      })}
                      {reportRows.length === 0 && <tr><td colSpan={3} className="py-10 text-center text-muted-foreground">No attendance records found.</td></tr>}
                    </tbody>
                  </>
                ) : (
                  <>
                    <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">ID</th><th className="py-2">Status</th></tr></thead>
                    <tbody>
                      {enrolledStudents.map(s => {
                        const existing = existingForSession.find(a => a.studentId === s.id)
                        const value = marks[s.id] || existing?.status || 'Present'
                        return (
                          <tr key={s.id} className="border-b border-border/60">
                            <td className="py-3 pr-4 font-medium">{s.firstName} {s.lastName}</td>
                            <td className="py-3 pr-4 text-muted-foreground">{s.studentId}</td>
                            <td className="py-3">
                              <div className="flex flex-wrap gap-2">
                                {(['Present','Absent','Late','Excused'] as AttendanceStatus[]).map(st => (
                                  <button key={st} onClick={() => setStatus(s.id, st)} className={`rounded-md px-2.5 py-1 text-xs font-medium border ${value===st ? (st==='Present'?'bg-emerald-50 text-emerald-700 border-emerald-200':st==='Absent'?'bg-red-50 text-red-700 border-red-200':st==='Late'?'bg-amber-50 text-amber-700 border-amber-200':'bg-slate-100 text-slate-700 border-slate-200') : 'border-border text-muted-foreground hover:bg-muted'}`}>{st}</button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                      {enrolledStudents.length === 0 && <tr><td colSpan={3} className="py-10 text-center text-muted-foreground">No enrolled students found for this course.</td></tr>}
                    </tbody>
                  </>
                )}
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {!isStudent && (
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4"><div><CardTitle>Attendance Records</CardTitle><CardDescription>Recent attendance records across courses.</CardDescription></div>
          <div className="w-64"><Select value={reportCourse} onChange={e=>setReportCourse(e.target.value)}><option value="">All Courses</option>{courses.map(c=><option key={c.id} value={c.id}>{c.code}</option>)}</Select></div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">Course</th><th className="py-2">Status</th></tr></thead><tbody>
            {reportRows.slice(0,30).map(a=>{const s=students.find(x=>x.id===a.studentId); const c=courses.find(x=>x.id===a.courseId); return <tr key={a.id} className="border-b border-border/60"><td className="py-3 pr-4">{a.date}</td><td className="py-3 pr-4">{s?`${s.firstName} ${s.lastName}`:'—'}</td><td className="py-3 pr-4">{c?.code}</td><td className="py-3"><Badge variant={statusVariant(a.status)}>{a.status}</Badge></td></tr>})}
          </tbody></table></div>
        </CardContent>
      </Card>
      )}
    </div>
  )
}
