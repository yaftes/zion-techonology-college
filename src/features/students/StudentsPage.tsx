import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, Eye, Download, Upload, FileSpreadsheet, Printer, IdCard, UserCheck } from 'lucide-react'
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
import { Card, CardContent } from '@/components/ui/card'
import { downloadCSV, downloadExcel, printReportPDF, printDocument, parseSpreadsheetFile, readImageFile, uid, formatDate, generateTempPassword } from '@/lib/utils'
import type { Student, Parent } from '@/types'

const STUDENT_STATUSES = ['Active', 'Pending', 'Suspended', 'Withdrawn', 'Completed', 'Graduated']

const empty = {
  firstName: '', middleName: '', lastName: '', gender: 'Male', dateOfBirth: '', nationality: 'Ethiopian', email: '', phone: '', address: '',
  departmentId: '', programId: '', academicYear: '2026/2027', semester: 'Semester I', enrollmentDate: new Date().toISOString().slice(0, 10),
  status: 'Active', photo: '',
  emergencyName: '', emergencyRelation: '', emergencyPhone: '',
  guardianName: '', guardianRelation: '', guardianPhone: '', guardianEmail: '',
  previousSchool: '', previousQualification: '', previousCompletionYear: '',
}

const importHeaders = [
  'First_Name', 'Middle_Name', 'Last_Name', 'Gender', 'Date_of_Birth', 'Nationality', 'Email', 'Phone', 'Address',
  'Department', 'Program', 'Academic_Year', 'Semester', 'Enrollment_Date', 'Status',
  'Emergency_Name', 'Emergency_Relation', 'Emergency_Phone', 'Guardian_Name', 'Guardian_Relation', 'Guardian_Phone',
  'Previous_School', 'Previous_Qualification', 'Previous_Completion_Year',
]

const normalizeKey = (k: string) => String(k).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

export function StudentsPage() {
  const { students, departments, programs, parents, settings, add, update, remove } = useAppStore()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Student | null>(null)
  const [form, setForm] = useState<any>(empty)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [importRows, setImportRows] = useState<Record<string, unknown>[]>([])
  const [deptFilter, setDeptFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [genderFilter, setGenderFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [credentialsDialog, setCredentialsDialog] = useState<{ studentName: string; studentId: string; parentName: string; email: string; password: string; isNew: boolean } | null>(null)
  const [studentCredentials, setStudentCredentials] = useState<{ studentName: string; studentId: string; email: string; password: string } | null>(null)

  const filtered = useMemo(() => students.filter(s =>
    (!deptFilter || s.departmentId === deptFilter) && (!statusFilter || s.status === statusFilter) && (!genderFilter || s.gender === genderFilter) && (!yearFilter || s.academicYear === yearFilter)
  ), [students, deptFilter, statusFilter, genderFilter, yearFilter])

  const getDept = (id: string) => departments.find(d => d.id === id)?.name || '—'
  const getProg = (id: string) => programs.find(p => p.id === id)?.name || '—'

  const nextStudentId = (existing: Student[]) => {
    const maxSeq = existing.reduce((m, s) => Math.max(m, Number(s.studentId.split('-').pop()) || 1000), 1000)
    return `ZTC-${settings.academicYear.slice(0, 4)}-${maxSeq + 1}`
  }

  const openAdd = () => { setEditing(null); setForm({ ...empty, departmentId: departments[0]?.id || '', programId: programs[0]?.id || '' }); setOpen(true) }
  const openEdit = (s: Student) => { setEditing(s); setForm({ ...empty, ...s }); setOpen(true) }

  const onPhotoSelected = async (file?: File | null) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file.'); return }
    if (file.size > 400 * 1024) { toast.error('Photo must be under 400 KB for local storage.'); return }
    try { const photo = await readImageFile(file); setForm((f: any) => ({ ...f, photo })) } catch { toast.error('Could not read the selected photo.') }
  }

  const createOrLinkParent = (student: Student) => {
    const guardianName = form.guardianName?.trim()
    const guardianEmail = form.guardianEmail?.trim()
    const guardianRelation = form.guardianRelation?.trim() || 'Guardian'
    const guardianPhone = form.guardianPhone?.trim()
    if (!guardianName || !guardianEmail) return

const existing = parents.find(p => p.email.toLowerCase() === guardianEmail.toLowerCase())
    if (existing) {

      if (!existing.studentIds.includes(student.id)) {
        update('parents', existing.id, { studentIds: [...existing.studentIds, student.id] })
        toast.info(`${guardianName} already has a parent account — ${student.firstName} linked to it.`)
      }
    } else {

      const tempPassword = generateTempPassword()
      const nextParentNum = 1001 + parents.length
      const parent: Parent = {
        id: uid('par'), parentId: `ZTC-P-${nextParentNum}`,
        fullName: guardianName, email: guardianEmail,
        phone: guardianPhone || '', password: tempPassword,
        studentIds: [student.id], relationship: guardianRelation,
        address: form.address || '',
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      }
      add('parents', parent)
      setTimeout(() => setCredentialsDialog({
        studentName: `${student.firstName} ${student.lastName}`,
        studentId: student.studentId,
        parentName: guardianName,
        email: guardianEmail,
        password: tempPassword,
        isNew: true,
      }), 150)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.firstName || !form.lastName || !form.email || !form.departmentId || !form.programId) { toast.error('Please fill all required fields.'); return }
    if (editing) {
      update('students', editing.id, form)
      if (form.guardianEmail && form.guardianEmail !== editing.guardianEmail) {
        createOrLinkParent({ ...editing, ...form })
      }
      setOpen(false)
      toast.success('Student updated successfully.')
    } else {
      const tempPassword = generateTempPassword()
      const student: Student = { ...form, password: tempPassword, id: uid('stu'), studentId: nextStudentId(students), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      add('students', student)
      setOpen(false)
      
      const studentCreds = {
        studentName: `${student.firstName} ${student.lastName}`,
        studentId: student.studentId,
        email: student.email,
        password: tempPassword,
      }
      
      if (form.guardianEmail?.trim()) {
        setStudentCredentials(studentCreds)
        setTimeout(() => createOrLinkParent(student), 150)
      } else {
        setTimeout(() => setCredentialsDialog({
          ...studentCreds,
          parentName: '',
          isNew: false,
        }), 150)
      }
    }
  }

  const onDelete = () => {
    if (!confirmId) return
    remove('students', confirmId)
    toast.success('Student deleted.')
    setConfirmId(null)
  }

  const studentRows = (list: Student[]) => list.map(s => ({
    Student_ID: s.studentId, First_Name: s.firstName, Middle_Name: s.middleName, Last_Name: s.lastName, Gender: s.gender,
    Date_of_Birth: s.dateOfBirth, Nationality: s.nationality, Email: s.email, Phone: s.phone, Address: s.address,
    Department: getDept(s.departmentId), Program: getProg(s.programId), Academic_Year: s.academicYear, Semester: s.semester,
    Enrollment_Date: s.enrollmentDate, Status: s.status,
    Emergency_Name: s.emergencyName, Emergency_Relation: s.emergencyRelation, Emergency_Phone: s.emergencyPhone,
    Guardian_Name: s.guardianName || '', Guardian_Relation: s.guardianRelation || '', Guardian_Phone: s.guardianPhone || '',
    Previous_School: s.previousSchool || '', Previous_Qualification: s.previousQualification || '', Previous_Completion_Year: s.previousCompletionYear || '',
  }))

  const downloadTemplate = () => { downloadCSV('zion-student-import-template.csv', [Object.fromEntries(importHeaders.map(h => [h, '']))]); toast.success('Template downloaded.') }

  const onImportFile = async (file?: File | null) => {
    if (!file) return
    try {
      const rows = await parseSpreadsheetFile(file)
      if (!rows.length) { toast.error('No data rows found in the file.'); return }
      setImportRows(rows)
      toast.success(`${rows.length} row(s) parsed. Review and confirm the import.`)
    } catch { toast.error('Could not read the file. Use Excel (.xlsx/.xls) or CSV.') }
  }

  const confirmImport = () => {
    let added = 0
    let skipped = 0
    let pool = [...students]
    importRows.forEach(raw => {
      const get = (...keys: string[]) => {
        for (const key of keys) {
          const value = Object.entries(raw).find(([k]) => normalizeKey(k) === normalizeKey(key))?.[1]
          if (value !== undefined && String(value).trim() !== '') return String(value).trim()
        }
        return ''
      }
      const firstName = get('First_Name', 'FirstName', 'First')
      const lastName = get('Last_Name', 'LastName', 'Last')
      const email = get('Email')
      if (!firstName || !lastName || !email) { skipped++; return }
      const deptValue = get('Department')
      const progValue = get('Program')
      const dept = departments.find(d => deptValue && (d.name.toLowerCase().includes(deptValue.toLowerCase()) || d.code.toLowerCase() === deptValue.toLowerCase())) || departments[0]
      const prog = programs.find(p => (progValue && (p.name.toLowerCase().includes(progValue.toLowerCase()) || p.code.toLowerCase() === progValue.toLowerCase())) && (!dept || p.departmentId === dept.id))
        || programs.find(p => progValue && (p.name.toLowerCase().includes(progValue.toLowerCase()) || p.code.toLowerCase() === progValue.toLowerCase()))
        || programs.find(p => p.departmentId === dept?.id) || programs[0]
      const genderRaw = get('Gender').toLowerCase()
      const statusRaw = get('Status')
      const student: Student = {
        id: uid('stu'), studentId: nextStudentId(pool), firstName, middleName: get('Middle_Name'), lastName,
        gender: genderRaw.startsWith('f') ? 'Female' : 'Male', password: generateTempPassword(),
        dateOfBirth: get('Date_of_Birth'), nationality: get('Nationality') || 'Ethiopian', photo: '',
        email, phone: get('Phone'), address: get('Address'),
        departmentId: dept?.id || departments[0]?.id || '', programId: prog?.id || programs[0]?.id || '',
        academicYear: get('Academic_Year') || settings.academicYear, semester: get('Semester') || settings.semester,
        enrollmentDate: get('Enrollment_Date') || new Date().toISOString().slice(0, 10),
        status: (STUDENT_STATUSES.includes(statusRaw) ? statusRaw : 'Active') as Student['status'],
        emergencyName: get('Emergency_Name'), emergencyRelation: get('Emergency_Relation'), emergencyPhone: get('Emergency_Phone'),
        guardianName: get('Guardian_Name'), guardianRelation: get('Guardian_Relation'), guardianPhone: get('Guardian_Phone'),
        previousSchool: get('Previous_School'), previousQualification: get('Previous_Qualification'), previousCompletionYear: get('Previous_Completion_Year'),
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      }
      pool = [student, ...pool]
      add('students', student)
      added++
    })
    setImportRows([])
    setImportOpen(false)
    toast.success(`Import complete: ${added} student(s) registered${skipped ? `, ${skipped} row(s) skipped for missing name or email` : ''}.`)
  }

  const printIdCard = (s: Student) => {
    const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const photo = s.photo
      ? `<img src="${s.photo}" alt="photo" style="width:110px;height:110px;object-fit:cover;border-radius:8px;border:1px solid #999" />`
      : `<div style="width:110px;height:110px;border-radius:8px;border:1px dashed #999;display:flex;align-items:center;justify-content:center;font-size:28px;color:#777">${esc((s.firstName[0] || '') + (s.lastName[0] || ''))}</div>`
    printDocument('Student ID Card', `
      <div style="display:inline-block;border:2px solid #1d4ed8;border-radius:12px;overflow:hidden;width:520px;font-family:Arial,Helvetica,sans-serif">
        <div style="background:#1d4ed8;color:#fff;padding:12px 18px;display:flex;justify-content:space-between;align-items:center">
          <div><strong style="font-size:16px">${esc(settings.collegeName)}</strong><div style="font-size:11px">Student Identification Card</div></div>
          <div style="font-size:22px;font-weight:700">Z</div>
        </div>
        <div style="display:flex;gap:18px;padding:18px">
          ${photo}
          <div style="font-size:12px;line-height:1.7">
            <div><strong>${esc(s.firstName)} ${esc(s.middleName)} ${esc(s.lastName)}</strong></div>
            <div>ID: <strong>${esc(s.studentId)}</strong></div>
            <div>Program: ${esc(getProg(s.programId))}</div>
            <div>Department: ${esc(getDept(s.departmentId))}</div>
            <div>Academic Year: ${esc(s.academicYear)} · ${esc(s.semester)}</div>
            <div>Status: ${esc(s.status)}</div>
          </div>
        </div>
        <div style="border-top:1px solid #ddd;padding:8px 18px;font-size:10px;color:#666;display:flex;justify-content:space-between">
          <span>${esc(settings.address)}</span><span>${esc(settings.phone)}</span>
        </div>
      </div>`)
  }

  const columns = [
    { key: 'name', header: 'Student', sortable: false, render: (s: Student) => (
      <div className="flex items-center gap-3">
        <Avatar name={`${s.firstName} ${s.lastName}`} src={s.photo} />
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
        <button onClick={() => navigate(`/students/${s.id}`)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="View profile"><Eye size={16} /></button>
        <button onClick={() => printIdCard(s)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Print ID card"><IdCard size={16} /></button>
        <button onClick={() => openEdit(s)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Edit"><Pencil size={16} /></button>
        <button onClick={() => setConfirmId(s.id)} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
      </div>
    )},
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Student Management" description="Register, manage, and track the full student lifecycle at Zion Technology College." breadcrumbs={[{ label: 'Home' }, { label: 'Students' }]}
        action={<>
          <Button variant="outline" onClick={() => { downloadCSV('zion-students.csv', studentRows(filtered)); toast.success('Student CSV exported.') }}><Download size={16} />CSV</Button>
          <Button variant="outline" onClick={() => { downloadExcel('zion-students.xlsx', studentRows(filtered)); toast.success('Student Excel exported.') }}><FileSpreadsheet size={16} />Excel</Button>
          <Button variant="outline" onClick={() => { printReportPDF('Student Records', studentRows(filtered)); toast.success('Student PDF export opened.') }}><Printer size={16} />PDF</Button>
          <Button variant="outline" onClick={() => { setImportRows([]); setImportOpen(true) }}><Upload size={16} />Import</Button>
          <Button onClick={openAdd}><Plus size={16} />Add Student</Button>
        </>} />

      <DataTable data={filtered} columns={columns} searchPlaceholder="Search by name, ID, email..." searchKeys={['firstName', 'lastName', 'studentId', 'email', 'phone']}
        filters={[
          { key: 'dept', label: 'All Departments', value: deptFilter, onChange: setDeptFilter, options: departments.map(d => ({ label: d.name, value: d.id })) },
          { key: 'year', label: 'All Years', value: yearFilter, onChange: setYearFilter, options: ['2026/2027', '2025/2026'].map(y => ({ label: y, value: y })) },
          { key: 'gender', label: 'All Genders', value: genderFilter, onChange: setGenderFilter, options: [{ label: 'Male', value: 'Male' }, { label: 'Female', value: 'Female' }] },
          { key: 'status', label: 'All Statuses', value: statusFilter, onChange: setStatusFilter, options: STUDENT_STATUSES.map(s => ({ label: s, value: s })) },
        ]}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <div><DialogTitle>{editing ? 'Edit Student' : 'Register New Student'}</DialogTitle><DialogDescription>{editing ? 'Update student information.' : 'Enter student details. The student ID is generated automatically.'}</DialogDescription></div>
            <DialogClose onClose={() => setOpen(false)} />
          </DialogHeader>
          <form onSubmit={submit} className="space-y-5">
            <div>
              <h4 className="mb-3 text-sm font-semibold text-foreground">Personal Information & Photograph</h4>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex items-center gap-3">
                  <Avatar name={`${form.firstName || 'New'} ${form.lastName || 'Student'}`} src={form.photo} size={72} />
                  <div className="space-y-2">
                    <input type="file" accept="image/*" className="block w-full text-xs" onChange={e => onPhotoSelected(e.target.files?.[0])} />
                    {form.photo && <Button type="button" size="sm" variant="outline" onClick={() => setForm({ ...form, photo: '' })}>Remove photo</Button>}
                  </div>
                </div>
                <div><Label>First Name *</Label><Input value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} required /></div>
                <div><Label>Middle Name</Label><Input value={form.middleName} onChange={e => setForm({ ...form, middleName: e.target.value })} /></div>
                <div><Label>Last Name *</Label><Input value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} required /></div>
                <div><Label>Gender *</Label><Select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}><option>Male</option><option>Female</option></Select></div>
                <div><Label>Date of Birth</Label><Input type="date" value={form.dateOfBirth} onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
                <div><Label>Nationality</Label><Input value={form.nationality} onChange={e => setForm({ ...form, nationality: e.target.value })} /></div>
                <div><Label>Email *</Label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+251 9XX XXX XXXX" /></div>
                <div className="sm:col-span-2 lg:col-span-1"><Label>Address</Label><Input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <h4 className="mb-3 text-sm font-semibold text-foreground">Academic Information</h4>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div><Label>Department *</Label><Select value={form.departmentId} onChange={e => setForm({ ...form, departmentId: e.target.value, programId: '' })} required><option value="">Select department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
                <div><Label>Program *</Label><Select value={form.programId} onChange={e => setForm({ ...form, programId: e.target.value })} required><option value="">Select program</option>{programs.filter(p => !form.departmentId || p.departmentId === form.departmentId).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
                <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e => setForm({ ...form, academicYear: e.target.value })}><option>2026/2027</option><option>2025/2026</option></Select></div>
                <div><Label>Semester</Label><Select value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })}><option>Semester I</option><option>Semester II</option></Select></div>
                <div><Label>Enrollment Date</Label><Input type="date" value={form.enrollmentDate} onChange={e => setForm({ ...form, enrollmentDate: e.target.value })} /></div>
                <div><Label>Status</Label><Select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STUDENT_STATUSES.map(s => <option key={s}>{s}</option>)}</Select></div>
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <h4 className="mb-3 text-sm font-semibold text-foreground">Guardian & Previous Education</h4>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div><Label>Guardian Name</Label><Input value={form.guardianName} onChange={e => setForm({ ...form, guardianName: e.target.value })} /></div>
                <div><Label>Guardian Relationship</Label><Input value={form.guardianRelation} onChange={e => setForm({ ...form, guardianRelation: e.target.value })} /></div>
                <div><Label>Guardian Phone</Label><Input value={form.guardianPhone} onChange={e => setForm({ ...form, guardianPhone: e.target.value })} /></div>
                <div className="sm:col-span-3"><Label>Guardian Email <span className="text-muted-foreground font-normal">(creates a parent portal account)</span></Label><Input type="email" value={form.guardianEmail} onChange={e => setForm({ ...form, guardianEmail: e.target.value })} placeholder="guardian@example.com" /></div>
                <div><Label>Previous School</Label><Input value={form.previousSchool} onChange={e => setForm({ ...form, previousSchool: e.target.value })} /></div>
                <div><Label>Previous Qualification</Label><Input value={form.previousQualification} onChange={e => setForm({ ...form, previousQualification: e.target.value })} /></div>
                <div><Label>Completion Year</Label><Input value={form.previousCompletionYear} onChange={e => setForm({ ...form, previousCompletionYear: e.target.value })} placeholder="e.g. 2024" /></div>
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <h4 className="mb-3 text-sm font-semibold text-foreground">Emergency Contact</h4>
              <div className="grid gap-4 sm:grid-cols-3">
                <div><Label>Contact Person</Label><Input value={form.emergencyName} onChange={e => setForm({ ...form, emergencyName: e.target.value })} /></div>
                <div><Label>Relationship</Label><Input value={form.emergencyRelation} onChange={e => setForm({ ...form, emergencyRelation: e.target.value })} /></div>
                <div><Label>Phone</Label><Input value={form.emergencyPhone} onChange={e => setForm({ ...form, emergencyPhone: e.target.value })} /></div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save Changes' : 'Register Student'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><div><DialogTitle>Bulk Import Students</DialogTitle><DialogDescription>Upload an Excel (.xlsx/.xls) or CSV file. Use the template for the expected column layout; student IDs are generated automatically.</DialogDescription></div><DialogClose onClose={() => setImportOpen(false)} /></DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg bg-muted/40 p-3 text-sm">
              <span>Need the column layout?</span>
              <Button variant="outline" size="sm" onClick={downloadTemplate}><Download size={15} />Download template</Button>
            </div>
            <input type="file" accept=".xlsx,.xls,.csv" className="block w-full text-sm" onChange={e => onImportFile(e.target.files?.[0])} />
            {importRows.length > 0 && (
              <div className="rounded-lg bg-muted/40 p-3 text-sm">
                <p className="font-medium">{importRows.length} row(s) ready to import.</p>
                <p className="text-xs text-muted-foreground">Rows missing a first name, last name, or email will be skipped.</p>
              </div>
            )}
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
              <Button disabled={importRows.length === 0} onClick={confirmImport}><Upload size={16} />Import {importRows.length || ''} Student(s)</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={(v) => !v && setConfirmId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Delete Student</DialogTitle><DialogDescription>This action cannot be undone. The student record will be removed from local storage.</DialogDescription></div><DialogClose onClose={() => setConfirmId(null)} /></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={onDelete}>Delete</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!credentialsDialog} onOpenChange={(v) => !v && setCredentialsDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>{credentialsDialog?.parentName ? 'Parent Portal Account Created' : 'Student Account Created'}</DialogTitle><DialogDescription>Give this slip to the {credentialsDialog?.parentName ? 'guardian' : 'student'}. They must change their password after first login via Settings.</DialogDescription></div><DialogClose onClose={() => setCredentialsDialog(null)} /></DialogHeader>
          {credentialsDialog && (
            <div className="space-y-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 mb-2 text-emerald-700 dark:text-emerald-300 font-medium"><UserCheck size={18} />Account created successfully</div>
                <div className="grid grid-cols-[120px_1fr] gap-y-2">
                  {credentialsDialog.parentName ? (
                    <>
                      <span className="text-muted-foreground">Student</span><span className="font-medium">{credentialsDialog.studentName} ({credentialsDialog.studentId})</span>
                      <span className="text-muted-foreground">Guardian</span><span className="font-medium">{credentialsDialog.parentName}</span>
                      <span className="text-muted-foreground">Login Email</span><span className="font-mono font-medium">{credentialsDialog.email}</span>
                      <span className="text-muted-foreground">Temp Password</span>
                      <span className="font-mono font-bold text-xl tracking-widest text-primary">{credentialsDialog.password}</span>
                    </>
                  ) : (
                    <>
                      <span className="text-muted-foreground">Student</span><span className="font-medium">{credentialsDialog.studentName}</span>
                      <span className="text-muted-foreground">Student ID</span><span className="font-medium">{credentialsDialog.studentId}</span>
                      <span className="text-muted-foreground">Login Email</span><span className="font-mono font-medium">{credentialsDialog.email}</span>
                      <span className="text-muted-foreground">Temp Password</span>
                      <span className="font-mono font-bold text-xl tracking-widest text-primary">{credentialsDialog.password}</span>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Password is stored in local storage. The user should change it after first login via Settings → Change Password.</p>
              <div className="flex justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => {
                  const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;')
                  const isParent = !!credentialsDialog.parentName
                  const win = window.open('', '_blank')
                  if (!win) return
                  win.document.write(`<!doctype html><html><head><title>Login Credentials</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#111}h2{font-size:18px;margin:0 0 4px}p.sub{color:#555;font-size:13px;margin:0 0 20px}table{border-collapse:collapse;font-size:14px}td{padding:6px 16px 6px 0;vertical-align:top}td:first-child{color:#666;white-space:nowrap}.pw{font-size:24px;font-weight:700;letter-spacing:4px;color:#1d4ed8}</style></head><body><h2>Zion Technology College</h2><p class="sub">${isParent ? 'Parent Portal' : 'Student Portal'} — Login credentials slip. Change password after first login.</p><table>${isParent ? `<tr><td>Student</td><td>${esc(credentialsDialog.studentName)} (${esc(credentialsDialog.studentId)})</td></tr><tr><td>Guardian</td><td>${esc(credentialsDialog.parentName)}</td></tr>` : `<tr><td>Student</td><td>${esc(credentialsDialog.studentName)}</td></tr><tr><td>Student ID</td><td>${esc(credentialsDialog.studentId)}</td></tr>`}<tr><td>Login Email</td><td>${esc(credentialsDialog.email)}</td></tr><tr><td>Temp Password</td><td class="pw">${esc(credentialsDialog.password)}</td></tr></table></body></html>`)
                  win.document.close(); win.focus(); win.print()
                }}><Printer size={15} />Print Slip</Button>
                <Button onClick={() => {
                  setCredentialsDialog(null)
                  if (studentCredentials) {
                    setTimeout(() => {
                      setCredentialsDialog({
                        studentName: studentCredentials.studentName,
                        studentId: studentCredentials.studentId,
                        parentName: '',
                        email: studentCredentials.email,
                        password: studentCredentials.password,
                        isNew: false,
                      })
                      setStudentCredentials(null)
                    }, 200)
                  }
                }}>Done</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
