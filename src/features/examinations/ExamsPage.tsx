import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Badge, statusVariant } from '@/components/ui/badge'
import { DataTable } from '@/components/common/DataTable'
import { uid, formatDate } from '@/lib/utils'
import type { Examination, Grade } from '@/types'

const emptyExam = { name:'', courseId:'', type:'Quiz', date: new Date().toISOString().slice(0,10), maxMarks:100, academicYear:'2026/2027', semester:'Semester I', status:'Scheduled' }

function letterGrade(pct: number, scale: {grade:string;min:number;max:number}[]) {
  const found = scale.find(s => pct >= s.min && pct <= s.max)
  return found?.grade || 'F'
}

export function ExamsPage() {
  const { examinations, courses, students, enrollments, grades, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isStudent = session?.role === 'Student'
  const isTeacher = session?.role === 'Teacher'
  const isReadOnly = isStudent
  const [tab, setTab] = useState<'exams'|'grading'|'results'>('exams')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Examination|null>(null)
  const [form, setForm] = useState<any>(emptyExam)
  const [confirmId, setConfirmId] = useState<string|null>(null)
  const [gradeExamId, setGradeExamId] = useState(examinations[0]?.id || '')
  const [marks, setMarks] = useState<Record<string, string>>({})

  const visibleExams = useMemo(() => {
    if (isStudent && session) {
      const myEnrolledCourseIds = enrollments
        .filter(e => e.studentId === session.userId && e.status !== 'Withdrawn')
        .map(e => e.courseId)
      return examinations.filter(e => myEnrolledCourseIds.includes(e.courseId))
    }
    if (isTeacher && session) {
      const myAssignedCourseIds = courses
        .filter(c => c.teacherId === session.userId)
        .map(c => c.id)
      return examinations.filter(e => myAssignedCourseIds.includes(e.courseId))
    }
    return examinations
  }, [examinations, enrollments, courses, session, isStudent, isTeacher])
  const courseName = (id:string) => { const c=courses.find(x=>x.id===id); return c?`${c.code} - ${c.name}`:'—' }
  const openAdd = () => { setEditing(null); setForm({...emptyExam, courseId:courses[0]?.id||''}); setOpen(true) }
  const openEdit = (e:Examination) => { setEditing(e); setForm({...e}); setOpen(true) }
  const submit = (e:React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.courseId) { toast.error('Name and course are required.'); return }
    const course = courses.find(c=>c.id===form.courseId)
    const payload = { ...form, maxMarks: Number(form.maxMarks), semester: course?.semester || form.semester }
    if (editing) { update('examinations', editing.id, payload); toast.success('Examination updated.') }
    else { add('examinations', { ...payload, id: uid('exm'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); toast.success('Examination created.') }
    setOpen(false)
  }

  const selectedExam = examinations.find(e=>e.id===gradeExamId) || examinations[0]
  const selectedCourseEnrollments = useMemo(() => selectedExam ? enrollments.filter(e=>e.courseId===selectedExam.courseId && e.status !== 'Withdrawn') : [], [enrollments, selectedExam])
  const gradeRows = useMemo(() => selectedCourseEnrollments.map(e => {
    const s = students.find(x=>x.id===e.studentId)
    const g = grades.find(x=>x.examId===selectedExam?.id && x.studentId===e.studentId)
    return { studentId: e.studentId, name: s?`${s.firstName} ${s.lastName}`:'Unknown', studentCode: s?.studentId||'—', marks: g?.marks ?? '' , gradeId: g?.id }
  }), [selectedCourseEnrollments, students, grades, selectedExam])

  const loadMarks = () => {
    const m: Record<string,string> = {}
    gradeRows.forEach(r => { m[r.studentId] = r.marks === '' ? '' : String(r.marks) })
    setMarks(m)
    toast.success('Grade sheet loaded.')
  }

  const saveGrades = () => {
    if (!selectedExam) return
    let created=0, updatedCount=0
    for (const row of gradeRows) {
      const raw = marks[row.studentId]
      if (raw === undefined || raw === '') continue
      const val = Number(raw)
      if (Number.isNaN(val) || val < 0 || val > selectedExam.maxMarks) { toast.error(`Invalid marks for ${row.name}.`); return }
      const existing = grades.find(g=>g.examId===selectedExam.id && g.studentId===row.studentId)
      if (existing) { update('grades', existing.id, { marks: val }); updatedCount++ }
      else { add('grades', { id: uid('grd'), examId: selectedExam.id, studentId: row.studentId, courseId: selectedExam.courseId, marks: val, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as Grade); created++ }
    }
    toast.success(`Grades saved. ${created} new, ${updatedCount} updated.`)
  }

  const results = useMemo(() => {
    let gradeList = grades
    if (isStudent && session) {
      gradeList = grades.filter(g => g.studentId === session.userId)
    }
    return gradeList.map(g => {
      const exam = examinations.find(e=>e.id===g.examId)
      const student = students.find(s=>s.id===g.studentId)
      const course = courses.find(c=>c.id===g.courseId)
      const pct = exam ? Math.round((g.marks / exam.maxMarks) * 100) : 0
      return { id:g.id, student: student?`${student.firstName} ${student.lastName}`:'—', studentId: student?.studentId||'—', exam: exam?.name||'—', course: course?.code||'—', marks: g.marks, max: exam?.maxMarks||0, pct, letter: letterGrade(pct, settings.gradingScale) }
    }).sort((a,b)=>b.pct-a.pct)
  }, [grades, examinations, students, courses, settings.gradingScale, isStudent, session])

  const columns = [
    { key:'name', header:'Exam', render:(e:Examination)=><div><p className="font-medium">{e.name}</p><p className="text-xs text-muted-foreground">{courseName(e.courseId)}</p></div> },
    { key:'type', header:'Type', render:(e:Examination)=><Badge variant="info">{e.type}</Badge> },
    { key:'date', header:'Date', render:(e:Examination)=>formatDate(e.date) },
    { key:'maxMarks', header:'Max Marks' },
    { key:'status', header:'Status', render:(e:Examination)=><Badge variant={statusVariant(e.status)}>{e.status}</Badge> },
    { key:'actions', header:'Actions', render:(e:Examination)=><div className="flex gap-1">{!isReadOnly && <><button onClick={()=>openEdit(e)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(e.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></>}</div> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Exams & Grades" description="Manage examinations, enter marks, and review academic results." breadcrumbs={[{label:'Home'},{label:'Exams & Grades'}]} action={tab==='exams' && !isReadOnly ? <Button onClick={openAdd}><Plus size={16}/>Create Exam</Button> : undefined} />
      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {[['exams','Examinations'],['grading','Grade Entry'],['results','Results']].filter(([k]) => !(isStudent && k === 'grading')).map(([k,l]) => <button key={k} onClick={()=>setTab(k as any)} className={`rounded-md px-3 py-2 text-sm font-medium ${tab===k?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-muted'}`}>{l}</button>)}
      </div>

      {tab === 'exams' && <DataTable data={visibleExams} columns={columns} searchPlaceholder="Search exams..." searchKeys={['name','type','status']} />}

      {tab === 'grading' && (
        <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
          <Card><CardHeader><CardTitle>Grade Entry</CardTitle><CardDescription>Select an examination and enter marks.</CardDescription></CardHeader><CardContent className="space-y-4">
            <div><Label>Examination</Label><Select value={selectedExam?.id||''} onChange={e=>{setGradeExamId(e.target.value); setMarks({})}}>{examinations.map(ex=><option key={ex.id} value={ex.id}>{ex.name}</option>)}</Select></div>
            {selectedExam && <div className="rounded-lg bg-muted/40 p-3 text-sm space-y-1"><div className="flex justify-between"><span className="text-muted-foreground">Course</span><span className="font-medium">{courseName(selectedExam.courseId)}</span></div><div className="flex justify-between"><span className="text-muted-foreground">Max Marks</span><span className="font-medium">{selectedExam.maxMarks}</span></div><div className="flex justify-between"><span className="text-muted-foreground">Type</span><span className="font-medium">{selectedExam.type}</span></div></div>}
            <div className="flex gap-2"><Button variant="outline" className="flex-1" onClick={loadMarks}>Load Students</Button><Button className="flex-1" onClick={saveGrades}>Save Grades</Button></div>
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Marks Sheet</CardTitle><CardDescription>{selectedExam?.name || 'Select an exam'}</CardDescription></CardHeader><CardContent>
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">ID</th><th className="py-2 pr-4">Marks (/{selectedExam?.maxMarks||0})</th><th className="py-2">Grade</th></tr></thead><tbody>
              {gradeRows.map(r => { const val = marks[r.studentId] ?? (r.marks===''?'':String(r.marks)); const pct = val !== '' && selectedExam ? Math.round((Number(val)/selectedExam.maxMarks)*100) : null; return (
                <tr key={r.studentId} className="border-b border-border/60"><td className="py-3 pr-4 font-medium">{r.name}</td><td className="py-3 pr-4 text-muted-foreground">{r.studentCode}</td><td className="py-3 pr-4"><Input type="number" min={0} max={selectedExam?.maxMarks||100} value={val} onChange={e=>setMarks(m=>({...m,[r.studentId]:e.target.value}))} className="w-28 h-9" /></td><td className="py-3">{pct===null?'—':<span className="font-medium">{letterGrade(pct, settings.gradingScale)} <span className="text-muted-foreground font-normal">({pct}%)</span></span>}</td></tr>
              ) })}
              {gradeRows.length===0 && <tr><td colSpan={4} className="py-10 text-center text-muted-foreground">No enrolled students for this exam course.</td></tr>}
            </tbody></table></div>
          </CardContent></Card>
        </div>
      )}

      {tab === 'results' && (
        <Card><CardHeader><CardTitle>{isStudent ? 'My Results' : 'Grade Results'}</CardTitle><CardDescription>{isStudent ? 'Your personal examination results.' : 'All recorded examination results.'}</CardDescription></CardHeader><CardContent>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground">
            {!isStudent && <th className="py-2 pr-4">Student</th>}
            <th className="py-2 pr-4">Exam</th><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Marks</th><th className="py-2 pr-4">%</th><th className="py-2">Grade</th></tr></thead><tbody>
            {results.map(r => <tr key={r.id} className="border-b border-border/60">
              {!isStudent && <td className="py-3 pr-4"><div><p className="font-medium">{r.student}</p><p className="text-xs text-muted-foreground">{r.studentId}</p></div></td>}
              <td className="py-3 pr-4">{r.exam}</td><td className="py-3 pr-4">{r.course}</td><td className="py-3 pr-4">{r.marks}/{r.max}</td><td className="py-3 pr-4">{r.pct}%</td><td className="py-3"><Badge variant={r.pct>=50?'success':'danger'}>{r.letter}</Badge></td></tr>)}
            {results.length===0 && <tr><td colSpan={isStudent ? 5 : 6} className="py-10 text-center text-muted-foreground">No grade results yet.</td></tr>}
          </tbody></table></div>
        </CardContent></Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-lg"><DialogHeader><div><DialogTitle>{editing?'Edit Examination':'Create Examination'}</DialogTitle><DialogDescription>Configure exam details and schedule.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Exam Name *</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
          <div><Label>Course *</Label><Select value={form.courseId} onChange={e=>setForm({...form,courseId:e.target.value})} required><option value="">Select course</option>{courses.map(c=><option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</Select></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Type</Label><Select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Quiz</option><option>Assignment</option><option>Midterm</option><option>Final</option><option>Practical</option></Select></div><div><Label>Max Marks</Label><Input type="number" min={1} value={form.maxMarks} onChange={e=>setForm({...form,maxMarks:e.target.value})}/></div></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Date</Label><Input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></div><div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Scheduled</option><option>Completed</option><option>Cancelled</option></Select></div></div>
          <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})}><option>2026/2027</option><option>2025/2026</option></Select></div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Create Exam'}</Button></div>
        </form></DialogContent></Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Examination</DialogTitle><DialogDescription>Remove this exam record.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{if(confirmId){remove('examinations',confirmId);toast.success('Exam deleted.');setConfirmId(null)}}}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
