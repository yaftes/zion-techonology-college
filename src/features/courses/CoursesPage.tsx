import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2, Eye } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Button } from '@/components/ui/button'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { uid } from '@/lib/utils'
import type { Course } from '@/types'

const empty = { code:'', name:'', description:'', departmentId:'', programId:'', creditHours:3, semester:'Semester I', academicYear:'2026/2027', teacherId:'', status:'Active' }

export function CoursesPage() {
  const { courses, departments, programs, teachers, enrollments, students, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isStudent = session?.role === 'Student'
  const isTeacher = session?.role === 'Teacher'
  const isReadOnly = isStudent || isTeacher

  const [open, setOpen] = useState(false); const [editing, setEditing] = useState<Course|null>(null); const [form, setForm] = useState<any>(empty); const [confirmId, setConfirmId] = useState<string|null>(null)
  const [deptFilter, setDeptFilter] = useState(''); const [semFilter, setSemFilter] = useState(''); const [view, setView] = useState<Course|null>(null)

  const filtered = useMemo(() => {
    let list = courses.filter(c=>(!deptFilter||c.departmentId===deptFilter)&&(!semFilter||c.semester===semFilter))
    if (isStudent && session) {
      const myIds = enrollments.filter(e => e.studentId === session.userId && e.status !== 'Withdrawn').map(e => e.courseId)
      list = list.filter(c => myIds.includes(c.id))
    }
    if (isTeacher && session) {
      list = list.filter(c => c.teacherId === session.userId)
    }
    return list
  }, [courses, deptFilter, semFilter, enrollments, session, isStudent, isTeacher])
  const deptName=(id:string)=>departments.find(d=>d.id===id)?.name||'—'
  const progName=(id:string)=>programs.find(p=>p.id===id)?.name||'—'
  const teacherName=(id?:string)=>{const t=teachers.find(x=>x.id===id); return t?`${t.firstName} ${t.lastName}`:'Unassigned'}
  const openAdd=()=>{setEditing(null);setForm({...empty,departmentId:departments[0]?.id||'',programId:programs[0]?.id||''});setOpen(true)}
  const openEdit=(c:Course)=>{setEditing(c);setForm({...c,teacherId:c.teacherId||''});setOpen(true)}
  const submit=(e:React.FormEvent)=>{e.preventDefault(); if(!form.code||!form.name||!form.departmentId||!form.programId){toast.error('Please fill required fields.');return;} const payload={...form,creditHours:Number(form.creditHours),teacherId:form.teacherId||undefined}; if(editing){update('courses',editing.id,payload);toast.success('Course updated.')} else {add('courses',{...payload,id:uid('crs'),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});toast.success('Course added.')} setOpen(false)}

  const columns=[
    {key:'name',header:'Course',render:(c:Course)=><div><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.code}</p></div>},
    {key:'department',header:'Department',render:(c:Course)=>deptName(c.departmentId)},
    {key:'program',header:'Program',render:(c:Course)=><span className="block max-w-[180px] truncate">{progName(c.programId)}</span>},
    {key:'teacher',header:'Teacher',render:(c:Course)=>teacherName(c.teacherId)},
    {key:'creditHours',header:'Credits'},
    {key:'semester',header:'Semester'},
    {key:'status',header:'Status',render:(c:Course)=><Badge variant={statusVariant(c.status)}>{c.status}</Badge>},
    {key:'actions',header:'Actions',render:(c:Course)=><div className="flex gap-1"><button onClick={()=>setView(c)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Eye size={16}/></button>{!isReadOnly && <><button onClick={()=>openEdit(c)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(c.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></>}</div>},
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Courses" description="Manage course catalog, assignments, and enrollment visibility." breadcrumbs={[{label:'Home'},{label:'Courses'}]} action={!isReadOnly ? <Button onClick={openAdd}><Plus size={16}/>Add Course</Button> : undefined} />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search courses..." searchKeys={['name','code','semester']} filters={[
        {key:'dept',label:'All Departments',value:deptFilter,onChange:setDeptFilter,options:departments.map(d=>({label:d.name,value:d.id}))},
        {key:'sem',label:'All Semesters',value:semFilter,onChange:setSemFilter,options:[{label:'Semester I',value:'Semester I'},{label:'Semester II',value:'Semester II'}]},
      ]} />
      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-3xl"><DialogHeader><div><DialogTitle>{editing?'Edit Course':'Add Course'}</DialogTitle><DialogDescription>Course details, assignment, and academic period.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><Label>Course Code *</Label><Input value={form.code} onChange={e=>setForm({...form,code:e.target.value})} required/></div>
            <div className="lg:col-span-2"><Label>Course Name *</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
            <div><Label>Department *</Label><Select value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value,programId:'',teacherId:''})} required><option value="">Select department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
            <div><Label>Program *</Label><Select value={form.programId} onChange={e=>setForm({...form,programId:e.target.value})} required><option value="">Select program</option>{programs.filter(p=>!form.departmentId||p.departmentId===form.departmentId).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
            <div><Label>Assigned Teacher</Label><Select value={form.teacherId} onChange={e=>setForm({...form,teacherId:e.target.value})}><option value="">Unassigned</option>{teachers.filter(t=>!form.departmentId||t.departmentId===form.departmentId).map(t=><option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}</Select></div>
            <div><Label>Credit Hours</Label><Input type="number" min={1} max={10} value={form.creditHours} onChange={e=>setForm({...form,creditHours:e.target.value})}/></div>
            <div><Label>Semester</Label><Select value={form.semester} onChange={e=>setForm({...form,semester:e.target.value})}><option>Semester I</option><option>Semester II</option></Select></div>
            <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})}><option>2026/2027</option><option>2025/2026</option></Select></div>
            <div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>Inactive</option></Select></div>
            <div className="sm:col-span-2 lg:col-span-3"><Label>Description</Label><Textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></div>
          </div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Add Course'}</Button></div>
        </form></DialogContent></Dialog>

      <Dialog open={!!view} onOpenChange={(v)=>!v&&setView(null)}><DialogContent className="max-w-2xl"><DialogHeader><div><DialogTitle>{view?.name}</DialogTitle><DialogDescription>{view?.code} · Course details</DialogDescription></div><DialogClose onClose={()=>setView(null)}/></DialogHeader>
        {view && (()=>{ const enrolled = enrollments.filter(e=>e.courseId===view.id); return <div className="space-y-4 text-sm">
          <p className="text-muted-foreground">{view.description}</p>
          <div className="grid gap-3 sm:grid-cols-2">{[['Department',deptName(view.departmentId)],['Program',progName(view.programId)],['Teacher',teacherName(view.teacherId)],['Credits',String(view.creditHours)],['Semester',view.semester],['Academic Year',view.academicYear]].map(([k,v])=><div key={k} className="flex justify-between border-b border-border/60 pb-2"><span className="text-muted-foreground">{k}</span><span className="font-medium text-right">{v}</span></div>)}</div>
          <div><p className="font-semibold mb-2">Enrolled Students ({enrolled.length})</p><div className="max-h-48 overflow-auto space-y-2">{enrolled.map(e=>{const s=students.find(x=>x.id===e.studentId); return <div key={e.id} className="flex justify-between border-b border-border/60 pb-2"><span>{s?`${s.firstName} ${s.lastName}`:'Unknown'}</span><span className="text-muted-foreground">{s?.studentId}</span></div>})}{enrolled.length===0&&<p className="text-muted-foreground">No students enrolled.</p>}</div></div>
        </div>})()}
      </DialogContent></Dialog>

      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Course</DialogTitle><DialogDescription>Remove this course record.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{if(confirmId){remove('courses',confirmId);toast.success('Course deleted.');setConfirmId(null)}}}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
