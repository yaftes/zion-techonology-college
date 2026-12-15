import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Video, Calendar, Clock, ExternalLink } from 'lucide-react'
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
import type { OnlineClass, AppNotification } from '@/types'

const PLATFORMS = ['Jitsi', 'Zoom', 'Google Meet', 'Microsoft Teams', 'Other'] as const

const emptySession = {
  courseId: '', teacherId: '', title: '', description: '',
  scheduledDate: new Date().toISOString().slice(0, 10),
  startTime: '09:00', endTime: '10:00',
  meetingLink: '', platform: 'Zoom' as const,
  status: 'Scheduled' as const,
  academicYear: '2026/2027', semester: 'Semester I',
}

export function OnlineClassesPage() {
  const { onlineClasses, courses, enrollments, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isTeacher = session?.role === 'Teacher'
  const isStudent = session?.role === 'Student'

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<OnlineClass | null>(null)
  const [form, setForm] = useState<any>(emptySession)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState('')

  const myCourses = useMemo(() => {
    if (isTeacher && session) return courses.filter(c => c.teacherId === session.userId)
    if (isStudent && session) {
      const myIds = enrollments.filter(e => e.studentId === session.userId && e.status !== 'Withdrawn').map(e => e.courseId)
      return courses.filter(c => myIds.includes(c.id))
    }
    return courses
  }, [courses, enrollments, isTeacher, isStudent, session])

  const visibleSessions = useMemo(() => {
    const myCourseIds = myCourses.map(c => c.id)
    return onlineClasses
      .filter(s => myCourseIds.includes(s.courseId) && (!statusFilter || s.status === statusFilter))
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
  }, [onlineClasses, myCourses, statusFilter])

  const upcoming = visibleSessions.filter(s => s.status === 'Scheduled')
  const completed = visibleSessions.filter(s => s.status === 'Completed')
  const live = visibleSessions.filter(s => s.status === 'Live')

  const getCourse = (id: string) => courses.find(c => c.id === id)

  const openAdd = () => {
    setEditing(null)
    setForm({ ...emptySession, courseId: myCourses[0]?.id || '', teacherId: session?.userId || '' })
    setOpen(true)
  }

  const openEdit = (s: OnlineClass) => { setEditing(s); setForm({ ...s }); setOpen(true) }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.courseId || !form.title || !form.meetingLink) { toast.error('Course, title and meeting link are required.'); return }
    if (form.startTime >= form.endTime) { toast.error('End time must be after start time.'); return }
    const payload = { ...form }
    if (editing) {
      update('onlineClasses', editing.id, payload)
      toast.success('Session updated.')
    } else {
      const newSession: OnlineClass = {
        ...payload,
        id: uid('ocl'),
        sessionId: `ZTC-OC-${String(1000 + onlineClasses.length + 1)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      add('onlineClasses', newSession)

      const enrolledStudentIds = enrollments
        .filter(e => e.courseId === form.courseId && e.status !== 'Withdrawn')
        .map(e => e.studentId)

      const course = getCourse(form.courseId)

      enrolledStudentIds.forEach(studentId => {
        add('notifications', {
          id: uid('ntf'),
          title: 'Online Class Scheduled',
          message: `${form.title} for ${course?.code || 'your course'} is scheduled on ${formatDate(form.scheduledDate)} at ${form.startTime}.`,
          type: 'info',
          read: false,
          userId: studentId,
          link: '/online-classes',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as AppNotification)
      })

      toast.success(`Online class scheduled. ${enrolledStudentIds.length} student${enrolledStudentIds.length !== 1 ? 's' : ''} notified.`)
    }
    setOpen(false)
  }

  const platformColor = (platform: string) => {
    if (platform === 'Zoom') return 'text-blue-600'
    if (platform === 'Google Meet') return 'text-green-600'
    if (platform === 'Microsoft Teams') return 'text-purple-600'
    if (platform === 'Jitsi') return 'text-orange-600'
    return 'text-muted-foreground'
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Online Classes"
        description={isStudent ? 'Join your scheduled virtual classroom sessions.' : 'Schedule and manage online class sessions.'}
        breadcrumbs={[{ label: 'Home' }, { label: 'Online Classes' }]}
        action={isTeacher ? <Button onClick={openAdd}><Plus size={16} />Schedule Class</Button> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Sessions" value={visibleSessions.length} icon={Video} tone="blue" />
        <StatCard title="Live Now" value={live.length} icon={Video} tone="rose" />
        <StatCard title="Upcoming" value={upcoming.length} icon={Calendar} tone="green" />
        <StatCard title="Completed" value={completed.length} icon={Clock} tone="amber" />
      </div>

      <div className="flex items-center gap-3">
        <div className="w-48">
          <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Live">Live</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </Select>
        </div>
      </div>

      {live.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-red-600 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
            Live Now
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {live.map(s => {
              const course = getCourse(s.courseId)
              return (
                <Card key={s.id} className="border-red-200 dark:border-red-900">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <p className="font-semibold text-sm">{s.title}</p>
                        <p className="text-xs text-muted-foreground">{course?.code} · {s.platform}</p>
                      </div>
                      <Badge variant="danger">Live</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">{s.startTime} - {s.endTime}</p>
                    <a href={s.meetingLink} target="_blank" rel="noopener noreferrer">
                      <Button className="w-full" size="sm">
                        <ExternalLink size={14} />Join Now
                      </Button>
                    </a>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {visibleSessions.length === 0 ? (
        <Card><CardContent className="p-12 text-center">
          <Video size={40} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">No sessions found</p>
          <p className="text-xs text-muted-foreground mt-1">{isTeacher ? 'Schedule your first online class using the button above.' : 'No online classes have been scheduled for your courses yet.'}</p>
        </CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSessions.filter(s => s.status !== 'Live').map(s => {
            const course = getCourse(s.courseId)
            return (
              <Card key={s.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{s.title}</p>
                      <p className="text-xs text-muted-foreground">{course?.code} - {course?.name}</p>
                    </div>
                    <Badge variant={statusVariant(s.status)}>{s.status}</Badge>
                  </div>
                  {s.description && <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{s.description}</p>}
                  <div className="space-y-1 text-xs text-muted-foreground mb-3">
                    <div className="flex items-center gap-1.5"><Calendar size={12} /><span>{formatDate(s.scheduledDate)}</span></div>
                    <div className="flex items-center gap-1.5"><Clock size={12} /><span>{s.startTime} - {s.endTime}</span></div>
                    <div className={`flex items-center gap-1.5 font-medium ${platformColor(s.platform)}`}><Video size={12} /><span>{s.platform}</span></div>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.status === 'Scheduled' && (
                      <a href={s.meetingLink} target="_blank" rel="noopener noreferrer" className="flex-1">
                        <Button size="sm" variant="outline" className="w-full"><ExternalLink size={12} />Join</Button>
                      </a>
                    )}
                    {isTeacher && (
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={14} /></button>
                        <button onClick={() => setConfirmId(s.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
                    )}
                    {!isTeacher && !isStudent && (
                      <div className="flex gap-1 ml-auto">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={14} /></button>
                        <button onClick={() => setConfirmId(s.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div><DialogTitle>{editing ? 'Edit Session' : 'Schedule Online Class'}</DialogTitle><DialogDescription>Set up a virtual classroom session for your students.</DialogDescription></div>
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
            <div><Label>Session Title *</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Week 3 - Data Structures Review" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Date *</Label><Input type="date" value={form.scheduledDate} onChange={e => setForm({ ...form, scheduledDate: e.target.value })} required /></div>
              <div><Label>Platform</Label><Select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>{PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}</Select></div>
              <div><Label>Start Time</Label><Input type="time" value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })} /></div>
              <div><Label>End Time</Label><Input type="time" value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Meeting Link *</Label><Input value={form.meetingLink} onChange={e => setForm({ ...form, meetingLink: e.target.value })} required placeholder="https://zoom.us/j/... or meet.google.com/..." /></div>
              <div><Label>Status</Label><Select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option value="Scheduled">Scheduled</option><option value="Live">Live</option><option value="Completed">Completed</option><option value="Cancelled">Cancelled</option></Select></div>
              <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e => setForm({ ...form, academicYear: e.target.value })}><option>2026/2027</option><option>2025/2026</option></Select></div>
              <div className="sm:col-span-2"><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="min-h-[80px]" placeholder="What will be covered in this session?" /></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save Changes' : 'Schedule Class'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={v => !v && setConfirmId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div><DialogTitle>Delete Session</DialogTitle><DialogDescription>This online class session will be permanently removed.</DialogDescription></div>
            <DialogClose onClose={() => setConfirmId(null)} />
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { if (confirmId) { remove('onlineClasses', confirmId); toast.success('Session deleted.'); setConfirmId(null) } }}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
