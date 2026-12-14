import { useMemo, useState } from 'react'
import { Plus, Trash2, Download, FileText, Video, Music, Link, File, Presentation } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { formatDate, uid } from '@/lib/utils'
import type { CourseMaterial, MaterialType } from '@/types'

const MATERIAL_TYPES: MaterialType[] = ['PDF', 'Video', 'Audio', 'Presentation', 'Document', 'Link', 'Other']

const emptyMaterial = {
  courseId: '', title: '', description: '', type: 'PDF' as MaterialType,
  url: '', topic: '', uploadedBy: '', academicYear: '2026/2027', semester: 'Semester I',
}

function MaterialIcon({ type }: { type: MaterialType }) {
  const cls = 'shrink-0'
  if (type === 'PDF' || type === 'Document') return <FileText size={18} className={cls} />
  if (type === 'Video') return <Video size={18} className={cls} />
  if (type === 'Audio') return <Music size={18} className={cls} />
  if (type === 'Presentation') return <Presentation size={18} className={cls} />
  if (type === 'Link') return <Link size={18} className={cls} />
  return <File size={18} className={cls} />
}

function typeColor(type: MaterialType): string {
  if (type === 'PDF') return 'text-red-500'
  if (type === 'Video') return 'text-blue-500'
  if (type === 'Audio') return 'text-purple-500'
  if (type === 'Presentation') return 'text-orange-500'
  if (type === 'Document') return 'text-blue-600'
  if (type === 'Link') return 'text-emerald-500'
  return 'text-muted-foreground'
}

export function LMSPage() {
  const { materials, courses, enrollments, settings, add, remove } = useAppStore()
  const session = settings.currentSession
  const isTeacher = session?.role === 'Teacher'
  const isStudent = session?.role === 'Student'

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<any>(emptyMaterial)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [selectedCourse, setSelectedCourse] = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  const myCourses = useMemo(() => {
    if (isTeacher && session) return courses.filter(c => c.teacherId === session.userId)
    if (isStudent && session) {
      const myIds = enrollments.filter(e => e.studentId === session.userId && e.status !== 'Withdrawn').map(e => e.courseId)
      return courses.filter(c => myIds.includes(c.id))
    }
    return courses
  }, [courses, enrollments, isTeacher, isStudent, session])

  const visibleMaterials = useMemo(() => {
    const myCourseIds = myCourses.map(c => c.id)
    return materials.filter(m =>
      myCourseIds.includes(m.courseId) &&
      (!selectedCourse || m.courseId === selectedCourse) &&
      (!typeFilter || m.type === typeFilter)
    )
  }, [materials, myCourses, selectedCourse, typeFilter])

  const groupedByTopic = useMemo(() => {
    const groups: Record<string, CourseMaterial[]> = {}
    visibleMaterials.forEach(m => {
      const key = m.topic || 'General'
      if (!groups[key]) groups[key] = []
      groups[key].push(m)
    })
    return groups
  }, [visibleMaterials])

  const getCourse = (id: string) => courses.find(c => c.id === id)

  const openAdd = () => {
    setForm({ ...emptyMaterial, courseId: myCourses[0]?.id || '', uploadedBy: session?.name || '' })
    setOpen(true)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.courseId || !form.title || !form.url) {
      toast.error('Course, title and URL are required.')
      return
    }
    add('materials', {
      ...form,
      id: uid('mat'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as CourseMaterial)
    toast.success('Material uploaded successfully.')
    setOpen(false)
  }

  const deleteMaterial = () => {
    if (!confirmId) return
    remove('materials', confirmId)
    toast.success('Material removed.')
    setConfirmId(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Materials"
        description={isStudent ? 'Access course materials uploaded by your teachers.' : 'Upload and manage course learning materials.'}
        breadcrumbs={[{ label: 'Home' }, { label: 'Learning Materials' }]}
        action={isTeacher ? <Button onClick={openAdd}><Plus size={16} />Upload Material</Button> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Materials</p><p className="mt-2 text-2xl font-semibold">{visibleMaterials.length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Courses</p><p className="mt-2 text-2xl font-semibold">{myCourses.length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Topics</p><p className="mt-2 text-2xl font-semibold">{Object.keys(groupedByTopic).length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Video Lessons</p><p className="mt-2 text-2xl font-semibold">{visibleMaterials.filter(m => m.type === 'Video').length}</p></CardContent></Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="w-56">
          <Select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}>
            <option value="">All Courses</option>
            {myCourses.map(c => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
          </Select>
        </div>
        <div className="w-44">
          <Select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            {MATERIAL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </Select>
        </div>
      </div>

      {Object.keys(groupedByTopic).length === 0 ? (
        <Card><CardContent className="p-12 text-center">
          <File size={40} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">No materials found</p>
          <p className="text-xs text-muted-foreground mt-1">{isTeacher ? 'Upload your first learning material using the button above.' : 'No materials have been uploaded for your courses yet.'}</p>
        </CardContent></Card>
      ) : (
        Object.entries(groupedByTopic).map(([topic, items]) => (
          <Card key={topic}>
            <CardHeader>
              <CardTitle className="text-base">{topic}</CardTitle>
              <CardDescription>{items.length} material{items.length !== 1 ? 's' : ''}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map(m => {
                  const course = getCourse(m.courseId)
                  return (
                    <div key={m.id} className="flex items-start gap-3 rounded-lg border border-border p-3 hover:bg-muted/30 transition-colors">
                      <div className={`mt-0.5 ${typeColor(m.type)}`}>
                        <MaterialIcon type={m.type} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{m.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{course?.code} · {m.type}</p>
                        {m.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{m.description}</p>}
                        <div className="mt-2 flex items-center gap-2">
                          <Badge variant="muted">{m.type}</Badge>
                          <span className="text-xs text-muted-foreground">{formatDate(m.createdAt)}</span>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <a
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                          >
                            <Download size={12} />
                            {m.type === 'Link' ? 'Open Link' : 'Download'}
                          </a>
                          {isTeacher && session?.userId === m.uploadedBy && (
                            <button
                              onClick={() => setConfirmId(m.id)}
                              className="text-xs text-red-500 hover:underline"
                            >
                              Remove
                            </button>
                          )}
                          {!isTeacher && !isStudent && (
                            <button
                              onClick={() => setConfirmId(m.id)}
                              className="text-xs text-red-500 hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        ))
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div>
              <DialogTitle>Upload Learning Material</DialogTitle>
              <DialogDescription>Add a new material for your students to access.</DialogDescription>
            </div>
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Title *</Label>
                <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Week 1 - Introduction Slides" />
              </div>
              <div>
                <Label>Material Type *</Label>
                <Select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  {MATERIAL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </Select>
              </div>
              <div>
                <Label>Topic / Chapter</Label>
                <Input value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} placeholder="e.g. Chapter 1, Week 1" />
              </div>
              <div className="sm:col-span-2">
                <Label>URL / Link *</Label>
                <Input value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} required placeholder="https://drive.google.com/... or any file URL" />
              </div>
              <div>
                <Label>Academic Year</Label>
                <Select value={form.academicYear} onChange={e => setForm({ ...form, academicYear: e.target.value })}>
                  <option>2026/2027</option><option>2025/2026</option>
                </Select>
              </div>
              <div>
                <Label>Semester</Label>
                <Select value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })}>
                  <option>Semester I</option><option>Semester II</option>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Brief description of this material..." className="min-h-[80px]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Upload Material</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={v => !v && setConfirmId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div>
              <DialogTitle>Remove Material</DialogTitle>
              <DialogDescription>This material will be permanently removed.</DialogDescription>
            </div>
            <DialogClose onClose={() => setConfirmId(null)} />
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={deleteMaterial}>Remove</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
