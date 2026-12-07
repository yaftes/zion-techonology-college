import { useMemo, useState } from 'react'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Button } from '@/components/ui/button'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { uid, formatDate } from '@/lib/utils'
import type { Enrollment } from '@/types'
import { Card, CardContent } from '@/components/ui/card'

const empty = { studentId:'', courseId:'', programId:'', academicYear:'2026/2027', semester:'Semester I', enrollmentDate: new Date().toISOString().slice(0,10), status:'Active' }

export function EnrollmentsPage() {
  const { enrollments, students, courses, programs, add, update, remove } = useAppStore()
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState<Enrollment|null>(null); const [form, setForm] = useState<any>(empty); const [confirmId, setConfirmId] = useState<string|null>(null)
  const [statusFilter, setStatusFilter] = useState(''); const [semFilter, setSemFilter] = useState('')
  const filtered = useMemo(()=>enrollments.filter(e=>(!statusFilter||e.status===statusFilter)&&(!semFilter||e.semester===semFilter)),[enrollments,statusFilter,semFilter])
  const sName=(id:string)=>{const s=students.find(x=>x.id===id); return s?`${s.firstName} ${s.lastName}`:'—'}
  const cName=(id:string)=>{const c=courses.find(x=>x.id===id); return c?`${c.code} - ${c.name}`:'—'}
  const pName=(id:string)=>programs.find(p=>p.id===id)?.name||'—'
  const openAdd=()=>{setEditing(null);setForm({...empty,studentId:students[0]?.id||'',courseId:courses[0]?.id||'',programId:programs[0]?.id||''});setOpen(true)}
  const openEdit=(e:Enrollment)=>{setEditing(e);setForm({...e});setOpen(true)}
  const submit=(ev:React.FormEvent)=>{ev.preventDefault(); if(!form.studentId||!form.courseId){toast.error('Student and course are required.');return;} const dup = enrollments.find(x=>x.studentId===form.studentId && x.courseId===form.courseId && x.semester===form.semester && x.academicYear===form.academicYear && x.id !== editing?.id); if(dup){toast.error('This student is already enrolled in this course for the selected semester.'); return;} const course=courses.find(c=>c.id===form.courseId); const payload={...form, programId: course?.programId || form.programId}; if(editing){update('enrollments',editing.id,payload);toast.success('Enrollment updated.')} else {add('enrollments',{...payload,id:uid('enr'),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});toast.success('Student enrolled successfully.')} setOpen(false)}
  const stats = {
    total: enrollments.length,
    active: enrollments.filter(e=>e.status==='Active').length,
    pending: enrollments.filter(e=>e.status==='Pending').length,
    completed: enrollments.filter(e=>e.status==='Completed').length,
  }
  const columns=[
    {key:'student',header:'Student',render:(e:Enrollment)=>{const s=students.find(x=>x.id===e.studentId); return <div><p className="font-medium">{sName(e.studentId)}</p><p className="text-xs text-muted-foreground">{s?.studentId||'—'}</p></div>}},
    {key:'course',header:'Course',render:(e:Enrollment)=>cName(e.courseId)},
    {key:'program',header:'Program',render:(e:Enrollment)=><span className="block max-w-[180px] truncate">{pName(e.programId)}</span>},
    {key:'academicYear',header:'Academic Year'},
    {key:'semester',header:'Semester'},
    {key:'status',header:'Status',render:(e:Enrollment)=><Badge variant={statusVariant(e.status)}>{e.status}</Badge>},
    {key:'actions',header:'Actions',render:(e:Enrollment)=><div className="flex gap-1"><button onClick={()=>openEdit(e)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(e.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></div>},
  ]
  return (
    <div className="space-y-6">
      <PageHeader title="Enrollments" description="Manage student course registrations and enrollment status." breadcrumbs={[{label:'Home'},{label:'Enrollments'}]} action={<Button onClick={openAdd}><Plus size={16}/>New Enrollment</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Total Enrollments',stats.total],['Active',stats.active],['Pending',stats.pending],['Completed',stats.completed]].map(([l,v])=><Card key={l as string}><CardContent className="p-5"><p className="text-sm text-muted-foreground">{l}</p><p className="mt-2 text-2xl font-semibold">{v}</p></CardContent></Card>)}</div>
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search by student or course..." searchKeys={['studentId','courseId','semester','academicYear']} filters={[
        {key:'status',label:'All Statuses',value:statusFilter,onChange:setStatusFilter,options:['Active','Pending','Completed','Withdrawn'].map(s=>({label:s,value:s}))},
        {key:'sem',label:'All Semesters',value:semFilter,onChange:setSemFilter,options:[{label:'Semester I',value:'Semester I'},{label:'Semester II',value:'Semester II'}]},
      ]} />
      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-lg"><DialogHeader><div><DialogTitle>{editing?'Edit Enrollment':'New Enrollment'}</DialogTitle><DialogDescription>Assign a student to a course for an academic term.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Student *</Label><Select value={form.studentId} onChange={e=>{const s=students.find(x=>x.id===e.target.value); setForm({...form,studentId:e.target.value, programId:s?.programId||form.programId})}} required><option value="">Select student</option>{students.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
          <div><Label>Course *</Label><Select value={form.courseId} onChange={e=>{const c=courses.find(x=>x.id===e.target.value); setForm({...form,courseId:e.target.value, semester:c?.semester||form.semester, programId:c?.programId||form.programId})}} required><option value="">Select course</option>{courses.map(c=><option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}</Select></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})}><option>2026/2027</option><option>2025/2026</option></Select></div><div><Label>Semester</Label><Select value={form.semester} onChange={e=>setForm({...form,semester:e.target.value})}><option>Semester I</option><option>Semester II</option></Select></div></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Enrollment Date</Label><input type="date" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.enrollmentDate} onChange={e=>setForm({...form,enrollmentDate:e.target.value})} /></div><div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>Pending</option><option>Completed</option><option>Withdrawn</option></Select></div></div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Enroll Student'}</Button></div>
        </form></DialogContent></Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Enrollment</DialogTitle><DialogDescription>Remove this enrollment record.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{if(confirmId){remove('enrollments',confirmId);toast.success('Enrollment deleted.');setConfirmId(null)}}}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
