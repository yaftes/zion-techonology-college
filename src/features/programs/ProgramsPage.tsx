import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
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
import type { Program } from '@/types'

const empty = { code:'', name:'', departmentId:'', description:'', duration:'4 Years', level:'Degree', status:'Active' }

export function ProgramsPage() {
  const { programs, departments, add, update, remove } = useAppStore()
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState<Program|null>(null); const [form, setForm] = useState<any>(empty); const [confirmId, setConfirmId] = useState<string|null>(null)
  const [deptFilter, setDeptFilter] = useState('')
  const filtered = useMemo(()=>programs.filter(p=>!deptFilter||p.departmentId===deptFilter),[programs,deptFilter])
  const deptName = (id:string)=>departments.find(d=>d.id===id)?.name||'—'
  const openAdd=()=>{setEditing(null);setForm({...empty,departmentId:departments[0]?.id||''});setOpen(true)}
  const openEdit=(p:Program)=>{setEditing(p);setForm({...p});setOpen(true)}
  const submit=(e:React.FormEvent)=>{e.preventDefault(); if(!form.name||!form.code||!form.departmentId){toast.error('Code, name and department are required.');return;} if(editing){update('programs',editing.id,form);toast.success('Program updated.')} else {add('programs',{...form,id:uid('prg'),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});toast.success('Program added.')} setOpen(false)}
  const columns=[
    {key:'name',header:'Program',render:(p:Program)=><div><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{p.code}</p></div>},
    {key:'department',header:'Department',render:(p:Program)=>deptName(p.departmentId)},
    {key:'level',header:'Level'},
    {key:'duration',header:'Duration'},
    {key:'status',header:'Status',render:(p:Program)=><Badge variant={statusVariant(p.status)}>{p.status}</Badge>},
    {key:'actions',header:'Actions',render:(p:Program)=><div className="flex gap-1"><button onClick={()=>openEdit(p)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(p.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></div>},
  ]
  return (
    <div className="space-y-6">
      <PageHeader title="Programs" description="Manage academic programs offered by Zion Technology College." breadcrumbs={[{label:'Home'},{label:'Programs'}]} action={<Button onClick={openAdd}><Plus size={16}/>Add Program</Button>} />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search programs..." searchKeys={['name','code','level']} filters={[{key:'dept',label:'All Departments',value:deptFilter,onChange:setDeptFilter,options:departments.map(d=>({label:d.name,value:d.id}))}]} />
      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-lg"><DialogHeader><div><DialogTitle>{editing?'Edit Program':'Add Program'}</DialogTitle><DialogDescription>Program details and department assignment.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Code *</Label><Input value={form.code} onChange={e=>setForm({...form,code:e.target.value})} required/></div><div><Label>Level</Label><Select value={form.level} onChange={e=>setForm({...form,level:e.target.value})}><option>Degree</option><option>Diploma</option><option>Certificate</option></Select></div></div>
          <div><Label>Program Name *</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Department *</Label><Select value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value})} required><option value="">Select department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</Select></div><div><Label>Duration</Label><Input value={form.duration} onChange={e=>setForm({...form,duration:e.target.value})} placeholder="e.g. 4 Years"/></div></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></div>
          <div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>Inactive</option></Select></div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Add Program'}</Button></div>
        </form></DialogContent></Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Program</DialogTitle><DialogDescription>Remove this program record.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{if(confirmId){remove('programs',confirmId);toast.success('Program deleted.');setConfirmId(null)}}}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
