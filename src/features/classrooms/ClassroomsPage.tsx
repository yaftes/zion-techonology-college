import { useState } from 'react'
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
import { uid } from '@/lib/utils'
import type { Classroom } from '@/types'

const empty = { name:'', building:'Block A', floor:'Ground', capacity:30, type:'Lecture Hall', status:'Available' }

export function ClassroomsPage() {
  const { classrooms, timetables, courses, teachers, add, update, remove } = useAppStore()
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState<Classroom|null>(null); const [form, setForm] = useState<any>(empty); const [confirmId, setConfirmId] = useState<string|null>(null); const [view, setView] = useState<Classroom|null>(null)
  const openAdd=()=>{setEditing(null);setForm(empty);setOpen(true)}
  const openEdit=(c:Classroom)=>{setEditing(c);setForm({...c});setOpen(true)}
  const submit=(e:React.FormEvent)=>{e.preventDefault(); if(!form.name||!form.building){toast.error('Name and building are required.');return;} const payload={...form, capacity:Number(form.capacity)}; if(editing){update('classrooms',editing.id,payload);toast.success('Classroom updated.')} else {add('classrooms',{...payload,id:uid('room'),roomId:`ZTC-R-${200+classrooms.length+1}`,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});toast.success('Classroom added.')} setOpen(false)}
  const columns=[
    {key:'name',header:'Room',render:(c:Classroom)=><div><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.roomId}</p></div>},
    {key:'building',header:'Building'},
    {key:'floor',header:'Floor'},
    {key:'capacity',header:'Capacity'},
    {key:'type',header:'Type'},
    {key:'status',header:'Status',render:(c:Classroom)=><Badge variant={statusVariant(c.status)}>{c.status}</Badge>},
    {key:'actions',header:'Actions',render:(c:Classroom)=><div className="flex gap-1"><button onClick={()=>setView(c)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Eye size={16}/></button><button onClick={()=>openEdit(c)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(c.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></div>},
  ]
  return (
    <div className="space-y-6">
      <PageHeader title="Classrooms" description="Manage rooms, capacities, and assigned schedules." breadcrumbs={[{label:'Home'},{label:'Classrooms'}]} action={<Button onClick={openAdd}><Plus size={16}/>Add Classroom</Button>} />
      <DataTable data={classrooms} columns={columns} searchPlaceholder="Search classrooms..." searchKeys={['name','roomId','building','type','status']} />
      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-lg"><DialogHeader><div><DialogTitle>{editing?'Edit Classroom':'Add Classroom'}</DialogTitle><DialogDescription>Room details and availability.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Room Name *</Label><Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Building</Label><Input value={form.building} onChange={e=>setForm({...form,building:e.target.value})}/></div><div><Label>Floor</Label><Input value={form.floor} onChange={e=>setForm({...form,floor:e.target.value})}/></div></div>
          <div className="grid gap-4 sm:grid-cols-2"><div><Label>Capacity</Label><Input type="number" min={1} value={form.capacity} onChange={e=>setForm({...form,capacity:e.target.value})}/></div><div><Label>Type</Label><Select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Lecture Hall</option><option>Computer Lab</option><option>Lab</option><option>Hall</option></Select></div></div>
          <div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Available</option><option>Occupied</option><option>Maintenance</option></Select></div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Add Classroom'}</Button></div>
        </form></DialogContent></Dialog>
      <Dialog open={!!view} onOpenChange={(v)=>!v&&setView(null)}><DialogContent className="max-w-2xl"><DialogHeader><div><DialogTitle>{view?.name}</DialogTitle><DialogDescription>{view?.roomId} · {view?.building}, {view?.floor} floor</DialogDescription></div><DialogClose onClose={()=>setView(null)}/></DialogHeader>
        {view && <div className="space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Capacity</p><p className="font-semibold">{view.capacity}</p></div><div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Type</p><p className="font-semibold">{view.type}</p></div><div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Status</p><Badge variant={statusVariant(view.status)}>{view.status}</Badge></div></div>
          <div><p className="font-semibold mb-2">Assigned Schedules</p><div className="space-y-2">{timetables.filter(t=>t.classroomId===view.id).map(t=>{const c=courses.find(x=>x.id===t.courseId); const te=teachers.find(x=>x.id===t.teacherId); return <div key={t.id} className="flex justify-between border-b border-border/60 pb-2"><span>{t.day} {t.startTime}-{t.endTime} · {c?.code}</span><span className="text-muted-foreground">{te?`${te.firstName} ${te.lastName}`:''}</span></div>})}{timetables.filter(t=>t.classroomId===view.id).length===0&&<p className="text-muted-foreground">No schedules assigned.</p>}</div></div>
        </div>}
      </DialogContent></Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Classroom</DialogTitle><DialogDescription>Remove this classroom record.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{if(confirmId){remove('classrooms',confirmId);toast.success('Classroom deleted.');setConfirmId(null)}}}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
