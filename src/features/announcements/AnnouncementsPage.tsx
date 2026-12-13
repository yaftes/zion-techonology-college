import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { uid, formatDate } from '@/lib/utils'
import type { Announcement } from '@/types'

const empty = { title:'', description:'', category:'General', publishDate: new Date().toISOString().slice(0,10), audience:'Everyone', departmentId:'', author:'Administration Office' }

export function AnnouncementsPage() {
  const { announcements, departments, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isReadOnly = session?.role === 'Student' || session?.role === 'Teacher' || session?.role === 'Parent'
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState<Announcement|null>(null); const [form, setForm] = useState<any>(empty); const [confirmId, setConfirmId] = useState<string|null>(null)
  const [categoryFilter, setCategoryFilter] = useState('')
  const filtered = useMemo(()=>announcements.filter(a=>!categoryFilter||a.category===categoryFilter).sort((a,b)=>b.publishDate.localeCompare(a.publishDate)),[announcements,categoryFilter])
  const openAdd=()=>{setEditing(null);setForm(empty);setOpen(true)}
  const openEdit=(a:Announcement)=>{setEditing(a);setForm({...a, departmentId:a.departmentId||''});setOpen(true)}
  const submit=(e:React.FormEvent)=>{e.preventDefault(); if(!form.title||!form.description){toast.error('Title and description are required.');return;} const payload={...form, departmentId: form.audience==='Specific Department' ? form.departmentId : undefined}; if(editing){update('announcements',editing.id,payload); toast.success('Announcement updated.')} else {add('announcements',{...payload,id:uid('ann'),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}); toast.success('Announcement published.')} setOpen(false)}

  return (
    <div className="space-y-6">
      <PageHeader title="Announcements" description="Publish and manage college communications." breadcrumbs={[{label:'Home'},{label:'Announcements'}]} action={!isReadOnly ? <Button onClick={openAdd}><Plus size={16}/>New Announcement</Button> : undefined} />
      <div className="flex gap-3 items-center">
        <div className="w-56"><Select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="">All Categories</option>{['General','Academic','Examination','Financial','Events'].map(c=><option key={c} value={c}>{c}</option>)}</Select></div>
      </div>
      <div className="grid gap-4">
        {filtered.map(a => (
          <Card key={a.id}>
            <CardContent className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="info">{a.category}</Badge>
                    <Badge variant="muted">{a.audience}</Badge>
                    <span className="text-xs text-muted-foreground">{formatDate(a.publishDate)}</span>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{a.title}</h3>
                  <p className="text-sm text-muted-foreground max-w-3xl">{a.description}</p>
                  <p className="text-xs text-muted-foreground">By {a.author}{a.departmentId ? ` · ${departments.find(d=>d.id===a.departmentId)?.name || ''}` : ''}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  {!isReadOnly && <>
                    <button onClick={()=>openEdit(a)} className="p-2 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button>
                    <button onClick={()=>setConfirmId(a.id)} className="p-2 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button>
                  </>}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length===0 && <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">No announcements found.</CardContent></Card>}
      </div>

      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-2xl"><DialogHeader><div><DialogTitle>{editing?'Edit Announcement':'New Announcement'}</DialogTitle><DialogDescription>Create a communication for the college community.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Title *</Label><Input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} required/></div>
          <div><Label>Description *</Label><Textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} className="min-h-[120px]" required/></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Category</Label><Select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>General</option><option>Academic</option><option>Examination</option><option>Financial</option><option>Events</option></Select></div>
            <div><Label>Publish Date</Label><Input type="date" value={form.publishDate} onChange={e=>setForm({...form,publishDate:e.target.value})}/></div>
            <div><Label>Target Audience</Label><Select value={form.audience} onChange={e=>setForm({...form,audience:e.target.value})}><option>Everyone</option><option>Students</option><option>Teachers</option><option>Administrators</option><option>Specific Department</option></Select></div>
            <div><Label>Author</Label><Input value={form.author} onChange={e=>setForm({...form,author:e.target.value})}/></div>
            {form.audience==='Specific Department' && <div className="sm:col-span-2"><Label>Department</Label><Select value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value})}><option value="">Select department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>}
          </div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Publish'}</Button></div>
        </form></DialogContent></Dialog>
      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Announcement</DialogTitle><DialogDescription>Remove this announcement.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{if(confirmId){remove('announcements',confirmId);toast.success('Announcement deleted.');setConfirmId(null)}}}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
