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
import { Card, CardContent } from '@/components/ui/card'
import { uid } from '@/lib/utils'
import type { Department } from '@/types'

const empty = { code:'', name:'', headTeacherId:'', description:'', status:'Active' }

export function DepartmentsPage() {
  const { departments, teachers, students, programs, add, update, remove } = useAppStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Department|null>(null)
  const [form, setForm] = useState<any>(empty)
  const [confirmId, setConfirmId] = useState<string|null>(null)
  const [view, setView] = useState<Department|null>(null)
  const tName = (id?: string) => { const t = teachers.find(x=>x.id===id); return t? `${t.firstName} ${t.lastName}` : '—' }
  const openAdd = () => { setEditing(null); setForm(empty); setOpen(true) }
  const openEdit = (d: Department) => { setEditing(d); setForm({...d, headTeacherId:d.headTeacherId||''}); setOpen(true) }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.code) { toast.error('Name and code are required.'); return }
    const payload = { ...form, headTeacherId: form.headTeacherId || undefined }
    if (editing) { update('departments', editing.id, payload); toast.success('Department updated.') }
    else { add('departments', { ...payload, id: uid('dep'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); toast.success('Department added.') }
    setOpen(false)
  }
  const columns = [
    { key:'name', header:'Department', render:(d:Department)=><div><p className="font-medium">{d.name}</p><p className="text-xs text-muted-foreground">{d.code}</p></div> },
    { key:'head', header:'Department Head', render:(d:Department)=>tName(d.headTeacherId) },
    { key:'students', header:'Students', render:(d:Department)=>students.filter(s=>s.departmentId===d.id).length },
    { key:'teachers', header:'Teachers', render:(d:Department)=>teachers.filter(t=>t.departmentId===d.id).length },
    { key:'programs', header:'Programs', render:(d:Department)=>programs.filter(p=>p.departmentId===d.id).length },
    { key:'status', header:'Status', render:(d:Department)=><Badge variant={statusVariant(d.status)}>{d.status}</Badge> },
    { key:'actions', header:'Actions', render:(d:Department)=><div className="flex gap-1"><button onClick={()=>setView(d)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Eye size={16}/></button><button onClick={()=>openEdit(d)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(d.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></div> },
  ]
  return (
    <div className="space-y-6">
      <PageHeader title="Departments" description="Manage academic departments and their leadership." breadcrumbs={[{label:'Home'},{label:'Departments'}]} action={<Button onClick={openAdd}><Plus size={16}/>Add Department</Button>} />
      <DataTable data={departments} columns={columns} searchPlaceholder="Search departments..." searchKeys={['name','code','description']} />
      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-lg"><DialogHeader><div><DialogTitle>{editing?'Edit Department':'Add Department'}</DialogTitle><DialogDescription>Department details and head assignment.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Code *</Label><Input value={form.code} onChange={e=>setForm({...form,code:e.target.value})} required/></div><div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>Inactive</option></Select></div></div>
          <div><Label>Department Name *</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
          <div><Label>Department Head</Label><Select value={form.headTeacherId} onChange={e=>setForm({...form,headTeacherId:e.target.value})}><option value="">Select teacher</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}</Select></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} /></div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Add Department'}</Button></div>
        </form></DialogContent></Dialog>
      <Dialog open={!!view} onOpenChange={(v)=>!v&&setView(null)}><DialogContent className="max-w-2xl"><DialogHeader><div><DialogTitle>{view?.name}</DialogTitle><DialogDescription>{view?.code} · Department overview</DialogDescription></div><DialogClose onClose={()=>setView(null)}/></DialogHeader>
        {view && <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{view.description}</p>
          <div className="grid gap-3 sm:grid-cols-3"><Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Students</p><p className="text-xl font-semibold">{students.filter(s=>s.departmentId===view.id).length}</p></CardContent></Card><Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Teachers</p><p className="text-xl font-semibold">{teachers.filter(t=>t.departmentId===view.id).length}</p></CardContent></Card><Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Programs</p><p className="text-xl font-semibold">{programs.filter(p=>p.departmentId===view.id).length}</p></CardContent></Card></div>
          <div><p className="text-sm font-semibold mb-2">Programs</p><div className="space-y-2">{programs.filter(p=>p.departmentId===view.id).map(p=><div key={p.id} className="text-sm border-b border-border/60 pb-2">{p.name} <span className="text-muted-foreground">({p.code})</span></div>)}{programs.filter(p=>p.departmentId===view.id).length===0&&<p className="text-sm text-muted-foreground">No programs.</p>}</div></div>
        </div>}
      </DialogContent></Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Department</DialogTitle><DialogDescription>Remove this department record. Related records may need manual review.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{ if(confirmId){remove('departments',confirmId); toast.success('Department deleted.'); setConfirmId(null)} }}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
