import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, FileCheck2, UserPlus, Users, ArrowLeftRight, FileText, Printer, FileSpreadsheet, Download, Trash2, XCircle, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { DataTable } from '@/components/common/DataTable'
import { StatCard } from '@/components/common/StatCard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { formatDate, uid, downloadCSV, downloadExcel, printReportPDF, readImageFile, generateTempPassword } from '@/lib/utils'
import type { AdmissionApplication, StudentDocument, Student, Enrollment, Parent } from '@/types'

const DOC_TYPES = ['Transcript', 'Grade 12 Certificate', 'Grade 8 Certificate', 'ID Copy', 'Photo', 'Medical Form', 'Other']
const emptyApplication = { firstName: '', middleName: '', lastName: '', gender: 'Male', dateOfBirth: '', nationality: 'Ethiopian', email: '', phone: '', address: '', departmentId: '', programId: '', academicYear: '2026/2027', status: 'Pending', note: '' }
const emptyDocument = { studentId: '', type: 'Transcript', name: '', submittedDate: new Date().toISOString().slice(0, 10), status: 'Pending', remarks: '', fileName: '', fileData: '' }

export function RegistrarPage() {
  const navigate = useNavigate()
  const { students, departments, programs, courses, enrollments, admissions, studentDocuments, transfers, settings, parents, add, update, remove } = useAppStore()

  const [tab, setTab] = useState<'overview' | 'admissions' | 'classes' | 'transfers' | 'documents' | 'reports'>('overview')
  const [appOpen, setAppOpen] = useState(false)
  const [appForm, setAppForm] = useState<any>(emptyApplication)
  const [classOpen, setClassOpen] = useState(false)
  const [editingEnrollment, setEditingEnrollment] = useState<Enrollment | null>(null)
  const [classForm, setClassForm] = useState({ studentId: '', courseId: '', section: 'Section A', academicYear: settings.academicYear, semester: settings.semester })
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferForm, setTransferForm] = useState({ studentId: '', toProgramId: '', reason: '' })
  const [docOpen, setDocOpen] = useState(false)
  const [docStudentId, setDocStudentId] = useState('')
  const [docForm, setDocForm] = useState<any>(emptyDocument)
  const [classListCourseId, setClassListCourseId] = useState('')

  const deptName = (id?: string) => departments.find(d => d.id === id)?.name || '—'
  const progName = (id?: string) => programs.find(p => p.id === id)?.name || '—'
  const courseLabel = (id: string) => { const c = courses.find(x => x.id === id); return c ? `${c.code} · ${c.name}` : '—' }
  const sName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }
  const sCode = (id: string) => students.find(x => x.id === id)?.studentId || '—'

  const nextStudentId = useMemo(() => {
    const maxSeq = students.reduce((m, s) => Math.max(m, Number(s.studentId.split('-').pop()) || 1000), 1000)
    return `ZTC-${settings.academicYear.slice(0, 4)}-${maxSeq + 1}`
  }, [students, settings.academicYear])

  const pendingApplications = admissions.filter(a => a.status === 'Pending' || a.status === 'Under Review')
  const acceptedApplications = admissions.filter(a => a.status === 'Accepted')
  const pendingDocuments = studentDocuments.filter(d => d.status === 'Pending' || d.status === 'Missing' || d.status === 'Rejected')

  const exportRows = (base: string, title: string, rows: Record<string, unknown>[], format: 'csv' | 'excel' | 'pdf') => {
    if (!rows.length) { toast.error('Nothing to export for this report.'); return }
    if (format === 'csv') downloadCSV(`${base}.csv`, rows)
    else if (format === 'excel') downloadExcel(`${base}.xlsx`, rows)
    else printReportPDF(title, rows)
    toast.success('Report exported.')
  }

  const exportButtons = (base: string, title: string, rows: Record<string, unknown>[]) => (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={() => exportRows(base, title, rows, 'csv')}><Download size={15} />CSV</Button>
      <Button variant="outline" size="sm" onClick={() => exportRows(base, title, rows, 'excel')}><FileSpreadsheet size={15} />Excel</Button>
      <Button variant="outline" size="sm" onClick={() => exportRows(base, title, rows, 'pdf')}><Printer size={15} />PDF</Button>
    </div>
  )

  const submitApplication = (e: React.FormEvent) => {
    e.preventDefault()
    if (!appForm.firstName || !appForm.lastName || !appForm.email || !appForm.programId || !appForm.departmentId) { toast.error('Name, email, department and program are required.'); return }
    add('admissions', {
      id: uid('app'), applicationId: `ZTC-APP-${2001 + admissions.length}`, ...appForm,
      appliedDate: new Date().toISOString().slice(0, 10), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    } as AdmissionApplication)
    toast.success('Admission application recorded.')
    setAppOpen(false)
  }

  const acceptApplication = (app: AdmissionApplication) => {
    const program = programs.find(p => p.id === app.programId)
    const student: Student = {
      id: uid('stu'), studentId: nextStudentId, firstName: app.firstName, middleName: app.middleName, lastName: app.lastName,
      gender: app.gender, password: 'student123', dateOfBirth: app.dateOfBirth, nationality: app.nationality,
      email: app.email, phone: app.phone, address: app.address,
      departmentId: program ? program.departmentId : app.departmentId, programId: app.programId,
      academicYear: app.academicYear, semester: settings.semester, enrollmentDate: new Date().toISOString().slice(0, 10),
      status: 'Active', emergencyName: '', emergencyRelation: '', emergencyPhone: '',
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }
    add('students', student)
    update('admissions', app.id, { status: 'Accepted' })


    if ((app as any).guardianEmail) {
      const guardianEmail = (app as any).guardianEmail
      const existing = parents.find(p => p.email.toLowerCase() === guardianEmail.toLowerCase())
      if (existing) {
        if (!existing.studentIds.includes(student.id)) update('parents', existing.id, { studentIds: [...existing.studentIds, student.id] })
      } else {
        const tempPassword = generateTempPassword()
        const parent: Parent = {
          id: uid('par'), parentId: `ZTC-P-${1001 + parents.length}`,
          fullName: (app as any).guardianName || app.firstName + ' Guardian',
          email: guardianEmail, phone: app.phone, password: tempPassword,
          studentIds: [student.id], relationship: (app as any).guardianRelation || 'Guardian', address: app.address,
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        }
        add('parents', parent)
        toast.success(`${app.firstName} ${app.lastName} registered (${student.studentId}). Parent account: ${guardianEmail} / ${tempPassword}`)
        return
      }
    }

    toast.success(`${app.firstName} ${app.lastName} registered with student ID ${student.studentId}.`)
  }

  const openClassDialog = (enrollment?: Enrollment) => {
    if (enrollment) {
      setEditingEnrollment(enrollment)
      setClassForm({ studentId: enrollment.studentId, courseId: enrollment.courseId, section: enrollment.section || 'Section A', academicYear: enrollment.academicYear, semester: enrollment.semester })
    } else {
      setEditingEnrollment(null)
      setClassForm({ studentId: '', courseId: '', section: 'Section A', academicYear: settings.academicYear, semester: settings.semester })
    }
    setClassOpen(true)
  }

  const assignToClass = (e: React.FormEvent) => {
    e.preventDefault()
    const student = students.find(s => s.id === classForm.studentId)
    const course = courses.find(c => c.id === classForm.courseId)
    if (!student || !course) { toast.error('Select a student and a class.'); return }
    const duplicate = enrollments.some(x => x.studentId === student.id && x.courseId === course.id && x.academicYear === classForm.academicYear && x.semester === classForm.semester && x.id !== editingEnrollment?.id)
    if (duplicate) { toast.error('This student is already assigned to that class for the selected period.'); return }
    const payload = {
      studentId: student.id, courseId: course.id, programId: student.programId,
      academicYear: classForm.academicYear, semester: classForm.semester, section: classForm.section,
      enrollmentDate: new Date().toISOString().slice(0, 10), status: 'Active' as const,
    }
    if (editingEnrollment) {
      update('enrollments', editingEnrollment.id, { ...payload, enrollmentDate: editingEnrollment.enrollmentDate, status: editingEnrollment.status })
      toast.success(`${student.firstName} ${student.lastName} transferred to ${course.code}${classForm.section ? ` (${classForm.section})` : ''}.`)
    } else {
      add('enrollments', { ...payload, id: uid('enr'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      toast.success(`${student.firstName} ${student.lastName} assigned to ${course.code}${classForm.section ? ` (${classForm.section})` : ''}.`)
    }
    setClassOpen(false)
  }

  const submitTransfer = (e: React.FormEvent) => {
    e.preventDefault()
    const student = students.find(s => s.id === transferForm.studentId)
    const program = programs.find(p => p.id === transferForm.toProgramId)
    if (!student || !program) { toast.error('Select a student and a destination program.'); return }
    if (student.programId === program.id) { toast.error('The student is already enrolled in that program.'); return }
    if (!transferForm.reason.trim()) { toast.error('A transfer reason is required.'); return }
    const from = student.programId
    update('students', student.id, { programId: program.id, departmentId: program.departmentId })
    add('transfers', {
      id: uid('trf'), studentId: student.id, fromProgramId: from, toProgramId: program.id,
      reason: transferForm.reason, date: new Date().toISOString().slice(0, 10), status: 'Completed',
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    })
    toast.success(`${student.firstName} ${student.lastName} transferred to ${program.name}.`)
    setTransferOpen(false)
  }

  const onDocumentFileSelected = async (file?: File | null) => {
    if (!file) return
    if (file.size > 500 * 1024) { toast.error('Attachments must be under 500 KB for local storage.'); return }
    try {
      const data = await readImageFile(file)
      setDocForm((f: any) => ({ ...f, fileName: file.name, fileData: data, name: f.name || file.name.replace(/\.[^.]+$/, '') }))
    } catch { toast.error('Could not read the selected file.') }
  }

  const submitDocument = (e: React.FormEvent) => {
    e.preventDefault()
    if (!docForm.studentId || !docForm.name) { toast.error('Student and document name are required.'); return }
    add('studentDocuments', {
      id: uid('doc'), studentId: docForm.studentId, type: docForm.type, name: docForm.name,
      submittedDate: docForm.submittedDate, status: docForm.status, remarks: docForm.remarks,
      fileName: docForm.fileName || undefined, fileData: docForm.fileData || undefined,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    } as StudentDocument)
    toast.success('Student document recorded.')
    setDocOpen(false)
  }

  const applicationRows = admissions.map(a => ({
    Application_ID: a.applicationId, Applicant: `${a.firstName} ${a.middleName} ${a.lastName}`.replace('  ', ' '), Gender: a.gender,
    Program: progName(a.programId), Department: deptName(a.departmentId), Applied_Date: a.appliedDate, Status: a.status, Note: a.note || '',
  }))

  const demographicRows = students.map(s => ({
    Student_ID: s.studentId, Full_Name: `${s.firstName} ${s.middleName} ${s.lastName}`.replace('  ', ' '), Gender: s.gender,
    Date_of_Birth: s.dateOfBirth, Nationality: s.nationality, Department: deptName(s.departmentId), Program: progName(s.programId),
    Academic_Year: s.academicYear, Status: s.status,
  }))

  const enrollmentReportRows = programs.map(p => {
    const inProgram = students.filter(s => s.programId === p.id)
    return {
      Program: p.name, Department: deptName(p.departmentId), Enrolled_Students: inProgram.length,
      Active: inProgram.filter(s => s.status === 'Active').length, Pending: inProgram.filter(s => s.status === 'Pending').length,
      Completed: inProgram.filter(s => s.status === 'Completed').length, Withdrawn: inProgram.filter(s => s.status === 'Withdrawn').length,
    }
  })

  const classListRows = enrollments.filter(x => x.courseId === classListCourseId).map(x => {
    const s = students.find(st => st.id === x.studentId)
    return {
      Student_ID: s?.studentId || '—', Student_Name: s ? `${s.firstName} ${s.lastName}` : '—',
      Program: progName(s?.programId), Section: x.section || '—', Academic_Year: x.academicYear, Semester: x.semester, Enrollment_Status: x.status,
    }
  })

  const countBy = (values: string[]) => [...new Set(values)].map(v => ({ value: v, count: values.filter(x => x === v).length })).sort((a, b) => b.count - a.count)

  const applicationColumns = [
    { key: 'applicationId', header: 'Application', render: (a: AdmissionApplication) => <div><p className="font-medium">{a.applicationId}</p><p className="text-xs text-muted-foreground">Applied {formatDate(a.appliedDate)}</p></div> },
    { key: 'applicant', header: 'Applicant', render: (a: AdmissionApplication) => <div><p className="font-medium">{a.firstName} {a.lastName}</p><p className="text-xs text-muted-foreground">{a.email}</p></div> },
    { key: 'program', header: 'Program', render: (a: AdmissionApplication) => <span className="block max-w-[200px] truncate">{progName(a.programId)}</span> },
    { key: 'status', header: 'Status', render: (a: AdmissionApplication) => <Badge variant={statusVariant(a.status)}>{a.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (a: AdmissionApplication) => (
      <div className="flex gap-1">
        {a.status !== 'Accepted' && a.status !== 'Rejected' && <>
          <Button size="sm" variant="outline" className="text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => acceptApplication(a)}>Accept & Register</Button>
          <Button size="sm" variant="outline" onClick={() => update('admissions', a.id, { status: 'Under Review' })}>Review</Button>
          <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => update('admissions', a.id, { status: 'Rejected' })}>Reject</Button>
        </>}
      </div>
    )},
  ]

  const enrollmentColumns = [
    { key: 'student', header: 'Student', render: (x: Enrollment) => <div><p className="font-medium">{sName(x.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(x.studentId)}</p></div> },
    { key: 'class', header: 'Class', render: (x: Enrollment) => <span className="block max-w-[240px] truncate">{courseLabel(x.courseId)}</span> },
    { key: 'program', header: 'Program', render: (x: Enrollment) => <span className="block max-w-[180px] truncate">{progName(x.programId)}</span> },
    { key: 'section', header: 'Section', render: (x: Enrollment) => x.section || '—' },
    { key: 'period', header: 'Period', render: (x: Enrollment) => `${x.semester} · ${x.academicYear}` },
    { key: 'date', header: 'Assigned On', render: (x: Enrollment) => formatDate(x.enrollmentDate) },
    { key: 'status', header: 'Status', render: (x: Enrollment) => <Badge variant={statusVariant(x.status)}>{x.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (x: Enrollment) => (
      <div className="flex gap-1">
        <button onClick={() => openClassDialog(x)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Transfer class / edit section"><Pencil size={16} /></button>
        <button onClick={() => { remove('enrollments', x.id); toast.success('Class assignment removed.') }} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600" title="Remove"><Trash2 size={16} /></button>
      </div>
    )},
  ]

  const documentColumns = [
    { key: 'type', header: 'Document', render: (d: StudentDocument) => <div><p className="font-medium">{d.fileData ? <a href={d.fileData} target="_blank" rel="noreferrer" className="text-blue-600 underline">{d.name}</a> : d.name}</p><p className="text-xs text-muted-foreground">{d.type}{d.fileName ? ` · ${d.fileName}` : ''}</p></div> },
    { key: 'student', header: 'Student', render: (d: StudentDocument) => <div><p className="font-medium">{sName(d.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(d.studentId)}</p></div> },
    { key: 'submittedDate', header: 'Submitted', render: (d: StudentDocument) => d.submittedDate ? formatDate(d.submittedDate) : '—' },
    { key: 'remarks', header: 'Remarks', render: (d: StudentDocument) => <span className="text-xs text-muted-foreground">{d.remarks || '—'}</span> },
    { key: 'status', header: 'Status', render: (d: StudentDocument) => <Badge variant={statusVariant(d.status)}>{d.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (d: StudentDocument) => (
      <div className="flex gap-1">
        {d.status !== 'Verified' && <button onClick={() => { update('studentDocuments', d.id, { status: 'Verified' }); toast.success('Document verified.') }} className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50" title="Verify"><FileCheck2 size={16} /></button>}
        {d.status !== 'Rejected' && <button onClick={() => { update('studentDocuments', d.id, { status: 'Rejected' }); toast.success('Document rejected.') }} className="rounded-md p-1.5 text-red-600 hover:bg-red-50" title="Reject"><XCircle size={16} /></button>}
        <button onClick={() => { remove('studentDocuments', d.id); toast.success('Document deleted.') }} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
      </div>
    )},
  ]

  const transferRowsView = transfers.map(t => (
    <tr key={t.id} className="border-b border-border/60">
      <td className="py-2.5 pr-4">{formatDate(t.date)}</td>
      <td className="py-2.5 pr-4"><p className="font-medium">{sName(t.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(t.studentId)}</p></td>
      <td className="py-2.5 pr-4">{progName(t.fromProgramId)}</td>
      <td className="py-2.5 pr-4">{progName(t.toProgramId)}</td>
      <td className="py-2.5 pr-4 text-xs text-muted-foreground">{t.reason}</td>
      <td className="py-2.5"><Badge variant={statusVariant(t.status)}>{t.status}</Badge></td>
    </tr>
  ))

  const tabs = ['overview', 'admissions', 'classes', 'transfers', 'documents', 'reports'] as const
  const tabLabels: Record<string, string> = { overview: 'Overview', admissions: 'Admission Applications', classes: 'Class Assignment', transfers: 'Transfers', documents: 'Student Documents', reports: 'Registrar Reports' }

  const scopedDocuments = studentDocuments.filter(d => !docStudentId || d.studentId === docStudentId)
  const scopedEnrollments = enrollments

  return (
    <div className="space-y-6">
      <PageHeader
        title="Registrar Office"
        description="Register students, process admissions, assign classes, manage transfers and documents, and generate registrar reports."
        breadcrumbs={[{ label: 'Home' }, { label: 'Registrar' }]}
        action={
          tab === 'overview' ? <><Button variant="outline" onClick={() => navigate('/students')}><Users size={16} />Manage Student Profiles</Button><Button onClick={() => navigate('/students')}><UserPlus size={16} />Register New Student</Button></> :
          tab === 'admissions' ? <Button onClick={() => { setAppForm({ ...emptyApplication, departmentId: departments[0]?.id || '', programId: '' }); setAppOpen(true) }}><Plus size={16} />New Application</Button> :
          tab === 'classes' ? <Button onClick={() => openClassDialog()}><Plus size={16} />Assign Student to Class</Button> :
          tab === 'transfers' ? <Button onClick={() => setTransferOpen(true)}><ArrowLeftRight size={16} />Transfer Student</Button> :
          tab === 'documents' ? <Button onClick={() => { setDocForm({ ...emptyDocument, studentId: docStudentId || students[0]?.id || '' }); setDocOpen(true) }}><Plus size={16} />Add Document</Button> :
          undefined
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {tabs.map(key => (
          <button key={key} onClick={() => setTab(key as any)} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
            {tabLabels[key]}
            {key === 'admissions' && pendingApplications.length > 0 && <span className="ml-2 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">{pendingApplications.length}</span>}
            {key === 'documents' && pendingDocuments.length > 0 && <span className="ml-2 rounded-full bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">{pendingDocuments.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard title="Open Applications" value={pendingApplications.length} icon={FileText} tone="amber" />
            <StatCard title="Accepted & Registered" value={acceptedApplications.length} icon={UserPlus} tone="green" />
            <StatCard title="Registered Students" value={students.length} icon={Users} tone="blue" />
            <StatCard title="Documents to Verify" value={pendingDocuments.length} icon={FileCheck2} tone="rose" />
            <StatCard title="Transfers Processed" value={transfers.length} icon={ArrowLeftRight} tone="violet" />
          </div>
          <Card>
            <CardHeader><CardTitle>Next Student Identification Number</CardTitle><CardDescription>The next ID is generated automatically whenever a student is registered or an admission is accepted.</CardDescription></CardHeader>
            <CardContent><p className="text-2xl font-semibold">{nextStudentId}</p></CardContent>
          </Card>
        </div>
      )}

      {tab === 'admissions' && (
        <DataTable data={admissions} columns={applicationColumns} searchPlaceholder="Search applications..." searchKeys={['applicationId', 'firstName', 'lastName', 'email', 'status']} />
      )}

      {tab === 'classes' && (
        <DataTable data={scopedEnrollments} columns={enrollmentColumns} searchPlaceholder="Search class assignments..." searchKeys={['enrollmentDate', 'status']} />
      )}

      {tab === 'transfers' && (
        <Card>
          <CardHeader><CardTitle>Program Transfers</CardTitle><CardDescription>Completed student transfers between programs. Transferring updates the student's program and department immediately.</CardDescription></CardHeader>
          <CardContent>
            {transfers.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No transfers processed yet.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">From</th><th className="py-2 pr-4">To</th><th className="py-2 pr-4">Reason</th><th className="py-2">Status</th></tr></thead>
                  <tbody>{transferRowsView}</tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'documents' && (
        <div className="space-y-4">
          <div className="w-72"><Label>Filter by student</Label><Select value={docStudentId} onChange={e => setDocStudentId(e.target.value)}><option value="">All students</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
          <DataTable data={scopedDocuments} columns={documentColumns} searchPlaceholder="Search documents..." searchKeys={['name', 'type', 'status']} />
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Student Demographic Report</CardTitle><CardDescription>Age, gender, nationality, department and program composition of the student body.</CardDescription></div>{exportButtons('zion-student-demographics-report', 'Student Demographic Report', demographicRows)}</CardHeader>
            <CardContent className="grid gap-4 xl:grid-cols-3 text-sm">
              <div><p className="mb-2 font-medium">By Gender</p>{countBy(students.map(s => s.gender)).map(g => <div key={g.value} className="flex justify-between border-b border-border/60 py-1"><span>{g.value}</span><span className="font-medium">{g.count}</span></div>)}</div>
              <div><p className="mb-2 font-medium">By Nationality</p>{countBy(students.map(s => s.nationality)).map(g => <div key={g.value} className="flex justify-between border-b border-border/60 py-1"><span>{g.value}</span><span className="font-medium">{g.count}</span></div>)}</div>
              <div><p className="mb-2 font-medium">By Department</p>{countBy(students.map(s => deptName(s.departmentId))).map(g => <div key={g.value} className="flex justify-between border-b border-border/60 py-1"><span className="truncate pr-2">{g.value}</span><span className="font-medium">{g.count}</span></div>)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Admission Statistics</CardTitle><CardDescription>Application volumes and outcomes for the current admission cycle.</CardDescription></div>{exportButtons('zion-admission-statistics-report', 'Admission Statistics Report', applicationRows)}</CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-sm">
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Total Applications</p><p className="text-xl font-semibold">{admissions.length}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Pending / In Review</p><p className="text-xl font-semibold text-amber-600">{pendingApplications.length}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Accepted</p><p className="text-xl font-semibold text-emerald-600">{acceptedApplications.length}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Rejected</p><p className="text-xl font-semibold text-red-600">{admissions.filter(a => a.status === 'Rejected').length}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Acceptance Rate</p><p className="text-xl font-semibold">{admissions.length ? Math.round((acceptedApplications.length / admissions.length) * 100) : 0}%</p></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Student Enrollment Report</CardTitle><CardDescription>Enrolled students per program with status breakdown.</CardDescription></div>{exportButtons('zion-student-enrollment-report', 'Student Enrollment Report', enrollmentReportRows)}</CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Program</th><th className="py-2 pr-4">Department</th><th className="py-2 pr-4">Enrolled</th><th className="py-2 pr-4">Active</th><th className="py-2 pr-4">Pending</th><th className="py-2 pr-4">Completed</th><th className="py-2">Withdrawn</th></tr></thead>
                  <tbody>
                    {enrollmentReportRows.map(r => <tr key={r.Program} className="border-b border-border/60"><td className="py-2.5 pr-4 font-medium">{r.Program}</td><td className="py-2.5 pr-4">{r.Department}</td><td className="py-2.5 pr-4">{r.Enrolled_Students}</td><td className="py-2.5 pr-4 text-emerald-600">{r.Active}</td><td className="py-2.5 pr-4 text-amber-600">{r.Pending}</td><td className="py-2.5 pr-4">{r.Completed}</td><td className="py-2.5 text-red-600">{r.Withdrawn}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Class Lists</CardTitle><CardDescription>Students assigned to a selected class (course).</CardDescription></div>{exportButtons('zion-class-list-report', 'Class List Report', classListRows)}</CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="w-full sm:w-96"><Label>Class</Label><Select value={classListCourseId} onChange={e => setClassListCourseId(e.target.value)}><option value="">Select a class</option>{courses.map(c => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}</Select></div>
              {classListCourseId && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Student ID</th><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">Program</th><th className="py-2 pr-4">Section</th><th className="py-2 pr-4">Period</th><th className="py-2">Status</th></tr></thead>
                    <tbody>
                      {classListRows.map((r, i) => <tr key={i} className="border-b border-border/60"><td className="py-2.5 pr-4">{r.Student_ID}</td><td className="py-2.5 pr-4 font-medium">{r.Student_Name}</td><td className="py-2.5 pr-4">{r.Program}</td><td className="py-2.5 pr-4">{r.Section}</td><td className="py-2.5 pr-4">{r.Semester} · {r.Academic_Year}</td><td className="py-2.5">{r.Enrollment_Status}</td></tr>)}
                      {classListRows.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">No students assigned to this class yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog open={appOpen} onOpenChange={setAppOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><div><DialogTitle>New Admission Application</DialogTitle><DialogDescription>Record an applicant for the admission cycle. Accepted applications register the student automatically.</DialogDescription></div><DialogClose onClose={() => setAppOpen(false)} /></DialogHeader>
          <form onSubmit={submitApplication} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div><Label>First Name *</Label><Input value={appForm.firstName} onChange={e => setAppForm({ ...appForm, firstName: e.target.value })} required /></div>
              <div><Label>Middle Name</Label><Input value={appForm.middleName} onChange={e => setAppForm({ ...appForm, middleName: e.target.value })} /></div>
              <div><Label>Last Name *</Label><Input value={appForm.lastName} onChange={e => setAppForm({ ...appForm, lastName: e.target.value })} required /></div>
              <div><Label>Gender</Label><Select value={appForm.gender} onChange={e => setAppForm({ ...appForm, gender: e.target.value })}><option>Male</option><option>Female</option></Select></div>
              <div><Label>Date of Birth</Label><Input type="date" value={appForm.dateOfBirth} onChange={e => setAppForm({ ...appForm, dateOfBirth: e.target.value })} /></div>
              <div><Label>Nationality</Label><Input value={appForm.nationality} onChange={e => setAppForm({ ...appForm, nationality: e.target.value })} /></div>
              <div><Label>Email *</Label><Input type="email" value={appForm.email} onChange={e => setAppForm({ ...appForm, email: e.target.value })} required /></div>
              <div><Label>Phone</Label><Input value={appForm.phone} onChange={e => setAppForm({ ...appForm, phone: e.target.value })} /></div>
              <div><Label>Address</Label><Input value={appForm.address} onChange={e => setAppForm({ ...appForm, address: e.target.value })} /></div>
              <div><Label>Department *</Label><Select value={appForm.departmentId} onChange={e => setAppForm({ ...appForm, departmentId: e.target.value, programId: '' })} required><option value="">Select department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
              <div><Label>Program *</Label><Select value={appForm.programId} onChange={e => setAppForm({ ...appForm, programId: e.target.value })} required><option value="">Select program</option>{programs.filter(p => !appForm.departmentId || p.departmentId === appForm.departmentId).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
              <div><Label>Academic Year</Label><Select value={appForm.academicYear} onChange={e => setAppForm({ ...appForm, academicYear: e.target.value })}><option>2026/2027</option><option>2025/2026</option></Select></div>
              <div className="sm:col-span-2 lg:col-span-3"><Label>Note</Label><Input value={appForm.note} onChange={e => setAppForm({ ...appForm, note: e.target.value })} placeholder="Optional remark for the admission file" /></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setAppOpen(false)}>Cancel</Button><Button type="submit">Record Application</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={classOpen} onOpenChange={setClassOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>{editingEnrollment ? 'Transfer Student Class' : 'Assign Student to Class'}</DialogTitle><DialogDescription>{editingEnrollment ? 'Move the student to another class or change the section for the selected semester.' : 'Enroll a student into a class and section for the selected semester.'}</DialogDescription></div><DialogClose onClose={() => setClassOpen(false)} /></DialogHeader>
          <form onSubmit={assignToClass} className="space-y-4">
            <div><Label>Student *</Label><Select value={classForm.studentId} onChange={e => setClassForm({ ...classForm, studentId: e.target.value })} required disabled={!!editingEnrollment}><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
            <div><Label>Class (Course) *</Label><Select value={classForm.courseId} onChange={e => setClassForm({ ...classForm, courseId: e.target.value })} required><option value="">Select class</option>{courses.map(c => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}</Select></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Section</Label><Select value={classForm.section} onChange={e => setClassForm({ ...classForm, section: e.target.value })}><option>Section A</option><option>Section B</option><option>Section C</option></Select></div>
              <div><Label>Academic Year</Label><Select value={classForm.academicYear} onChange={e => setClassForm({ ...classForm, academicYear: e.target.value })}><option>2026/2027</option><option>2025/2026</option></Select></div>
            </div>
            <div><Label>Semester</Label><Select value={classForm.semester} onChange={e => setClassForm({ ...classForm, semester: e.target.value })}><option>Semester I</option><option>Semester II</option></Select></div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setClassOpen(false)}>Cancel</Button><Button type="submit">{editingEnrollment ? 'Transfer Class' : 'Assign to Class'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Transfer Student</DialogTitle><DialogDescription>Move a student to another program. The department is updated with the program.</DialogDescription></div><DialogClose onClose={() => setTransferOpen(false)} /></DialogHeader>
          <form onSubmit={submitTransfer} className="space-y-4">
            <div><Label>Student *</Label><Select value={transferForm.studentId} onChange={e => setTransferForm({ ...transferForm, studentId: e.target.value })} required><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
            <div><Label>Destination Program *</Label><Select value={transferForm.toProgramId} onChange={e => setTransferForm({ ...transferForm, toProgramId: e.target.value })} required><option value="">Select program</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
            <div><Label>Reason *</Label><Input value={transferForm.reason} onChange={e => setTransferForm({ ...transferForm, reason: e.target.value })} required /></div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setTransferOpen(false)}>Cancel</Button><Button type="submit">Process Transfer</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={docOpen} onOpenChange={setDocOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Add Student Document</DialogTitle><DialogDescription>Record a document submitted for a student file.</DialogDescription></div><DialogClose onClose={() => setDocOpen(false)} /></DialogHeader>
          <form onSubmit={submitDocument} className="space-y-4">
            <div><Label>Student *</Label><Select value={docForm.studentId} onChange={e => setDocForm({ ...docForm, studentId: e.target.value })} required><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Type</Label><Select value={docForm.type} onChange={e => setDocForm({ ...docForm, type: e.target.value })}>{DOC_TYPES.map(t => <option key={t}>{t}</option>)}</Select></div>
              <div><Label>Name *</Label><Input value={docForm.name} onChange={e => setDocForm({ ...docForm, name: e.target.value })} required /></div>
              <div><Label>Submitted Date</Label><Input type="date" value={docForm.submittedDate} onChange={e => setDocForm({ ...docForm, submittedDate: e.target.value })} /></div>
              <div><Label>Status</Label><Select value={docForm.status} onChange={e => setDocForm({ ...docForm, status: e.target.value })}><option>Pending</option><option>Verified</option><option>Missing</option><option>Rejected</option></Select></div>
              <div className="sm:col-span-2"><Label>Remarks</Label><Input value={docForm.remarks} onChange={e => setDocForm({ ...docForm, remarks: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Attach scanned copy</Label><input type="file" className="block w-full text-xs" onChange={e => onDocumentFileSelected(e.target.files?.[0])} />{docForm.fileName && <p className="text-xs text-muted-foreground">Attached: {docForm.fileName}</p>}</div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setDocOpen(false)}>Cancel</Button><Button type="submit">Add Document</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
