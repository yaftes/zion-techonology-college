import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Eye, CheckCircle, Clock, AlertCircle } from 'lucide-react'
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
import { StatCard } from '@/components/common/StatCard'
import { formatDate, uid } from '@/lib/utils'
import type { Assignment, AssignmentSubmission } from '@/types'

const emptyAssignment = {
  courseId: '', title: '', instructions: '',
  dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  maxMarks: 100, status: 'Published' as const,
  academicYear: '2026/2027', semester: 'Semester I', createdBy: '',
}

const emptySubmission = { assignmentId: '', studentId: '', content: '', submittedAt: '', status: 'Submitted' as const }

export function AssignmentsPage() {
  const { assignments, submissions, courses, enrollments, students, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isTeacher = session?.role === 'Teacher'
  const isStudent = session?.role === 'Student'

  const [tab, setTab] = useState<'assignments' | 'submissions' | 'grade'>('assignments')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Assignment | null>(null)
  const [form, setForm] = useState<any>(emptyAssignment)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [submitOpen, setSubmitOpen] = useState(false)
  const [submitForm, setSubmitForm] = useState<any>(emptySubmission)
  const [viewAssignment, setViewAssignment] = useState<Assignment | null>(null)
  const [gradeOpen, setGradeOpen] = useState(false)
  const [gradeForm, setGradeForm] = useState({ marks: 0, feedback: '' })
  const [gradingSubmission, setGradingSubmission] = useState<AssignmentSubmission | null>(null)

  const myCourses = useMemo(() => {
    if (isTeacher && session) return courses.filter(c => c.teacherId === session.userId)
    if (isStudent && session) {
      const myIds = enrollments.filter(e => e.studentId === session.userId && e.status !== 'Withdrawn').map(e => e.courseId)
      return courses.filter(c => myIds.includes(c.id))
    }
    return courses
  }, [courses, enrollments, isTeacher, isStudent, session])

  const visibleAssignments = useMemo(() => {
    const myCourseIds = myCourses.map(c => c.id)
    return assignments.filter(a => myCourseIds.includes(a.courseId) && a.status !== 'Draft')
  }, [assignments, myCourses])

  const mySubmissions = useMemo(() => {
    if (!isStudent || !session) return submissions
    return submissions.filter(s => s.studentId === session.userId)
  }, [submissions, isStudent, session])

  const getCourse = (id: string) => courses.find(c => c.id === id)
  const getStudent = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }

  const isOverdue = (dueDate: string) => new Date(dueDate) < new Date()

  const mySubmissionFor = (assignmentId: string) =>
    mySubmissions.find(s => s.assignmentId === assignmentId && s.studentId === session?.userId)

  const openAdd = () => {
    setEditing(null)
    setForm({ ...emptyAssignment, courseId: myCourses[0]?.id || '', createdBy: session?.userId || '' })
    setOpen(true)
  }

  const openEdit = (a: Assignment) => { setEditing(a); setForm({ ...a }); setOpen(true) }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.courseId || !form.title || !form.dueDate) { toast.error('Course, title and due date are required.'); return }
    const payload = { ...form, maxMarks: Number(form.maxMarks) }
    if (editing) {
      update('assignments', editing.id, payload)
      toast.success('Assignment updated.')
    } else {
      add('assignments', { ...payload, id: uid('asg'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as Assignment)
      toast.success('Assignment created.')
    }
    setOpen(false)
  }

  const submitAssignment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!submitForm.content.trim()) { toast.error('Please write your submission.'); return }
    const assignment = assignments.find(a => a.id === submitForm.assignmentId)
    const isLate = assignment ? isOverdue(assignment.dueDate) : false
    const existing = submissions.find(s => s.assignmentId === submitForm.assignmentId && s.studentId === session?.userId)
    if (existing) {
      update('submissions', existing.id, { content: submitForm.content, submittedAt: new Date().toISOString(), status: isLate ? 'Late' : 'Submitted' })
      toast.success('Submission updated.')
    } else {
      add('submissions', {
        id: uid('sub'), assignmentId: submitForm.assignmentId, studentId: session?.userId || '',
        content: submitForm.content, submittedAt: new Date().toISOString(),
        status: isLate ? 'Late' : 'Submitted',
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      } as AssignmentSubmission)
      toast.success('Assignment submitted successfully.')
    }
    setSubmitOpen(false)
    setSubmitForm(emptySubmission)
  }

  const saveGrade = (e: React.FormEvent) => {
    e.preventDefault()
    if (!gradingSubmission) return
    const assignment = assignments.find(a => a.id === gradingSubmission.assignmentId)
    if (gradeForm.marks > (assignment?.maxMarks || 100)) { toast.error(`Marks cannot exceed ${assignment?.maxMarks}.`); return }
    update('submissions', gradingSubmission.id, { marks: gradeForm.marks, feedback: gradeForm.feedback, status: 'Graded' })
    toast.success('Grade saved.')
    setGradeOpen(false)
    setGradingSubmission(null)
  }

  const submissionsForAssignment = (assignmentId: string) => submissions.filter(s => s.assignmentId === assignmentId)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description={isStudent ? 'View and submit your course assignments.' : 'Create and manage assignments for your courses.'}
        breadcrumbs={[{ label: 'Home' }, { label: 'Assignments' }]}
        action={isTeacher ? <Button onClick={openAdd}><Plus size={16} />Create Assignment</Button> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title={isStudent ? 'My Assignments' : 'Total Assignments'} value={visibleAssignments.length} icon={CheckCircle} tone="blue" />
        <StatCard title={isStudent ? 'Submitted' : 'Total Submissions'} value={isStudent ? mySubmissions.length : submissions.length} icon={CheckCircle} tone="green" />
        <StatCard title="Overdue" value={visibleAssignments.filter(a => isOverdue(a.dueDate) && a.status === 'Published').length} icon={AlertCircle} tone="rose" />
        <StatCard title={isStudent ? 'Pending' : 'Ungraded'} value={isStudent ? visibleAssignments.filter(a => !mySubmissionFor(a.id)).length : submissions.filter(s => s.status !== 'Graded').length} icon={Clock} tone="amber" />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        <button onClick={() => setTab('assignments')} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === 'assignments' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>Assignments</button>
        <button onClick={() => setTab('submissions')} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === 'submissions' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>{isStudent ? 'My Submissions' : 'Submissions'}</button>
        {isTeacher && <button onClick={() => setTab('grade')} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === 'grade' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>Grade Submissions</button>}
      </div>

      {tab === 'assignments' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAssignments.length === 0 && (
            <div className="sm:col-span-2 lg:col-span-3">
              <Card><CardContent className="p-12 text-center"><p className="text-sm text-muted-foreground">No assignments found.</p></CardContent></Card>
            </div>
          )}
          {visibleAssignments.map(a => {
            const course = getCourse(a.courseId)
            const overdue = isOverdue(a.dueDate)
            const submission = isStudent ? mySubmissionFor(a.id) : null
            const totalSubs = submissionsForAssignment(a.id).length
            const enrolled = enrollments.filter(e => e.courseId === a.courseId && e.status !== 'Withdrawn').length
            return (
              <Card key={a.id} className={`${overdue && !submission ? 'border-red-200 dark:border-red-900' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm font-semibold leading-tight">{a.title}</CardTitle>
                    {overdue ? <Badge variant="danger">Overdue</Badge> : <Badge variant="success">Active</Badge>}
                  </div>
                  <CardDescription>{course?.code} - {course?.name}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-muted-foreground line-clamp-2">{a.instructions}</p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Due: <span className={`font-medium ${overdue ? 'text-red-600' : 'text-foreground'}`}>{formatDate(a.dueDate)}</span></span>
                    <span>Max: {a.maxMarks} marks</span>
                  </div>
                  {isStudent && (
                    <div className="flex items-center justify-between">
                      {submission ? (
                        <Badge variant={submission.status === 'Graded' ? 'success' : submission.status === 'Late' ? 'warning' : 'info'}>
                          {submission.status === 'Graded' ? `Graded: ${submission.marks}/${a.maxMarks}` : submission.status}
                        </Badge>
                      ) : (
                        <Badge variant="muted">Not Submitted</Badge>
                      )}
                      <Button size="sm" variant="outline" onClick={() => { setSubmitForm({ ...emptySubmission, assignmentId: a.id, content: submission?.content || '' }); setSubmitOpen(true) }}>
                        {submission ? 'Update' : 'Submit'}
                      </Button>
                    </div>
                  )}
                  {isTeacher && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{totalSubs}/{enrolled} submitted</span>
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(a)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={14} /></button>
                        <button onClick={() => setConfirmId(a.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  )}
                  {!isStudent && !isTeacher && (
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(a)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={14} /></button>
                      <button onClick={() => setConfirmId(a.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={14} /></button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {tab === 'submissions' && (
        <Card>
          <CardHeader><CardTitle>{isStudent ? 'My Submissions' : 'All Submissions'}</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground">
                  {!isStudent && <th className="py-2 pr-4">Student</th>}
                  <th className="py-2 pr-4">Assignment</th>
                  <th className="py-2 pr-4">Course</th>
                  <th className="py-2 pr-4">Submitted</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Marks</th>
                </tr></thead>
                <tbody>
                  {mySubmissions.map(s => {
                    const a = assignments.find(x => x.id === s.assignmentId)
                    const c = a ? getCourse(a.courseId) : null
                    return (
                      <tr key={s.id} className="border-b border-border/60">
                        {!isStudent && <td className="py-3 pr-4 font-medium">{getStudent(s.studentId)}</td>}
                        <td className="py-3 pr-4">{a?.title || '—'}</td>
                        <td className="py-3 pr-4">{c?.code || '—'}</td>
                        <td className="py-3 pr-4">{formatDate(s.submittedAt)}</td>
                        <td className="py-3 pr-4"><Badge variant={statusVariant(s.status)}>{s.status}</Badge></td>
                        <td className="py-3">{s.marks !== undefined ? `${s.marks}/${a?.maxMarks}` : '—'}</td>
                      </tr>
                    )
                  })}
                  {mySubmissions.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">No submissions yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'grade' && isTeacher && (
        <div className="space-y-4">
          {visibleAssignments.map(a => {
            const course = getCourse(a.courseId)
            const subs = submissionsForAssignment(a.id)
            if (subs.length === 0) return null
            return (
              <Card key={a.id}>
                <CardHeader>
                  <CardTitle className="text-sm">{a.title}</CardTitle>
                  <CardDescription>{course?.code} · Max {a.maxMarks} marks · {subs.length} submission{subs.length !== 1 ? 's' : ''}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-border text-left text-muted-foreground">
                        <th className="py-2 pr-4">Student</th>
                        <th className="py-2 pr-4">Submitted</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Marks</th>
                        <th className="py-2">Action</th>
                      </tr></thead>
                      <tbody>
                        {subs.map(s => (
                          <tr key={s.id} className="border-b border-border/60">
                            <td className="py-3 pr-4 font-medium">{getStudent(s.studentId)}</td>
                            <td className="py-3 pr-4">{formatDate(s.submittedAt)}</td>
                            <td className="py-3 pr-4"><Badge variant={statusVariant(s.status)}>{s.status}</Badge></td>
                            <td className="py-3 pr-4">{s.marks !== undefined ? `${s.marks}/${a.maxMarks}` : '—'}</td>
                            <td className="py-3">
                              <Button size="sm" variant="outline" onClick={() => { setGradingSubmission(s); setGradeForm({ marks: s.marks || 0, feedback: s.feedback || '' }); setGradeOpen(true) }}>
                                <Eye size={14} />{s.status === 'Graded' ? 'Update' : 'Grade'}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )
          })}
          {visibleAssignments.every(a => submissionsForAssignment(a.id).length === 0) && (
            <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">No submissions to grade yet.</CardContent></Card>
          )}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div><DialogTitle>{editing ? 'Edit Assignment' : 'Create Assignment'}</DialogTitle><DialogDescription>Set assignment details, instructions and deadline.</DialogDescription></div>
            <DialogClose onClose={() => setOpen(false)} />
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label>Course *</Label>
              <Select value={form.courseId} onChange={e => setForm({ ...form, courseId: e.target.value })} required>
                <option value="">Select course</option>
                {myCourses.map(c => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
              </Select>
            </div>
            <div><Label>Title *</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
            <div><Label>Instructions</Label><Textarea value={form.instructions} onChange={e => setForm({ ...form, instructions: e.target.value })} className="min-h-[100px]" /></div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><Label>Due Date *</Label><Input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} required /></div>
              <div><Label>Max Marks</Label><Input type="number" min={1} value={form.maxMarks} onChange={e => setForm({ ...form, maxMarks: e.target.value })} /></div>
              <div><Label>Status</Label><Select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option value="Published">Published</option><option value="Draft">Draft</option><option value="Closed">Closed</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save Changes' : 'Create Assignment'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={submitOpen} onOpenChange={v => { if (!v) setSubmitOpen(false) }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div>
              <DialogTitle>Submit Assignment</DialogTitle>
              <DialogDescription>{assignments.find(a => a.id === submitForm.assignmentId)?.title}</DialogDescription>
            </div>
            <DialogClose onClose={() => setSubmitOpen(false)} />
          </DialogHeader>
          <form onSubmit={submitAssignment} className="space-y-4">
            <div>
              <Label>Your Submission *</Label>
              <Textarea value={submitForm.content} onChange={e => setSubmitForm({ ...submitForm, content: e.target.value })} className="min-h-[160px]" placeholder="Write your answer or paste your work here..." required />
            </div>
            {isOverdue(assignments.find(a => a.id === submitForm.assignmentId)?.dueDate || '') && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 p-3 text-sm text-amber-700 dark:text-amber-400">
                This assignment is past its due date. Your submission will be marked as Late.
              </div>
            )}
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setSubmitOpen(false)}>Cancel</Button>
              <Button type="submit">Submit</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={gradeOpen} onOpenChange={v => { if (!v) { setGradeOpen(false); setGradingSubmission(null) } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div><DialogTitle>Grade Submission</DialogTitle><DialogDescription>{gradingSubmission ? getStudent(gradingSubmission.studentId) : ''}</DialogDescription></div>
            <DialogClose onClose={() => { setGradeOpen(false); setGradingSubmission(null) }} />
          </DialogHeader>
          {gradingSubmission && (
            <form onSubmit={saveGrade} className="space-y-4">
              <div className="rounded-lg bg-muted/40 p-3 text-sm">
                <p className="font-medium mb-1">Student Submission:</p>
                <p className="text-muted-foreground whitespace-pre-wrap">{gradingSubmission.content}</p>
              </div>
              <div><Label>Marks *</Label><Input type="number" min={0} max={assignments.find(a => a.id === gradingSubmission.assignmentId)?.maxMarks || 100} value={gradeForm.marks} onChange={e => setGradeForm({ ...gradeForm, marks: Number(e.target.value) })} required /></div>
              <div><Label>Feedback</Label><Textarea value={gradeForm.feedback} onChange={e => setGradeForm({ ...gradeForm, feedback: e.target.value })} className="min-h-[80px]" placeholder="Optional feedback for the student..." /></div>
              <div className="flex justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={() => { setGradeOpen(false); setGradingSubmission(null) }}>Cancel</Button>
                <Button type="submit">Save Grade</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={v => !v && setConfirmId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div><DialogTitle>Delete Assignment</DialogTitle><DialogDescription>This will permanently remove the assignment and all submissions.</DialogDescription></div>
            <DialogClose onClose={() => setConfirmId(null)} />
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { if (confirmId) { remove('assignments', confirmId); toast.success('Assignment deleted.'); setConfirmId(null) } }}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
