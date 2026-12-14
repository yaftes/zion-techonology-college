import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, Eye, Download } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { Button } from '@/components/ui/button'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Avatar } from '@/components/common/Avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { downloadCSV, uid } from '@/lib/utils'
import type { Teacher } from '@/types'

const empty = { firstName:'', middleName:'', lastName:'', gender:'Male', dateOfBirth:'', email:'', phone:'', address:'', departmentId:'', specialization:'', qualification:'', employmentDate: new Date().toISOString().slice(0,10), status:'Active' }

export function TeachersPage() {
  const { teachers, departments, settings, add, update, remove } = useAppStore()
  const navigate = useNavigate()
  const session = settings.currentSession
  const isTeacher = session?.role === 'Teacher'

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Teacher | null>(null)
  const [form, setForm] = useState<any>(empty)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [deptFilter, setDeptFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const filtered = useMemo(() => {
    if (isTeacher && session) {
      return teachers.filter(t => t.id === session.userId)
    }
    return teachers.filter(t => (!deptFilter || t.departmentId === deptFilter) && (!statusFilter || t.status === statusFilter))
  }, [teachers, deptFilter, statusFilter, isTeacher, session])
  const getDept = (id: string) => departments.find(d=>d.id===id)?.name || '—'
  const openAdd = () => { setEditing(null); setForm({ ...empty, departmentId: departments[0]?.id || '' }); setOpen(true) }
  const openEdit = (t: Teacher) => { setEditing(t); setForm({ ...t }); setOpen(true) }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.firstName || !form.lastName || !form.email || !form.departmentId) { toast.error('Please fill required fields.'); return }
    if (editing) { update('teachers', editing.id, form); toast.success('Teacher updated.') }
    else { add('teachers', { ...form, id: uid('tch'), teacherId: `ZTC-T-${1200 + teachers.length}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); toast.success('Teacher added.') }
    setOpen(false)
  }

  const columns = [
    { key:'name', header:'Teacher', render: (t: Teacher) => <div className="flex items-center gap-3"><Avatar name={`${t.firstName} ${t.lastName}`} /><div><p className="font-medium">{t.firstName} {t.lastName}</p><p className="text-xs text-muted-foreground">{t.teacherId}</p></div></div> },
    { key:'departmentId', header:'Department', render: (t: Teacher) => getDept(t.departmentId) },
    { key:'specialization', header:'Specialization' },
    { key:'email', header:'Email' },
    { key:'phone', header:'Phone' },
    { key:'status', header:'Status', render: (t: Teacher) => <Badge variant={statusVariant(t.status)}>{t.status}</Badge> },
    { key:'actions', header:'Actions', render: (t: Teacher) => <div className="flex gap-1"><button onClick={()=>navigate(`/teachers/${t.id}`)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Eye size={16}/></button>{!isTeacher && <><button onClick={()=>openEdit(t)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(t.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></>}</div> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title={isTeacher ? 'My Profile' : 'Teacher Management'} description={isTeacher ? 'Your teacher profile and assigned courses.' : 'Manage faculty records, assignments, and profiles.'} breadcrumbs={[{label:'Home'},{label:'Teachers'}]} action={!isTeacher ? <><Button variant="outline" onClick={()=>{ downloadCSV('zion-teachers.csv', filtered.map(t=>({Teacher_ID:t.teacherId,Name:`${t.firstName} ${t.lastName}`,Gender:t.gender,Department:getDept(t.departmentId),Specialization:t.specialization,Email:t.email,Phone:t.phone,Status:t.status}))); toast.success('Teachers CSV exported.')}}><Download size={16}/>Export CSV</Button><Button onClick={openAdd}><Plus size={16}/>Add Teacher</Button></> : undefined} />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search teachers..." searchKeys={['firstName','lastName','teacherId','email','specialization']}
        filters={!isTeacher ? [
          { key:'dept', label:'All Departments', value:deptFilter, onChange:setDeptFilter, options: departments.map(d=>({label:d.name,value:d.id})) },
          { key:'status', label:'All Statuses', value:statusFilter, onChange:setStatusFilter, options:[{label:'Active',value:'Active'},{label:'On Leave',value:'On Leave'},{label:'Inactive',value:'Inactive'}] },
        ] : []} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><div><DialogTitle>{editing?'Edit Teacher':'Add Teacher'}</DialogTitle><DialogDescription>Manage teacher information and employment details.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)} /></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div><Label>First Name *</Label><Input value={form.firstName} onChange={e=>setForm({...form,firstName:e.target.value})} required/></div>
              <div><Label>Middle Name</Label><Input value={form.middleName} onChange={e=>setForm({...form,middleName:e.target.value})}/></div>
              <div><Label>Last Name *</Label><Input value={form.lastName} onChange={e=>setForm({...form,lastName:e.target.value})} required/></div>
              <div><Label>Gender</Label><Select value={form.gender} onChange={e=>setForm({...form,gender:e.target.value})}><option>Male</option><option>Female</option></Select></div>
              <div><Label>Date of Birth</Label><Input type="date" value={form.dateOfBirth} onChange={e=>setForm({...form,dateOfBirth:e.target.value})}/></div>
              <div><Label>Email *</Label><Input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div>
              <div><Label>Department *</Label><Select value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value})} required><option value="">Select department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
              <div><Label>Specialization</Label><Input value={form.specialization} onChange={e=>setForm({...form,specialization:e.target.value})}/></div>
              <div><Label>Qualification</Label><Input value={form.qualification} onChange={e=>setForm({...form,qualification:e.target.value})}/></div>
              <div><Label>Employment Date</Label><Input type="date" value={form.employmentDate} onChange={e=>setForm({...form,employmentDate:e.target.value})}/></div>
              <div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>On Leave</option><option>Inactive</option></Select></div>
              <div className="sm:col-span-2 lg:col-span-3"><Label>Address</Label><Input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Add Teacher'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Teacher</DialogTitle><DialogDescription>This will remove the teacher record permanently.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{ if(confirmId){ remove('teachers', confirmId); toast.success('Teacher deleted.'); setConfirmId(null)} }}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
