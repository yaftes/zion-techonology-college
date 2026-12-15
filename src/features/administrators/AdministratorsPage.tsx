import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2, Eye, Printer, UserCheck } from 'lucide-react'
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
import { uid, formatDate, generateTempPassword } from '@/lib/utils'
import type { Administrator } from '@/types'

const empty = { fullName:'', email:'', phone:'', position:'', role:'Registrar', departmentId:'', employmentDate: new Date().toISOString().slice(0,10), status:'Active' }

type CredentialsInfo = { type: string; id: string; name: string; email: string; password: string }

export function AdministratorsPage() {
  const { admins, departments, add, update, remove } = useAppStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Administrator | null>(null)
  const [form, setForm] = useState<any>(empty)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [view, setView] = useState<Administrator | null>(null)
  const [roleFilter, setRoleFilter] = useState('')
  const [credentialsInfo, setCredentialsInfo] = useState<CredentialsInfo | null>(null)
  const filtered = useMemo(() => admins.filter(a => !roleFilter || a.role === roleFilter), [admins, roleFilter])
  const deptName = (id?: string) => departments.find(d=>d.id===id)?.name || '—'
  const openAdd = () => { setEditing(null); setForm(empty); setOpen(true) }
  const openEdit = (a: Administrator) => { setEditing(a); setForm({ ...a, departmentId: a.departmentId || '' }); setOpen(true) }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.fullName || !form.email || !form.role) { toast.error('Please fill required fields.'); return }
    const payload = { ...form, departmentId: form.departmentId || undefined }
    if (editing) {
      update('admins', editing.id, payload)
      setOpen(false)
      toast.success('Administrator updated.')
    } else {
      const tempPassword = generateTempPassword()
      const admin: Administrator = { ...payload, password: tempPassword, id: uid('adm'), adminId: `ZTC-A-${1100 + admins.length}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      add('admins', admin)
      const creds = { type: admin.role, id: admin.adminId, name: admin.fullName, email: admin.email, password: tempPassword }
      setOpen(false)
      toast.success(`${admin.role} ${admin.fullName} registered successfully.`)
      setTimeout(() => setCredentialsInfo(creds), 300)
    }
  }

  const columns = [
    { key:'name', header:'Administrator', render: (a: Administrator) => <div className="flex items-center gap-3"><Avatar name={a.fullName} /><div><p className="font-medium">{a.fullName}</p><p className="text-xs text-muted-foreground">{a.adminId}</p></div></div> },
    { key:'role', header:'Role', render: (a: Administrator) => <Badge variant="info">{a.role}</Badge> },
    { key:'position', header:'Position' },
    { key:'department', header:'Department', render: (a: Administrator) => deptName(a.departmentId) },
    { key:'email', header:'Email' },
    { key:'status', header:'Status', render: (a: Administrator) => <Badge variant={statusVariant(a.status)}>{a.status}</Badge> },
    { key:'actions', header:'Actions', render: (a: Administrator) => <div className="flex gap-1"><button onClick={()=>setView(a)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Eye size={16}/></button><button onClick={()=>openEdit(a)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(a.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></div> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Administrator Management" description="Manage college administrative staff and responsibilities." breadcrumbs={[{label:'Home'},{label:'Administrators'}]} action={<Button onClick={openAdd}><Plus size={16}/>Add Administrator</Button>} />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search administrators..." searchKeys={['fullName','adminId','email','role','position']}
        filters={[{ key:'role', label:'All Roles', value:roleFilter, onChange:setRoleFilter, options:['Super Administrator','Academic Administrator','Registrar','Finance Administrator','Department Head'].map(r=>({label:r,value:r})) }]} />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><div><DialogTitle>{editing?'Edit Administrator':'Add Administrator'}</DialogTitle><DialogDescription>Administrative staff record and role assignment.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)} /></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label>Full Name *</Label><Input value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} required/></div>
              <div><Label>Email *</Label><Input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required/></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></div>
              <div><Label>Position</Label><Input value={form.position} onChange={e=>setForm({...form,position:e.target.value})}/></div>
              <div><Label>Role *</Label><Select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option>Super Administrator</option><option>Academic Administrator</option><option>Registrar</option><option>Finance Administrator</option><option>Department Head</option></Select></div>
              <div><Label>Department</Label><Select value={form.departmentId} onChange={e=>setForm({...form,departmentId:e.target.value})}><option value="">None / College-wide</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
              <div><Label>Employment Date</Label><Input type="date" value={form.employmentDate} onChange={e=>setForm({...form,employmentDate:e.target.value})}/></div>
              <div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>On Leave</option><option>Inactive</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Add Administrator'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!view} onOpenChange={(v)=>!v&&setView(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><div><DialogTitle>Administrator Details</DialogTitle><DialogDescription>Staff profile and responsibility.</DialogDescription></div><DialogClose onClose={()=>setView(null)} /></DialogHeader>
          {view && <div className="space-y-3 text-sm">{[['Admin ID',view.adminId],['Name',view.fullName],['Role',view.role],['Position',view.position],['Department',deptName(view.departmentId)],['Email',view.email],['Phone',view.phone],['Employment Date',formatDate(view.employmentDate)],['Status',view.status]].map(([k,v])=>(<div key={k as string} className="flex justify-between border-b border-border/60 pb-2"><span className="text-muted-foreground">{k}</span><span className="font-medium text-right">{v as string}</span></div>))}</div>}
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Administrator</DialogTitle><DialogDescription>This will remove the administrator record.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{ if(confirmId){ remove('admins',confirmId); toast.success('Administrator deleted.'); setConfirmId(null)} }}>Delete</Button></div></DialogContent></Dialog>

      <Dialog open={!!credentialsInfo} onOpenChange={v => !v && setCredentialsInfo(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Administrator Account Created</DialogTitle><DialogDescription>Give this slip to the new administrator. They can change their password in Settings after first login.</DialogDescription></div><DialogClose onClose={() => setCredentialsInfo(null)} /></DialogHeader>
          {credentialsInfo && (
            <div className="space-y-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 mb-3 font-medium text-emerald-700 dark:text-emerald-300"><UserCheck size={18} />Account created successfully</div>
                <div className="grid grid-cols-[110px_1fr] gap-y-2">
                  <span className="text-muted-foreground">Role</span><span className="font-medium">{credentialsInfo.type}</span>
                  <span className="text-muted-foreground">Admin ID</span><span className="font-medium">{credentialsInfo.id}</span>
                  <span className="text-muted-foreground">Full Name</span><span className="font-medium">{credentialsInfo.name}</span>
                  <span className="text-muted-foreground">Login Email</span><span className="font-mono font-medium">{credentialsInfo.email}</span>
                  <span className="text-muted-foreground">Temp Password</span>
                  <span className="font-mono font-bold text-xl tracking-widest text-primary">{credentialsInfo.password}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">The administrator should change this password immediately after first login via Settings → Change Password.</p>
              <div className="flex justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => {
                  const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;')
                  const win = window.open('', '_blank')
                  if (!win) return
                  win.document.write(`<!doctype html><html><head><title>Administrator Login Credentials</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#111}h2{font-size:18px;margin:0 0 4px}p.sub{color:#555;font-size:13px;margin:0 0 20px}table{border-collapse:collapse;font-size:14px}td{padding:6px 16px 6px 0;vertical-align:top}td:first-child{color:#666;white-space:nowrap}.pw{font-size:24px;font-weight:700;letter-spacing:4px;color:#1d4ed8}</style></head><body><h2>Zion Technology College — Administrator Portal</h2><p class="sub">Login credentials — please keep this slip safe and change your password after first login.</p><table><tr><td>Role</td><td>${esc(credentialsInfo.type)}</td></tr><tr><td>Admin ID</td><td>${esc(credentialsInfo.id)}</td></tr><tr><td>Name</td><td>${esc(credentialsInfo.name)}</td></tr><tr><td>Login Email</td><td>${esc(credentialsInfo.email)}</td></tr><tr><td>Temporary Password</td><td class="pw">${esc(credentialsInfo.password)}</td></tr></table></body></html>`)
                  win.document.close(); win.focus(); win.print()
                }}><Printer size={15} />Print Slip</Button>
                <Button onClick={() => setCredentialsInfo(null)}>Done</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
