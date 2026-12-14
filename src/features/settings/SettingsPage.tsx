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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'

export function SettingsPage() {
  const { settings, updateSettings, resetDemo, clearAll, importData } = useAppStore()
  const [form, setForm] = useState(settings)
  const [confirm, setConfirm] = useState<'reset'|'clear'|null>(null)
  const fileRef = useRef<HTMLInputElement>(null)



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
                <table className="w-full text-sm"><thead><tr className="bg-muted/40 border-b border-border text-left text-muted-foreground"><th className="px-3 py-2">Grade</th><th className="px-3 py-2">Min %</th><th className="px-3 py-2">Max %</th><th className="px-3 py-2">Points</th></tr></thead>
                  <tbody>{form.gradingScale.map(g=><tr key={g.grade} className="border-b border-border/60 last:border-0"><td className="px-3 py-2 font-medium">{g.grade}</td><td className="px-3 py-2">{g.min}</td><td className="px-3 py-2">{g.max}</td><td className="px-3 py-2">{g.points.toFixed(2)}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
            <Button onClick={save}>Save Academic Settings</Button>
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
