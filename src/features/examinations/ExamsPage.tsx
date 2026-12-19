import { useMemo, useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, FileQuestion, Image as ImageIcon, Clock, AlertCircle, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge, statusVariant } from '@/components/ui/badge'
import { DataTable } from '@/components/common/DataTable'
import { uid, formatDate } from '@/lib/utils'
import type { Examination, Grade, ExamQuestion, ExamSubmission } from '@/types'

const emptyExam = { 
  name:'', 
  courseId:'', 
  type:'Quiz', 
  date: new Date().toISOString().slice(0,10), 
  maxMarks:100, 
  academicYear:'2026/2027', 
  semester:'Semester I', 
  status:'Scheduled',
  isOnline: false,
  duration: 60,
  instructions: '',
  questions: []
}

function letterGrade(pct: number, scale: {grade:string;min:number;max:number}[]) {
  const found = scale.find(s => pct >= s.min && pct <= s.max)
  return found?.grade || 'F'
}

export function ExamsPage() {
  const { examinations, courses, students, enrollments, grades, examSubmissions, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isStudent = session?.role === 'Student'
  const isTeacher = session?.role === 'Teacher'
  const isReadOnly = isStudent
  const [tab, setTab] = useState<'exams'|'grading'|'results'|'take-exam'|'online'>('exams')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Examination|null>(null)
  const [form, setForm] = useState<any>(emptyExam)
  const [confirmId, setConfirmId] = useState<string|null>(null)
  const [gradeExamId, setGradeExamId] = useState(examinations[0]?.id || '')
  const [marks, setMarks] = useState<Record<string, string>>({})
  const [currentQ, setCurrentQ] = useState<ExamQuestion>({ 
    id: uid('q'), 
    type: 'Multiple Choice', 
    question: '', 
    points: 10, 
    options: ['', '', '', ''], 
    correctAnswer: 0, 
    imageUrl: '' 
  })
  
  
  const [takingExamId, setTakingExamId] = useState<string | null>(null)
  const [examAnswers, setExamAnswers] = useState<Record<string, string | number>>({})
  const [examStartTime, setExamStartTime] = useState<Date | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null) // in seconds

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
    const payload = { 
      ...form, 
      maxMarks: Number(form.maxMarks), 
      semester: course?.semester || form.semester,
      duration: Number(form.duration) || undefined,
      questions: form.questions || []
    }
    if (editing) { update('examinations', editing.id, payload); toast.success('Examination updated.') }
    else { add('examinations', { ...payload, id: uid('exm'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); toast.success('Examination created.') }
    setOpen(false)
  }

  const addQuestion = () => {
    const newQ = { ...currentQ, id: uid('q') }
    setForm({ ...form, questions: [...(form.questions || []), newQ] })
    setCurrentQ({ id: uid('q'), type: 'Multiple Choice', question: '', points: 10, options: ['', '', '', ''], correctAnswer: 0, imageUrl: '' })
    toast.success('Question added!')
  }

  const removeQuestion = (qId: string) => {
    setForm({ ...form, questions: form.questions.filter((q: ExamQuestion) => q.id !== qId) })
    toast.success('Question removed')
  }
  
  const availableOnlineExams = useMemo(() => {
    if (!isStudent || !session) return []
    const myEnrolledCourseIds = enrollments
      .filter(e => e.studentId === session.userId && e.status !== 'Withdrawn')
      .map(e => e.courseId)
    return examinations.filter(e => 
      e.isOnline && 
      e.status === 'Scheduled' && 
      myEnrolledCourseIds.includes(e.courseId) &&
      (e.questions || []).length > 0
    )
  }, [examinations, enrollments, session, isStudent])
  
  const mySubmissions = useMemo(() => {
    if (!isStudent || !session) return []
    return examSubmissions.filter(s => s.studentId === session.userId)
  }, [examSubmissions, session, isStudent])
  
  const hasSubmitted = (examId: string) => {
    return mySubmissions.some(s => s.examId === examId)
  }
  
  const startExam = (examId: string) => {
    const exam = examinations.find(e => e.id === examId)
    setTakingExamId(examId)
    setExamAnswers({})
    setExamStartTime(new Date())
    if (exam?.duration) {
      setTimeRemaining(exam.duration * 60) // Convert minutes to seconds
    }
    setTab('take-exam')
    toast.success('Exam started! Good luck!')
  }
  
  useEffect(() => {
    if (!takingExamId || timeRemaining === null) return
    
    if (timeRemaining <= 0) {
      toast.warning('Time is up! Auto-submitting your exam...')
      submitExam()
      return
    }
    
    const timer = setInterval(() => {
      setTimeRemaining(prev => prev ? prev - 1 : 0)
    }, 1000)
    
    return () => clearInterval(timer)
  }, [takingExamId, timeRemaining])
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }
  
  const submitExam = () => {
    if (!takingExamId || !session) return
    
    const exam = examinations.find(e => e.id === takingExamId)
    if (!exam || !exam.questions) return
    
    // Calculate score for auto-gradable questions
    // Calculate score for auto-gradable questions
    let score = 0
    const answers = exam.questions.map(q => {
      const answer = examAnswers[q.id] ?? ''
      const isCorrect = (q.type === 'Multiple Choice' || q.type === 'True/False') && 
                        answer === q.correctAnswer
      
      // Debug logging
      console.log('Grading question:', {
        questionId: q.id,
        type: q.type,
        studentAnswer: answer,
        correctAnswer: q.correctAnswer,
        isCorrect,
        points: q.points
      })
      
      if (isCorrect) score += q.points
      
      return { questionId: q.id, answer }
    })
    
    console.log('Final score:', score, 'out of', exam.maxMarks)
    const submission: ExamSubmission = {
      id: uid('sub'),
      examId: takingExamId,
      studentId: session.userId,
      answers,
      submittedAt: new Date().toISOString(),
      score: (exam.questions.some(q => q.type === 'Short Answer' || q.type === 'Essay')) ? undefined : score,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    add('examSubmissions', submission)
    
    // If all questions are auto-gradable, also create a grade record
    if (submission.score !== undefined) {
      const grade: Grade = {
        id: uid('grd'),
        examId: takingExamId,
        studentId: session.userId,
        courseId: exam.courseId,
        marks: score,
        submissionId: submission.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      add('grades', grade)
      toast.success(`Exam submitted! Your score: ${score}/${exam.maxMarks}`)
    } else {
      toast.success('Exam submitted successfully! Your teacher will grade essay questions.')
    }
    
    setTakingExamId(null)
    setExamAnswers({})
    setExamStartTime(null)
    setTimeRemaining(null)
    setTab('results')
  }
  
  const cancelExam = () => {
    if (confirm('Are you sure you want to exit this exam? Your progress will be lost.')) {
      setTakingExamId(null)
      setExamAnswers({})
      setExamStartTime(null)
      setTimeRemaining(null)
      setTab('exams')
      toast.info('Exam cancelled')
    }
  }
  
  const takingExam = examinations.find(e => e.id === takingExamId)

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
        {[
          ['exams','Examinations'],
          ...(!isStudent ? [['grading','Grade Entry']] : []),
          ['results','Results'],
          ...(isStudent && availableOnlineExams.length > 0 ? [['online','Online Exams']] : [])
        ].map(([k,l]) => <button key={k} onClick={()=>setTab(k as any)} className={`rounded-md px-3 py-2 text-sm font-medium ${tab===k?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-muted'}`}>{l}</button>)}
      </div>

      {tab === 'exams' && <DataTable data={visibleExams} columns={columns} searchPlaceholder="Search exams..." searchKeys={['name','type','status']} />}
      
      {/* Debug info for teachers to see online exam status */}
      {!isStudent && tab === 'exams' && (
        <Card className="mt-4 border-blue-200 bg-blue-50/50 dark:bg-blue-900/10">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-blue-900 dark:text-blue-300">ℹ️ Online Exam Checklist</CardTitle>
            <CardDescription className="text-xs">For students to see an exam in "Online Exams" tab, all these must be true:</CardDescription>
          </CardHeader>
          <CardContent className="text-xs space-y-2">
            {visibleExams.map(exam => (
              <div key={exam.id} className="rounded-md border border-blue-200 bg-white dark:bg-gray-800 p-3 space-y-1">
                <p className="font-medium text-sm">{exam.name}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className={exam.isOnline ? 'text-green-600' : 'text-red-600'}>
                    {exam.isOnline ? '✓' : '✗'} Online enabled: {exam.isOnline ? 'Yes' : 'No'}
                  </div>
                  <div className={exam.status === 'Scheduled' ? 'text-green-600' : 'text-red-600'}>
                    {exam.status === 'Scheduled' ? '✓' : '✗'} Status: {exam.status}
                  </div>
                  <div className={(exam.questions || []).length > 0 ? 'text-green-600' : 'text-red-600'}>
                    {(exam.questions || []).length > 0 ? '✓' : '✗'} Questions: {(exam.questions || []).length}
                  </div>
                  <div className="text-blue-600">
                    Course: {courseName(exam.courseId)}
                  </div>
                </div>
                {exam.isOnline && exam.status === 'Scheduled' && (exam.questions || []).length > 0 ? (
                  <p className="text-green-600 font-medium">✓ This exam will appear in students' Online Exams tab (if enrolled in course)</p>
                ) : (
                  <p className="text-orange-600 font-medium">⚠️ This exam will NOT appear in Online Exams tab</p>
                )}
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs text-gray-600">Show raw data (debug)</summary>
                  <pre className="mt-2 p-2 bg-gray-100 dark:bg-gray-900 rounded text-xs overflow-auto">
                    {JSON.stringify({
                      id: exam.id,
                      name: exam.name,
                      isOnline: exam.isOnline,
                      status: exam.status,
                      questionCount: (exam.questions || []).length,
                      questions: exam.questions,
                      courseId: exam.courseId
                    }, null, 2)}
                  </pre>
                </details>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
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
      
     
      {tab === 'online' && isStudent && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {availableOnlineExams.map(exam => {
            const course = courses.find(c => c.id === exam.courseId)
            const submitted = hasSubmitted(exam.id)
            const submission = mySubmissions.find(s => s.examId === exam.id)
            
            return (
              <Card key={exam.id} className={submitted ? 'opacity-75' : ''}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{exam.name}</CardTitle>
                      <CardDescription className="mt-1">{course?.code} - {course?.name}</CardDescription>
                    </div>
                    <Badge variant={exam.type === 'Quiz' ? 'info' : exam.type === 'Final' ? 'danger' : 'warning'}>{exam.type}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock size={14} />
                      <span>{exam.duration || 60} mins</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <FileQuestion size={14} />
                      <span>{(exam.questions || []).length} questions</span>
                    </div>
                  </div>
                  
                  <div className="rounded-md bg-muted/40 p-3 space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Date</span>
                      <span className="font-medium">{formatDate(exam.date)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Max Marks</span>
                      <span className="font-medium">{exam.maxMarks}</span>
                    </div>
                  </div>
                  
                  {submitted ? (
                    <div className="rounded-md bg-green-50 dark:bg-green-900/20 p-3 space-y-1">
                      <div className="flex items-center gap-2 text-green-700 dark:text-green-400 font-medium">
                        <CheckCircle2 size={16} />
                        <span>Submitted</span>
                      </div>
                      <p className="text-xs text-green-600 dark:text-green-500">
                        {submission?.submittedAt ? formatDate(submission.submittedAt) : ''}
                      </p>
                      {submission?.score !== undefined && (
                        <p className="text-sm font-medium text-green-700 dark:text-green-400">
                          Score: {submission.score}/{exam.maxMarks}
                        </p>
                      )}
                    </div>
                  ) : (
                    <Button onClick={() => startExam(exam.id)} className="w-full">
                      Start Exam
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
          
          {availableOnlineExams.length === 0 && (
            <div className="col-span-full py-16 text-center text-muted-foreground">
              <AlertCircle size={48} className="mx-auto mb-4 opacity-40" />
              <p>No online exams available at the moment.</p>
            </div>
          )}
        </div>
      )}
      
      {/* Taking Exam View */}
      {tab === 'take-exam' && takingExam && (
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-start justify-between">
              <div>
                <CardTitle>{takingExam.name}</CardTitle>
                <CardDescription className="mt-1">
                  {courseName(takingExam.courseId)} • {(takingExam.questions || []).length} questions • {takingExam.maxMarks} marks
                </CardDescription>
              </div>
              <div className="flex items-center gap-3">
                {timeRemaining !== null && takingExam?.duration && (
                  <div className={`flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-md ${
                    timeRemaining < 300 ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 
                    timeRemaining < 600 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' : 
                    'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                  }`}>
                    <Clock size={16} />
                    <span>{formatTime(timeRemaining)}</span>
                    {timeRemaining < 60 && <span className="animate-pulse">⚠️</span>}
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={cancelExam}>Exit</Button>
              </div>
            </div>
            {takingExam.instructions && (
              <div className="mt-4 rounded-md bg-blue-50 dark:bg-blue-900/20 p-3 text-sm">
                <p className="font-medium text-blue-900 dark:text-blue-300 mb-1">Instructions:</p>
                <p className="text-blue-800 dark:text-blue-400">{takingExam.instructions}</p>
              </div>
            )}
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-6">
              {(takingExam.questions || []).map((q, idx) => (
                <div key={q.id} className="rounded-lg border border-border p-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="secondary">{idx + 1}</Badge>
                        <Badge variant="info" className="text-xs">{q.type}</Badge>
                        <span className="text-sm font-medium text-muted-foreground">{q.points} points</span>
                      </div>
                      <p className="text-base font-medium">{q.question}</p>
                    </div>
                  </div>
                  
                  {q.imageUrl && (
                    <div className="rounded-md border border-border overflow-hidden">
                      <img src={q.imageUrl} alt="Question" className="w-full max-h-64 object-contain bg-muted" />
                    </div>
                  )}
                  
                  {/* Multiple Choice */}
                  {q.type === 'Multiple Choice' && (
                    <div className="space-y-2 pl-2">
                      {(q.options || []).map((opt, optIdx) => (
                        <label key={optIdx} className="flex items-center gap-3 p-3 rounded-md border border-border hover:bg-muted/50 cursor-pointer">
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            value={optIdx}
                            checked={examAnswers[q.id] === optIdx}
                            onChange={() => setExamAnswers({...examAnswers, [q.id]: optIdx})}
                            className="w-4 h-4"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  
                  {/* True/False */}
                  {q.type === 'True/False' && (
                    <div className="space-y-2 pl-2">
                      {(q.options || ['True', 'False']).map((opt, optIdx) => (
                        <label key={optIdx} className="flex items-center gap-3 p-3 rounded-md border border-border hover:bg-muted/50 cursor-pointer">
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            value={optIdx}
                            checked={examAnswers[q.id] === optIdx}
                            onChange={() => setExamAnswers({...examAnswers, [q.id]: optIdx})}
                            className="w-4 h-4"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  
                  {/* Short Answer */}
                  {q.type === 'Short Answer' && (
                    <Input
                      value={(examAnswers[q.id] as string) || ''}
                      onChange={(e) => setExamAnswers({...examAnswers, [q.id]: e.target.value})}
                      placeholder="Type your answer here..."
                      className="max-w-xl"
                    />
                  )}
                  
                  {/* Essay */}
                  {q.type === 'Essay' && (
                    <textarea
                      value={(examAnswers[q.id] as string) || ''}
                      onChange={(e) => setExamAnswers({...examAnswers, [q.id]: e.target.value})}
                      placeholder="Write your answer here..."
                      rows={6}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    />
                  )}
                </div>
              ))}
            </div>
            
            <div className="mt-8 pt-6 border-t flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Answered: {Object.keys(examAnswers).length} / {(takingExam.questions || []).length}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={cancelExam}>Cancel</Button>
                <Button onClick={submitExam}>Submit Exam</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto"><DialogHeader><div><DialogTitle>{editing?'Edit Examination':'Create Examination'}</DialogTitle><DialogDescription>Configure exam details and schedule.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Exam Name *</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
          <div><Label>Course *</Label><Select value={form.courseId} onChange={e=>setForm({...form,courseId:e.target.value})} required><option value="">Select course</option>{courses.map(c=><option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</Select></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Type</Label><Select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Quiz</option><option>Midterm</option><option>Final</option><option>Practical</option></Select></div><div><Label>Max Marks</Label><Input type="number" min={1} value={form.maxMarks} onChange={e=>setForm({...form,maxMarks:e.target.value})}/></div></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Date</Label><Input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></div><div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Scheduled</option><option>Completed</option><option>Cancelled</option></Select></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})}><option>2026/2027</option><option>2025/2026</option></Select></div>
            <div><Label>Duration (minutes)</Label><Input type="number" min={5} value={form.duration || 60} onChange={e=>setForm({...form,duration:e.target.value})}/></div>
          </div>
          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="isOnline" 
              checked={form.isOnline || false}
              onChange={e => setForm({...form, isOnline: e.target.checked})}
              className="w-4 h-4 rounded border-gray-300"
            />
            <Label htmlFor="isOnline" className="cursor-pointer font-normal">Enable online exam (students can take this exam online)</Label>
          </div>
          {form.isOnline && (
            <div><Label>Instructions for Students</Label><textarea value={form.instructions || ''} onChange={e=>setForm({...form,instructions:e.target.value})} placeholder="Enter exam instructions, rules, or guidelines..." rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" /></div>
          )}
          
          {/* Question Builder Section */}
          <div className="border-t pt-4 space-y-4">
            <div className="flex items-center gap-2">
              <FileQuestion size={18} className="text-primary" />
              <h3 className="font-medium">Exam Questions</h3>
              <Badge variant="info">{(form.questions || []).length}</Badge>
            </div>
            
            {/* Current Question Builder */}
            <div className="rounded-lg border border-border p-4 bg-muted/20 space-y-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label>Question Type</Label><Select value={currentQ.type} onChange={e=>setCurrentQ({...currentQ, type:e.target.value as any, options: e.target.value === 'Multiple Choice' ? ['','','',''] : e.target.value === 'True/False' ? ['True', 'False'] : undefined, correctAnswer: e.target.value === 'Multiple Choice' ? 0 : e.target.value === 'True/False' ? 0 : undefined})}><option>Multiple Choice</option><option>True/False</option><option>Short Answer</option><option>Essay</option></Select></div>
                <div><Label>Points</Label><Input type="number" min={1} value={currentQ.points} onChange={e=>setCurrentQ({...currentQ,points:Number(e.target.value)})}/></div>
              </div>
              
              <div><Label>Question Text *</Label><Input value={currentQ.question} onChange={e=>setCurrentQ({...currentQ,question:e.target.value})} placeholder="Enter your question here..." /></div>
              
              {(currentQ.type === 'Multiple Choice' || currentQ.type === 'True/False') && (
                <div className="space-y-2">
                  <Label>{currentQ.type === 'Multiple Choice' ? 'Options (click radio button to mark correct answer)' : 'Choices (click radio button to mark correct answer)'}</Label>
                  {(currentQ.options || []).map((opt, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <div className="flex items-center gap-1">
                        <input 
                          type="radio" 
                          name="correctAnswer" 
                          checked={currentQ.correctAnswer === idx}
                          onChange={() => setCurrentQ({...currentQ, correctAnswer: idx})}
                          className="w-4 h-4 cursor-pointer"
                          title="Click to mark as correct answer"
                        />
                        {currentQ.correctAnswer === idx && (
                          <span className="text-xs font-medium text-green-600">✓ Correct</span>
                        )}
                      </div>
                      <Input 
                        value={opt} 
                        onChange={e => {
                          const newOpts = [...(currentQ.options || [])]
                          newOpts[idx] = e.target.value
                          setCurrentQ({...currentQ, options: newOpts})
                        }}
                        placeholder={currentQ.type === 'True/False' ? opt : `Option ${idx + 1}`}
                        disabled={currentQ.type === 'True/False'}
                        className={currentQ.correctAnswer === idx ? 'border-green-500' : ''}
                      />
                    </div>
                  ))}
                  <div className="rounded-md bg-blue-50 dark:bg-blue-900/20 p-2 text-xs text-blue-700 dark:text-blue-400">
                    💡 Click the radio button (○) next to the correct answer to mark it
                  </div>
                </div>
              )}
              
              <div className="flex gap-2 items-center">
                <ImageIcon size={16} className="text-muted-foreground" />
                <div className="flex-1"><Label>Image URL (optional)</Label><Input value={currentQ.imageUrl || ''} onChange={e=>setCurrentQ({...currentQ,imageUrl:e.target.value})} placeholder="https://example.com/image.jpg" /></div>
              </div>
              
              <Button type="button" onClick={addQuestion} variant="outline" className="w-full" disabled={!currentQ.question.trim()}><Plus size={16}/>Add Question</Button>
            </div>
            
            {/* Added Questions List */}
            {(form.questions || []).length > 0 && (
              <div className="space-y-2">
                <Label>Added Questions ({(form.questions || []).length})</Label>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {(form.questions || []).map((q: ExamQuestion, idx: number) => (
                    <div key={q.id} className="flex items-start gap-2 p-3 rounded-md border border-border bg-background">
                      <div className="flex-1 text-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="secondary" className="text-xs">{q.type}</Badge>
                          <span className="font-medium">{q.points} pts</span>
                        </div>
                        <p className="text-muted-foreground line-clamp-2">{q.question}</p>
                        {q.imageUrl && <div className="flex items-center gap-1 mt-1 text-xs text-blue-600"><ImageIcon size={12}/>Image attached</div>}
                      </div>
                      <button type="button" onClick={() => removeQuestion(q.id)} className="p-1 rounded hover:bg-red-50 text-red-600"><Trash2 size={14}/></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Create Exam'}</Button></div>
        </form></DialogContent></Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Examination</DialogTitle><DialogDescription>Remove this exam record.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{if(confirmId){remove('examinations',confirmId);toast.success('Exam deleted.');setConfirmId(null)}}}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
