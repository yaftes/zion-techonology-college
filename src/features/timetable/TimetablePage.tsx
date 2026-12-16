import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { uid } from '@/lib/utils'
import type { TimetableEntry } from '@/types'

const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'] as const
const empty = { courseId:'', teacherId:'', classroomId:'', departmentId:'', programId:'', day:'Monday', startTime:'08:30', endTime:'10:00', academicYear:'2026/2027', semester:'Semester I' }

export function TimetablePage() {
  const { timetables, courses, teachers, classrooms, departments, programs, enrollments, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isReadOnly = session?.role === 'Student' || session?.role === 'Teacher'
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState<TimetableEntry|null>(null); const [form, setForm] = useState<any>(empty); const [confirmId, setConfirmId] = useState<string|null>(null)
  const [view, setView] = useState<'week'|'teacher'|'classroom'>('week')
  const [filterTeacher, setFilterTeacher] = useState(''); const [filterRoom, setFilterRoom] = useState('')

  const cName = (id:string)=>{const c=courses.find(x=>x.id===id); return c?`${c.code}`:'—'}
  const cFull = (id:string)=>{const c=courses.find(x=>x.id===id); return c?`${c.code} - ${c.name}`:'—'}
  const tName = (id:string)=>{const t=teachers.find(x=>x.id===id); return t?`${t.firstName} ${t.lastName}`:'—'}
  const rName = (id:string)=>classrooms.find(x=>x.id===id)?.name||'—'

  const openAdd = () => { setEditing(null); setForm({...empty, courseId:courses[0]?.id||'', teacherId:teachers[0]?.id||'', classroomId:classrooms[0]?.id||'', departmentId:departments[0]?.id||'', programId:programs[0]?.id||''}); setOpen(true) }
  const openEdit = (t:TimetableEntry) => { setEditing(t); setForm({...t}); setOpen(true) }

  const submit = (e:React.FormEvent) => {
    e.preventDefault()
    if (!form.courseId || !form.teacherId || !form.classroomId || !form.day) { toast.error('Please fill required fields.'); return }
    if (form.startTime >= form.endTime) { toast.error('End time must be after start time.'); return }
    const conflict = timetables.find(t => t.id !== editing?.id && t.day===form.day && ((form.startTime < t.endTime && form.endTime > t.startTime)) && (t.teacherId===form.teacherId || t.classroomId===form.classroomId))
    if (conflict) { toast.error('Schedule conflict: teacher or classroom is already booked for this time.'); return }
    const course = courses.find(c=>c.id===form.courseId)
    const teacher = teachers.find(t=>t.id===form.teacherId)
    const classroom = classrooms.find(r=>r.id===form.classroomId)
    const payload = { ...form, departmentId: course?.departmentId || form.departmentId, programId: course?.programId || form.programId }
    
    if (editing) { 
      // Check what changed to notify only affected users
      const oldEntry = editing
      const teacherChanged = oldEntry.teacherId !== form.teacherId
      const timeChanged = oldEntry.day !== form.day || oldEntry.startTime !== form.startTime || oldEntry.endTime !== form.endTime
      const roomChanged = oldEntry.classroomId !== form.classroomId
      
      update('timetables', editing.id, payload)
      toast.success('Schedule updated.')
      
      // Notify OLD teacher if teacher changed
      if (teacherChanged && oldEntry.teacherId !== form.teacherId) {
        add('notifications', {
          id: uid('notif'),
          title: 'Class Assignment Removed',
          message: `You are no longer assigned to teach ${course?.name || 'this course'}. The class has been reassigned.`,
          type: 'warning',
          read: false,
          userId: oldEntry.teacherId,
          link: '/timetable',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      }
      
      // Notify NEW teacher if teacher changed
      if (teacherChanged && teacher) {
        add('notifications', {
          id: uid('notif'),
          title: 'New Class Assigned',
          message: `You have been assigned to teach ${course?.name || 'a course'} on ${form.day} at ${form.startTime} in ${classroom?.name || 'Room'}`,
          type: 'success',
          read: false,
          userId: form.teacherId,
          link: '/timetable',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      }
      
      // Notify current teacher if only time/room changed
      if (!teacherChanged && (timeChanged || roomChanged)) {
        add('notifications', {
          id: uid('notif'),
          title: 'Class Schedule Updated',
          message: `${course?.name || 'Your class'} schedule has been updated: ${form.day} at ${form.startTime} in ${classroom?.name || 'Room'}`,
          type: 'info',
          read: false,
          userId: form.teacherId,
          link: '/timetable',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      }
      
      // Notify enrolled students about significant changes
      if (timeChanged || roomChanged) {
        const enrolledStudents = enrollments.filter(e => e.courseId === form.courseId && e.status !== 'Withdrawn')
        enrolledStudents.forEach(enrollment => {
          add('notifications', {
            id: uid('notif'),
            title: 'Class Schedule Changed',
            message: `${course?.name || 'Your course'} schedule updated: ${form.day} at ${form.startTime} in ${classroom?.name || 'Room'}`,
            type: 'warning',
            read: false,
            userId: enrollment.studentId,
            link: '/timetable',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          })
        })
      }
    } else { 
      // Creating new timetable entry
      add('timetables', { ...payload, id: uid('tt'), createdAt:new Date().toISOString(), updatedAt:new Date().toISOString() })
      toast.success('Class scheduled.')
      
      // Notify teacher about new schedule
      if (teacher) {
        add('notifications', {
          id: uid('notif'),
          title: 'New Class Scheduled',
          message: `You have been assigned to teach ${course?.name || 'a course'} on ${form.day} at ${form.startTime} in ${classroom?.name || 'a classroom'}`,
          type: 'success',
          read: false,
          userId: form.teacherId,
          link: '/timetable',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      }
      
      // Notify enrolled students
      const enrolledStudents = enrollments.filter(e => e.courseId === form.courseId && e.status !== 'Withdrawn')
      enrolledStudents.forEach(enrollment => {
        add('notifications', {
          id: uid('notif'),
          title: 'New Class Schedule',
          message: `${course?.name || 'Your course'} is scheduled for ${form.day} at ${form.startTime} in ${classroom?.name || 'Room'}`,
          type: 'info',
          read: false,
          userId: enrollment.studentId,
          link: '/timetable',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      })
    }
    
    setOpen(false)
  }

  const visible = useMemo(() => {
    let entries = timetables.filter(t => (view!=='teacher' || !filterTeacher || t.teacherId===filterTeacher) && (view!=='classroom' || !filterRoom || t.classroomId===filterRoom))
    if (session?.role === 'Student') {
      const myEnrolledCourseIds = enrollments
        .filter(e => e.studentId === session.userId && e.status !== 'Withdrawn')
        .map(e => e.courseId)
      entries = entries.filter(t => myEnrolledCourseIds.includes(t.courseId))
    }
    if (session?.role === 'Teacher') {
      entries = entries.filter(t => t.teacherId === session.userId)
    }
    return entries
  }, [timetables, view, filterTeacher, filterRoom, session, enrollments])

  const slots = ['08:30','10:30','13:30']

  return (
    <div className="space-y-6">
      <PageHeader title="Timetable" description={isReadOnly ? 'Your weekly class schedule.' : 'Manage weekly class schedules and room assignments.'} breadcrumbs={[{label:'Home'},{label:'Timetable'}]} action={!isReadOnly ? <Button onClick={openAdd}><Plus size={16}/>Add Schedule</Button> : undefined} />
      <div className="flex flex-wrap items-center gap-2">
        {!isReadOnly && [['week','Weekly View'],['teacher','Teacher Schedule'],['classroom','Classroom Schedule']].map(([k,l])=><button key={k} onClick={()=>setView(k as any)} className={`rounded-md px-3 py-2 text-sm font-medium ${view===k?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-muted'}`}>{l}</button>)}
        {!isReadOnly && view==='teacher' && <select className="h-10 rounded-md border border-input bg-background px-3 text-sm ml-2" value={filterTeacher} onChange={e=>setFilterTeacher(e.target.value)}><option value="">All Teachers</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}</select>}
        {!isReadOnly && view==='classroom' && <select className="h-10 rounded-md border border-input bg-background px-3 text-sm ml-2" value={filterRoom} onChange={e=>setFilterRoom(e.target.value)}><option value="">All Classrooms</option>{classrooms.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      </div>

      <Card>
        <CardHeader><CardTitle>Weekly Schedule</CardTitle><CardDescription>Class sessions by day. Conflicts for the same teacher or classroom are prevented.</CardDescription></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm border-collapse">
              <thead><tr className="border-b border-border"><th className="p-3 text-left text-muted-foreground w-28">Time</th>{days.map(d=><th key={d} className="p-3 text-left text-muted-foreground">{d}</th>)}</tr></thead>
              <tbody>
                {slots.map(slot => (
                  <tr key={slot} className="border-b border-border/60 align-top">
                    <td className="p-3 font-medium text-muted-foreground">{slot}</td>
                    {days.map(day => {
                      const items = visible.filter(t => t.day===day && t.startTime.startsWith(slot.slice(0,2)))
                      return <td key={day} className="p-2">
                        <div className="space-y-2">
                          {items.map(t => {
                            const c = courses.find(x=>x.id===t.courseId)
                            return <div key={t.id} className="rounded-lg border border-blue-200 bg-blue-50/70 p-2.5 dark:bg-blue-950/20 dark:border-blue-900">
                              <p className="font-medium text-foreground text-xs">{c?.code} {c?.name}</p>
                              <p className="text-[11px] text-muted-foreground mt-1">{t.startTime}-{t.endTime} · {rName(t.classroomId)}</p>
                              {!isReadOnly && <p className="text-[11px] text-muted-foreground">{tName(t.teacherId)}</p>}
                              <div className="mt-2 flex gap-1">{!isReadOnly && <><button onClick={()=>openEdit(t)} className="p-1 rounded hover:bg-white/70 text-muted-foreground"><Pencil size={13}/></button><button onClick={()=>setConfirmId(t.id)} className="p-1 rounded hover:bg-white/70 text-muted-foreground"><Trash2 size={13}/></button></>}</div>
                            </div>
                          })}
                        </div>
                      </td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>All Schedule Entries</CardTitle><CardDescription>List view for editing and review.</CardDescription></CardHeader>
        <CardContent>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Day</th><th className="py-2 pr-4">Time</th><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Teacher</th><th className="py-2 pr-4">Classroom</th><th className="py-2">Actions</th></tr></thead><tbody>
            {visible.map(t => <tr key={t.id} className="border-b border-border/60"><td className="py-3 pr-4">{t.day}</td><td className="py-3 pr-4">{t.startTime} - {t.endTime}</td><td className="py-3 pr-4">{cFull(t.courseId)}</td><td className="py-3 pr-4">{tName(t.teacherId)}</td><td className="py-3 pr-4">{rName(t.classroomId)}</td><td className="py-3">{!isReadOnly && <div className="flex gap-1"><button onClick={()=>openEdit(t)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(t.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></div>}</td></tr>)}
            {visible.length===0 && <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No schedule entries.</td></tr>}
          </tbody></table></div>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-2xl"><DialogHeader><div><DialogTitle>{editing?'Edit Schedule':'Add Schedule'}</DialogTitle><DialogDescription>Assign course, teacher, classroom, and time.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label>Course *</Label><Select value={form.courseId} onChange={e=>{const c=courses.find(x=>x.id===e.target.value); setForm({...form,courseId:e.target.value, departmentId:c?.departmentId||form.departmentId, programId:c?.programId||form.programId, teacherId:c?.teacherId||form.teacherId})}}><option value="">Select course</option>{courses.map(c=><option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</Select></div>
            <div><Label>Teacher *</Label><Select value={form.teacherId} onChange={e=>setForm({...form,teacherId:e.target.value})}><option value="">Select teacher</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}</Select></div>
            <div><Label>Classroom *</Label><Select value={form.classroomId} onChange={e=>setForm({...form,classroomId:e.target.value})}><option value="">Select classroom</option>{classrooms.map(c=><option key={c.id} value={c.id}>{c.name} ({c.building})</option>)}</Select></div>
            <div><Label>Day</Label><Select value={form.day} onChange={e=>setForm({...form,day:e.target.value})}>{days.map(d=><option key={d}>{d}</option>)}</Select></div>
            <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})}><option>2026/2027</option><option>2025/2026</option></Select></div>
            <div><Label>Start Time</Label><Input type="time" value={form.startTime} onChange={e=>setForm({...form,startTime:e.target.value})} /></div>
            <div><Label>End Time</Label><Input type="time" value={form.endTime} onChange={e=>setForm({...form,endTime:e.target.value})} /></div>
            <div><Label>Semester</Label><Select value={form.semester} onChange={e=>setForm({...form,semester:e.target.value})}><option>Semester I</option><option>Semester II</option></Select></div>
          </div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Add Schedule'}</Button></div>
        </form></DialogContent></Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Schedule</DialogTitle><DialogDescription>Remove this timetable entry.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{
        if (confirmId) {
          const entry = timetables.find(t => t.id === confirmId)
          if (entry) {
            const course = courses.find(c => c.id === entry.courseId)
            const classroom = classrooms.find(r => r.id === entry.classroomId)
            
            // Notify teacher about cancellation
            add('notifications', {
              id: uid('notif'),
              title: 'Class Cancelled',
              message: `${course?.name || 'A class'} scheduled for ${entry.day} at ${entry.startTime} has been cancelled.`,
              type: 'warning',
              read: false,
              userId: entry.teacherId,
              link: '/timetable',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            })
            
            // Notify enrolled students about cancellation
            const enrolledStudents = enrollments.filter(e => e.courseId === entry.courseId && e.status !== 'Withdrawn')
            enrolledStudents.forEach(enrollment => {
              add('notifications', {
                id: uid('notif'),
                title: 'Class Cancelled',
                message: `${course?.name || 'Your class'} on ${entry.day} at ${entry.startTime} in ${classroom?.name || 'Room'} has been cancelled.`,
                type: 'warning',
                read: false,
                userId: enrollment.studentId,
                link: '/timetable',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              })
            })
          }
          
          remove('timetables', confirmId)
          toast.success('Schedule deleted.')
          setConfirmId(null)
        }
      }}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
