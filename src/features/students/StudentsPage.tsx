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
import { downloadCSV, uid, formatDate } from '@/lib/utils'
import type { Student } from '@/types'

const empty = {
  firstName:'', middleName:'', lastName:'', gender:'Male', dateOfBirth:'', nationality:'Ethiopian', email:'', phone:'', address:'',
  departmentId:'', programId:'', academicYear:'2026/2027', semester:'Semester I', enrollmentDate: new Date().toISOString().slice(0,10), status:'Active',
  emergencyName:'', emergencyRelation:'', emergencyPhone:''
}

export function StudentsPage() {
  const { students, departments, programs, add, update, remove } = useAppStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Student | null>(null)
  const [form, setForm] = useState<any>(empty)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [deptFilter, setDeptFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [genderFilter, setGenderFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')

  const filtered = useMemo(() => students.filter(s =>
    (!deptFilter || s.departmentId === deptFilter) && (!statusFilter || s.status === statusFilter) && (!genderFilter || s.gender === genderFilter) && (!yearFilter || s.academicYear === yearFilter)
  ), [students, deptFilter, statusFilter, genderFilter, yearFilter])

  const getDept = (id: string) => departments.find(d=>d.id===id)?.name || '—'
  const getProg = (id: string) => programs.find(p=>p.id===id)?.name || '—'

  const openAdd = () => { setEditing(null); setForm({ ...empty, departmentId: departments[0]?.id || '', programId: programs[0]?.id || '' }); setOpen(true) }
  const openEdit = (s: Student) => { setEditing(s); setForm({ ...s }); setOpen(true) }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.firstName || !form.lastName || !form.email || !form.departmentId || !form.programId) { toast.error('Please fill all required fields.'); return }
    if (editing) {
      update('students', editing.id, form)
      toast.success('Student updated successfully.')
    } else {
      const seq = String(1001 + students.length + Math.floor(Math.random()*50))
      const student: Student = { ...form, id: uid('stu'), studentId: `ZTC-2026-${seq}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      add('students', student)
      toast.success('Student registered successfully.')
    }
    setOpen(false)
  }

  const onDelete = () => {
    if (!confirmId) return
    remove('students', confirmId)
    toast.success('Student deleted.')
    setConfirmId(null)
  }

  const exportData = () => {
    downloadCSV('zion-students.csv', filtered.map(s => ({
      Student_ID: s.studentId, First_Name: s.firstName, Middle_Name: s.middleName, Last_Name: s.lastName, Gender: s.gender, Department: getDept(s.departmentId), Program: getProg(s.programId), Academic_Year: s.academicYear, Semester: s.semester, Phone: s.phone, Email: s.email, Enrollment_Date: s.enrollmentDate, Status: s.status
    })))
    toast.success('Student CSV exported.')
  }

  const columns = [
    { key: 'name', header: 'Student', sortable: false, render: (s: Student) => (
      <div className="flex items-center gap-3">
        <Avatar name={`${s.firstName} ${s.lastName}`} />
        <div><p className="font-medium text-foreground">{s.firstName} {s.lastName}</p><p className="text-xs text-muted-foreground">{s.studentId}</p></div>
      </div>
    )},
    { key: 'gender', header: 'Gender', sortable: true },
    { key: 'department', header: 'Department', render: (s: Student) => getDept(s.departmentId) },
    { key: 'program', header: 'Program', render: (s: Student) => <span className="block max-w-[200px] truncate">{getProg(s.programId)}</span> },
    { key: 'academicYear', header: 'Year', sortable: true },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: (s: Student) => <Badge variant={statusVariant(s.status)}>{s.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (s: Student) => (
      <div className="flex items-center gap-1">
        <button onClick={() => navigate(`/students/${s.id}`)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="View"><Eye size={16} /></button>
        <button onClick={() => openEdit(s)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Edit"><Pencil size={16} /></button>
        <button onClick={() => setConfirmId(s.id)} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
      </div>
    )},
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Student Management" description="Register, manage, and track all Zion Technology College students." breadcrumbs={[{label:'Home'},{label:'Students'}]}
        action={<><Button variant="outline" onClick={exportData}><Download size={16} /> Export CSV</Button><Button onClick={openAdd}><Plus size={16} /> Add Student</Button></>} />

      <DataTable data={filtered} columns={columns} searchPlaceholder="Search by name, ID, email..." searchKeys={['firstName','lastName','studentId','email','phone']}
        filters={[
          { key:'dept', label:'All Departments', value:deptFilter, onChange:setDeptFilter, options: departments.map(d=>({label:d.name,value:d.id})) },
          { key:'year', label:'All Years', value:yearFilter, onChange:setYearFilter, options: ['2026/2027','2025/2026'].map(y=>({label:y,value:y})) },
          { key:'gender', label:'All Genders', value:genderFilter, onChange:setGenderFilter, options: [{label:'Male',value:'Male'},{label:'Female',value:'Female'}] },
          { key:'status', label:'All Statuses', value:statusFilter, onChange:setStatusFilter, options: ['Active','Pending','Completed','Withdrawn'].map(s=>({label:s,value:s})) },
        ]}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <div><DialogTitle>{editing ? 'Edit Student' : 'Register New Student'}</DialogTitle><DialogDescription>{editing ? 'Update student information.' : 'Enter student details. Student ID will be generated automatically.'}</DialogDescription></div>
            <DialogClose onClose={() => setOpen(false)} />
          </DialogHeader>
          <form onSubmit={submit} className="space-y-5">
            <div>
              <h4 className="mb-3 text-sm font-semibold text-foreground">Personal Information</h4>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div><Label>First Name *</Label><Input value={form.firstName} onChange={e=>setForm({...form, firstName:e.target.value})} required /></div>
                <div><Label>Middle Name</Label><Input value={form.middleName} onChange={e=>setForm({...form, middleName:e.target.value})} /></div>
                <div><Label>Last Name *</Label><Input value={form.lastName} onChange={e=>setForm({...form, lastName:e.target.value})} required /></div>
                <div><Label>Gender *</Label><Select value={form.gender} onChange={e=>setForm({...form, gender:e.target.value})}><option>Male</option><option>Female</option></Select></div>
                <div><Label>Date of Birth</Label><Input type="date" value={form.dateOfBirth} onChange={e=>setForm({...form, dateOfBirth:e.target.value})} /></div>
                <div><Label>Nationality</Label><Input value={form.nationality} onChange={e=>setForm({...form, nationality:e.target.value})} /></div>
                <div><Label>Email *</Label><Input type="email" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} required /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})} placeholder="+251 9XX XXX XXXX" /></div>
                <div className="sm:col-span-2 lg:col-span-1"><Label>Address</Label><Input value={form.address} onChange={e=>setForm({...form, address:e.target.value})} /></div>
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <h4 className="mb-3 text-sm font-semibold text-foreground">Academic Information</h4>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div><Label>Department *</Label><Select value={form.departmentId} onChange={e=>setForm({...form, departmentId:e.target.value, programId:''})} required><option value="">Select department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
                <div><Label>Program *</Label><Select value={form.programId} onChange={e=>setForm({...form, programId:e.target.value})} required><option value="">Select program</option>{programs.filter(p=>!form.departmentId || p.departmentId===form.departmentId).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
                <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e=>setForm({...form, academicYear:e.target.value})}><option>2026/2027</option><option>2025/2026</option></Select></div>
                <div><Label>Semester</Label><Select value={form.semester} onChange={e=>setForm({...form, semester:e.target.value})}><option>Semester I</option><option>Semester II</option></Select></div>
                <div><Label>Enrollment Date</Label><Input type="date" value={form.enrollmentDate} onChange={e=>setForm({...form, enrollmentDate:e.target.value})} /></div>
                <div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form, status:e.target.value})}><option>Active</option><option>Pending</option><option>Completed</option><option>Withdrawn</option></Select></div>
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <h4 className="mb-3 text-sm font-semibold text-foreground">Emergency Contact</h4>
              <div className="grid gap-4 sm:grid-cols-3">
                <div><Label>Contact Person</Label><Input value={form.emergencyName} onChange={e=>setForm({...form, emergencyName:e.target.value})} /></div>
                <div><Label>Relationship</Label><Input value={form.emergencyRelation} onChange={e=>setForm({...form, emergencyRelation:e.target.value})} /></div>
                <div><Label>Phone</Label><Input value={form.emergencyPhone} onChange={e=>setForm({...form, emergencyPhone:e.target.value})} /></div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save Changes' : 'Register Student'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={(v)=>!v && setConfirmId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Delete Student</DialogTitle><DialogDescription>This action cannot be undone. The student record will be removed from local storage.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)} /></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={onDelete}>Delete</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
