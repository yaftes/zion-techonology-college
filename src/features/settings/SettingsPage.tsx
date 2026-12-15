import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { downloadJSON } from '@/lib/utils'
import { useNavigate } from 'react-router-dom'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { KeyRound } from 'lucide-react'

export function SettingsPage() {
  const navigate = useNavigate()
  const { settings, updateSettings, resetDemo, clearAll, importData, students, teachers, admins, parents } = useAppStore()
  const [form, setForm] = useState(settings)
  const [confirm, setConfirm] = useState<'reset'|'clear'|null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })

  const session = settings.currentSession
  const role = session?.role || ''

  const resolveUser = () => {
    if (!session) return null
    if (role === 'Student') return students.find(s => s.id === session.userId) ?? null
    if (role === 'Teacher') return teachers.find(t => t.id === session.userId) ?? null
    if (role === 'Parent') return parents.find(p => p.id === session.userId) ?? null
    return admins.find(a => a.id === session.userId) ?? null
  }

  const changePassword = () => {
    if (!session) return
    const user = resolveUser()
    if (!user) { toast.error('Could not find your account.'); return }
    if (pwForm.current !== user.password) { toast.error('Current password is incorrect.'); return }
    if (pwForm.next.length < 6) { toast.error('New password must be at least 6 characters.'); return }
    if (pwForm.next !== pwForm.confirm) { toast.error('New passwords do not match.'); return }

    if (role === 'Student') {
      const store = useAppStore.getState()
      store.update('students', session.userId, { password: pwForm.next })
    } else if (role === 'Teacher') {
      const store = useAppStore.getState()
      store.update('teachers', session.userId, { password: pwForm.next })
    } else if (role === 'Parent') {
      const store = useAppStore.getState()
      store.update('parents', session.userId, { password: pwForm.next })
    } else {
      const store = useAppStore.getState()
      store.update('admins', session.userId, { password: pwForm.next })
    }

    setPwForm({ current: '', next: '', confirm: '' })
    toast.success('Password changed successfully. Use your new password next time you log in.')
  }

  const save = () => { updateSettings(form); toast.success('Settings saved.') }

  const onImport = async (file?: File) => {
    if (!file) return
    try {
      const text = await file.text()
      importData(text)
      toast.success('Data imported successfully.')
    } catch (e: any) {
      toast.error(e?.message || 'Failed to import data.')
    }
  }

  const exportAll = () => {
    const data = localStorage.getItem('zion_cms_data_v1')
    downloadJSON('zion-college-backup.json', data ? JSON.parse(data) : {})
    toast.success('Backup exported.')
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Configure college profile, academic settings, appearance, and data management." breadcrumbs={[{label:'Home'},{label:'Settings'}]} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>College Profile</CardTitle><CardDescription>Institution identity and contact details.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div><Label>College Name</Label><Input value={form.collegeName} onChange={e=>setForm({...form, collegeName:e.target.value})} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><Label>Logo Text</Label><Input value={form.logoText} onChange={e=>setForm({...form, logoText:e.target.value})} /></div><div><Label>Phone</Label><Input value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})} /></div></div>
            <div><Label>Address</Label><Input value={form.address} onChange={e=>setForm({...form, address:e.target.value})} /></div>
            <div className="grid gap-4 sm:grid-cols-2"><div><Label>Email</Label><Input value={form.email} onChange={e=>setForm({...form, email:e.target.value})} /></div><div><Label>Website</Label><Input value={form.website} onChange={e=>setForm({...form, website:e.target.value})} /></div></div>
            <Button onClick={save}>Save Profile</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Academic Settings</CardTitle><CardDescription>Academic year, semester, and attendance rules.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e=>setForm({...form, academicYear:e.target.value})}><option>2026/2027</option><option>2025/2026</option><option>2027/2028</option></Select></div>
              <div><Label>Current Semester</Label><Select value={form.semester} onChange={e=>setForm({...form, semester:e.target.value})}><option>Semester I</option><option>Semester II</option><option>Summer</option></Select></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Late Threshold (minutes)</Label><Input type="number" value={form.attendanceRules.lateThresholdMinutes} onChange={e=>setForm({...form, attendanceRules:{...form.attendanceRules, lateThresholdMinutes:Number(e.target.value)}})} /></div>
              <div><Label>Minimum Attendance (%)</Label><Input type="number" value={form.attendanceRules.minimumAttendancePercent} onChange={e=>setForm({...form, attendanceRules:{...form.attendanceRules, minimumAttendancePercent:Number(e.target.value)}})} /></div>
            </div>
            <div>
              <Label>Grading Scale</Label>
              <div className="mt-2 rounded-lg border border-border overflow-hidden">
                <table className="w-full text-sm"><thead><tr className="bg-muted/40 border-b border-border text-left text-muted-foreground"><th className="px-2 py-2">Grade</th><th className="px-2 py-2">Min %</th><th className="px-2 py-2">Max %</th><th className="px-2 py-2">Points</th><th className="px-2 py-2"></th></tr></thead>
                  <tbody>{form.gradingScale.map((g, gi)=><tr key={gi} className="border-b border-border/60 last:border-0">
                    <td className="px-2 py-1.5"><Input value={g.grade} onChange={e=>setForm({...form, gradingScale: form.gradingScale.map((x,xi)=>xi===gi?{...x,grade:e.target.value}:x)})} className="h-8 w-16" /></td>
                    <td className="px-2 py-1.5"><Input type="number" value={g.min} onChange={e=>setForm({...form, gradingScale: form.gradingScale.map((x,xi)=>xi===gi?{...x,min:Number(e.target.value)}:x)})} className="h-8 w-16" /></td>
                    <td className="px-2 py-1.5"><Input type="number" value={g.max} onChange={e=>setForm({...form, gradingScale: form.gradingScale.map((x,xi)=>xi===gi?{...x,max:Number(e.target.value)}:x)})} className="h-8 w-16" /></td>
                    <td className="px-2 py-1.5"><Input type="number" step="0.25" value={g.points} onChange={e=>setForm({...form, gradingScale: form.gradingScale.map((x,xi)=>xi===gi?{...x,points:Number(e.target.value)}:x)})} className="h-8 w-20" /></td>
                    <td className="px-2 py-1.5"><Button type="button" size="sm" variant="outline" onClick={()=>setForm({...form, gradingScale: form.gradingScale.filter((_,xi)=>xi!==gi)})}>Remove</Button></td>
                  </tr>)}</tbody>
                </table>
              </div>
              <Button type="button" size="sm" variant="outline" className="mt-2" onClick={()=>setForm({...form, gradingScale: [...form.gradingScale, { grade:'', min:0, max:0, points:0 }]})}>Add Grade Row</Button>
            </div>
            <Button onClick={save}>Save Academic Settings</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Financial Settings</CardTitle><CardDescription>Institution-wide finance configuration used by the finance module.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Currency Code</Label><Input value={form.finance?.currency ?? 'ETB'} onChange={e=>setForm({...form, finance: { penaltyPerDay: form.finance?.penaltyPerDay ?? 10, currency: e.target.value }})} /></div>
              <div><Label>Overdue Penalty per Day</Label><Input type="number" min={0} value={form.finance?.penaltyPerDay ?? 10} onChange={e=>setForm({...form, finance: { currency: form.finance?.currency ?? 'ETB', penaltyPerDay: Number(e.target.value) }})} /></div>
            </div>
            <p className="text-sm text-muted-foreground">The daily penalty applies when invoices pass their due date and is used by penalty calculation and invoice generation.</p>
            <Button onClick={save}>Save Financial Settings</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Staff Permissions</CardTitle><CardDescription>Role-based module access for staff accounts.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Module permissions per staff role are configured in the HR &amp; Staff office, including role access overrides and the permission matrix.</p>
            <Button variant="outline" onClick={()=>navigate('/hr')}>Open HR &amp; Staff Permissions</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Appearance</CardTitle><CardDescription>Customize the interface preferences.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Theme</Label><Select value={form.appearance.theme} onChange={e=>{const next={...form, appearance:{...form.appearance, theme: e.target.value as 'light'|'dark'}}; setForm(next); updateSettings({appearance: next.appearance});}}><option value="light">Light</option><option value="dark">Dark</option></Select></div>
              <div><Label>Sidebar</Label><Select value={form.appearance.sidebarCollapsed ? 'collapsed':'expanded'} onChange={e=>{const next={...form, appearance:{...form.appearance, sidebarCollapsed: e.target.value==='collapsed'}}; setForm(next); updateSettings({appearance: next.appearance});}}><option value="expanded">Expanded</option><option value="collapsed">Collapsed</option></Select></div>
            </div>
            <p className="text-sm text-muted-foreground">Theme and sidebar preferences are saved locally and persist after refresh.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><KeyRound size={18} />Change Password</CardTitle>
            <CardDescription>Update your login password. Enter your current (temporary) password first to confirm your identity.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 max-w-sm">
            {session ? (
              <>
                <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground space-y-0.5">
                  <p><span className="font-medium text-foreground">Logged in as:</span> {session.name}</p>
                  <p><span className="font-medium text-foreground">Role:</span> {session.role}</p>
                  <p><span className="font-medium text-foreground">Email:</span> {session.email}</p>
                </div>
                <div><Label>Current Password</Label><Input type="password" value={pwForm.current} onChange={e => setPwForm({ ...pwForm, current: e.target.value })} placeholder="Enter your current password" /></div>
                <div><Label>New Password</Label><Input type="password" value={pwForm.next} onChange={e => setPwForm({ ...pwForm, next: e.target.value })} placeholder="At least 6 characters" /></div>
                <div><Label>Confirm New Password</Label><Input type="password" value={pwForm.confirm} onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })} placeholder="Repeat new password" /></div>
                <Button onClick={changePassword}>Update Password</Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">You are not currently logged in.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Data Management</CardTitle><CardDescription>Backup, restore, reset, or clear local application data.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-border p-4">
              <p className="font-medium text-sm">Export data backup</p>
              <p className="text-sm text-muted-foreground mt-1 mb-3">Download all LocalStorage data as a JSON file.</p>
              <Button variant="outline" onClick={exportAll}>Export JSON Backup</Button>
            </div>
            <div className="rounded-lg border border-border p-4">
              <p className="font-medium text-sm">Import data backup</p>
              <p className="text-sm text-muted-foreground mt-1 mb-3">Restore data from a previously exported JSON file.</p>
              <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={e=>onImport(e.target.files?.[0])} />
              <Button variant="outline" onClick={()=>fileRef.current?.click()}>Import JSON</Button>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-950/10 p-4">
              <p className="font-medium text-sm">Reset demo data</p>
              <p className="text-sm text-muted-foreground mt-1 mb-3">Restore the original Zion Technology College demo dataset.</p>
              <Button variant="outline" onClick={()=>setConfirm('reset')}>Reset Demo Data</Button>
            </div>
            <div className="rounded-lg border border-red-200 bg-red-50/50 dark:bg-red-950/10 p-4">
              <p className="font-medium text-sm text-red-700 dark:text-red-300">Clear all data</p>
              <p className="text-sm text-muted-foreground mt-1 mb-3">Remove all records from local storage. This cannot be undone.</p>
              <Button variant="destructive" onClick={()=>setConfirm('clear')}>Clear All Data</Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!confirm} onOpenChange={(v)=>!v&&setConfirm(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>{confirm==='reset'?'Reset Demo Data':'Clear All Data'}</DialogTitle><DialogDescription>{confirm==='reset'?'This will replace current local data with the original demo dataset.':'This will remove all records. You can re-import a backup later.'}</DialogDescription></div><DialogClose onClose={()=>setConfirm(null)} /></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirm(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{ if(confirm==='reset'){resetDemo(); toast.success('Demo data restored.')} else {clearAll(); toast.success('All data cleared.')} setConfirm(null)}}>{confirm==='reset'?'Reset Data':'Clear Data'}</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
