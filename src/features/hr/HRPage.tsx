import { useMemo, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, Users, GraduationCap, Shield, CalendarCheck, Award, Building2, FileText, FileSpreadsheet, Download, Printer, UserCheck, FileCheck2, ClipboardCheck } from 'lucide-react'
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
import { formatDate, uid, downloadCSV, downloadExcel, printReportPDF, percent, generateTempPassword } from '@/lib/utils'
import { MODULES, MANAGED_ROLES, DEFAULT_ROLE_ACCESS, effectiveAccess } from '@/lib/permissions'
import type { Teacher, Administrator, Department, StaffQualification, StaffAttendanceRecord } from '@/types'

const ADMIN_ROLES = ['Super Administrator', 'Institution Administrator', 'Academic Dean', 'Registrar', 'Finance Administrator', 'Department Head', 'Logistics Manager', 'Librarian'] as const
const emptyTeacher = { firstName: '', middleName: '', lastName: '', gender: 'Male', dateOfBirth: '', email: '', phone: '', address: '', departmentId: '', specialization: '', qualification: '', employmentDate: new Date().toISOString().slice(0, 10), status: 'Active' }
const emptyAdmin = { fullName: '', email: '', phone: '', position: '', role: 'Institution Administrator', departmentId: '', employmentDate: new Date().toISOString().slice(0, 10), status: 'Active' }
const emptyStaff = { fullName: '', email: '', phone: '', gender: 'Male', dateOfBirth: '', address: '', role: 'Support Staff', department: '', employmentDate: new Date().toISOString().slice(0, 10), status: 'Active', licenseNumber: '', specialNotes: '' }
const emptyQualification = { staffId: '', staffType: 'Teacher', degree: '', field: '', institution: '', completionYear: '' }
const emptyDepartment = { code: '', name: '', description: '', headTeacherId: '', status: 'Active' }

type CredentialsInfo = { type: string; id: string; name: string; email: string; password: string }

type StaffRow = {
  id: string; collection: 'teachers' | 'admins' | 'staff'; type: 'Teacher' | 'Administrator' | 'Staff'; badgeId: string; name: string; email: string;
  departmentId?: string; detail: string; qualification: string; employmentDate: string; status: string;
}

export function HRPage() {
  const navigate = useNavigate()
  const { teachers, admins, staff, students, departments, programs, courses, enrollments, grades, examinations, staffQualifications, staffAttendance, settings, add, update, remove, updateSettings } = useAppStore()

  const [tab, setTab] = useState<'overview' | 'staff' | 'qualifications' | 'attendance' | 'departments' | 'permissions' | 'institution' | 'documents' | 'reports'>('overview')
  const [staffOpen, setStaffOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState<StaffRow | null>(null)
  const [teacherForm, setTeacherForm] = useState<any>(emptyTeacher)
  const [adminForm, setAdminForm] = useState<any>(emptyAdmin)
  const [staffForm, setStaffForm] = useState<any>(emptyStaff)
  const [staffType, setStaffType] = useState<'Teacher' | 'Administrator' | 'Staff'>('Teacher')
  const [confirmStaff, setConfirmStaff] = useState<StaffRow | null>(null)
  const [qualOpen, setQualOpen] = useState(false)
  const [editingQual, setEditingQual] = useState<StaffQualification | null>(null)
  const [qualForm, setQualForm] = useState<any>(emptyQualification)
  const [deptOpen, setDeptOpen] = useState(false)
  const [editingDept, setEditingDept] = useState<Department | null>(null)
  const [deptForm, setDeptForm] = useState<any>(emptyDepartment)
  const [attendanceDate, setAttendanceDate] = useState(staffAttendance.reduce((m, a) => (a.date > m ? a.date : m), ''))
  const [attendanceDraft, setAttendanceDraft] = useState<Record<string, string>>({})
  const [permissionRole, setPermissionRole] = useState<string>('Registrar')
  const [credentialsInfo, setCredentialsInfo] = useState<CredentialsInfo | null>(null)
  const pendingCredentials = useRef<CredentialsInfo | null>(null)
  const [docGenStudent, setDocGenStudent] = useState<string>('')
  const [docGenType, setDocGenType] = useState<'transcript' | 'enrollment' | 'admission' | 'id-card' | null>(null)

  const deptName = (id?: string) => departments.find(d => d.id === id)?.name || '—'
  const staffName = (id: string, type: 'Teacher' | 'Administrator' | 'Staff') => {
    if (type === 'Teacher') { const t = teachers.find(x => x.id === id); return t ? `${t.firstName} ${t.lastName}` : '—' }
    if (type === 'Staff') { const s = staff.find(x => x.id === id); return s ? s.fullName : '—' }
    return admins.find(x => x.id === id)?.fullName || '—'
  }

  const staffRows: StaffRow[] = useMemo(() => [
    ...teachers.map<StaffRow>(t => ({ id: t.id, collection: 'teachers', type: 'Teacher', badgeId: t.teacherId, name: `${t.firstName} ${t.middleName} ${t.lastName}`, email: t.email, departmentId: t.departmentId, detail: t.specialization, qualification: t.qualification, employmentDate: t.employmentDate, status: t.status })),
    ...admins.map<StaffRow>(a => ({ id: a.id, collection: 'admins', type: 'Administrator', badgeId: a.adminId, name: a.fullName, email: a.email, departmentId: a.departmentId, detail: a.position, qualification: staffQualifications.find(q => q.staffId === a.id)?.degree ? `${staffQualifications.find(q => q.staffId === a.id)?.degree} ${staffQualifications.find(q => q.staffId === a.id)?.field}` : '—', employmentDate: a.employmentDate, status: a.status })),
    ...(staff || []).map<StaffRow>(s => ({ id: s.id, collection: 'staff', type: 'Staff', badgeId: s.staffId, name: s.fullName, email: s.email, detail: s.role, qualification: staffQualifications.find(q => q.staffId === s.id)?.degree ? `${staffQualifications.find(q => q.staffId === s.id)?.degree}` : '—', employmentDate: s.employmentDate, status: s.status })),
  ], [teachers, admins, staff, staffQualifications])

  const latestDateRecords = useMemo(() => staffAttendance.filter(a => a.date === attendanceDate), [staffAttendance, attendanceDate])
  const attendanceRateAll = useMemo(() => {
    if (!staffAttendance.length) return 0
    const favorable = staffAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length
    return percent(favorable, staffAttendance.length)
  }, [staffAttendance])

  const openStaffDialog = (row?: StaffRow, type?: 'Teacher' | 'Administrator' | 'Staff') => {
    const nextType = row ? row.type : (type || 'Teacher')
    setStaffType(nextType)
    setEditingStaff(row || null)
    if (nextType === 'Teacher') {
      const t = row ? teachers.find(x => x.id === row.id) : undefined
      setTeacherForm(t ? { ...emptyTeacher, ...t } : { ...emptyTeacher, departmentId: departments[0]?.id || '' })
    } else if (nextType === 'Administrator') {
      const a = row ? admins.find(x => x.id === row.id) : undefined
      setAdminForm(a ? { ...emptyAdmin, ...a, departmentId: a.departmentId || '' } : { ...emptyAdmin })
    } else {
      const s = row ? staff.find(x => x.id === row.id) : undefined
      setStaffForm(s ? { ...emptyStaff, ...s } : { ...emptyStaff })
    }
    setStaffOpen(true)
  }

  const submitStaff = (e: React.FormEvent) => {
    e.preventDefault()
    if (staffType === 'Teacher') {
      if (!teacherForm.firstName || !teacherForm.lastName || !teacherForm.email || !teacherForm.departmentId) { toast.error('Name, email and department are required.'); return }
      if (editingStaff) {
        update('teachers', editingStaff.id, teacherForm)
        setStaffOpen(false)
        toast.success('Teacher profile updated.')
      } else {
        const tempPassword = generateTempPassword()
        const teacher: Teacher = { ...teacherForm, password: tempPassword, id: uid('tch'), teacherId: `ZTC-T-${1001 + teachers.length}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
        add('teachers', teacher)
        const creds = { type: 'Teacher', id: teacher.teacherId, name: `${teacher.firstName} ${teacher.lastName}`, email: teacher.email, password: tempPassword }
        setStaffOpen(false)
        toast.success(`Teacher ${teacher.firstName} ${teacher.lastName} registered successfully.`)
        setTimeout(() => setCredentialsInfo(creds), 300)
      }
    } else if (staffType === 'Administrator') {
      if (!adminForm.fullName || !adminForm.email || !adminForm.position) { toast.error('Full name, email and position are required.'); return }
      const payload = { ...adminForm, departmentId: adminForm.departmentId || undefined }
      if (editingStaff) {
        update('admins', editingStaff.id, payload)
        setStaffOpen(false)
        toast.success('Administrator profile updated.')
      } else {
        const tempPassword = generateTempPassword()
        const admin: Administrator = { ...payload, password: tempPassword, id: uid('adm'), adminId: `ZTC-A-${1001 + admins.length}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
        add('admins', admin)
        const creds = { type: adminForm.role, id: admin.adminId, name: admin.fullName, email: admin.email, password: tempPassword }
        setStaffOpen(false)
        toast.success(`${adminForm.role} ${admin.fullName} registered successfully.`)
        setTimeout(() => setCredentialsInfo(creds), 300)
      }
    } else {
      if (!staffForm.fullName || !staffForm.email || !staffForm.role) { toast.error('Full name, email and role are required.'); return }
      if (editingStaff) {
        update('staff', editingStaff.id, staffForm)
        setStaffOpen(false)
        toast.success('Staff member profile updated.')
      } else {
        const tempPassword = generateTempPassword()
        const newStaff: any = { ...staffForm, password: tempPassword, id: uid('stf'), staffId: `ZTC-S-${1001 + (staff?.length || 0)}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
        add('staff', newStaff)
        const creds = { type: staffForm.role, id: newStaff.staffId, name: newStaff.fullName, email: newStaff.email, password: tempPassword }
        setStaffOpen(false)
        toast.success(`${staffForm.role} ${newStaff.fullName} registered successfully.`)
        setTimeout(() => setCredentialsInfo(creds), 300)
      }
    }
  }

  const submitQualification = (e: React.FormEvent) => {
    e.preventDefault()
    if (!qualForm.staffId || !qualForm.degree || !qualForm.field) { toast.error('Staff member, degree and field are required.'); return }
    if (editingQual) { update('staffQualifications', editingQual.id, qualForm); toast.success('Qualification updated.') }
    else { add('staffQualifications', { ...qualForm, id: uid('sq'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as StaffQualification); toast.success('Qualification recorded.') }
    setQualOpen(false)
  }

  const submitDepartment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!deptForm.code || !deptForm.name) { toast.error('Department code and name are required.'); return }
    const payload = { ...deptForm, headTeacherId: deptForm.headTeacherId || undefined, status: deptForm.status as Department['status'] }
    if (editingDept) { update('departments', editingDept.id, payload); toast.success('Department updated.') }
    else { add('departments', { ...payload, id: uid('dep'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as Department); toast.success('Department created.') }
    setDeptOpen(false)
  }

  const currentAttendanceStatus = (staffId: string) => attendanceDraft[staffId] || latestDateRecords.find(a => a.staffId === staffId)?.status || 'Present'

  const saveAttendance = () => {
    const staffAll = [...teachers.map(t => ({ id: t.id, type: 'Teacher' as const })), ...admins.map(a => ({ id: a.id, type: 'Administrator' as const }))]
    let saved = 0
    staffAll.forEach(staff => {
      const status = currentAttendanceStatus(staff.id) as StaffAttendanceRecord['status']
      const existing = staffAttendance.find(a => a.date === attendanceDate && a.staffId === staff.id)
      if (existing) { if (existing.status !== status) { update('staffAttendance', existing.id, { status }); saved++ } }
      else { add('staffAttendance', { id: uid('sa'), date: attendanceDate, staffId: staff.id, staffType: staff.type, status, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as StaffAttendanceRecord); saved++ }
    })
    setAttendanceDraft({})
    toast.success(saved ? `Staff attendance saved for ${formatDate(attendanceDate)} (${saved} record(s) updated).` : 'Attendance is already up to date for this date.')
  }

  const effectivePermissions = effectiveAccess(permissionRole, settings.permissions)
  const permissionSelection = new Set(effectivePermissions.filter(p => p !== '*'))
  const togglePermission = (to: string) => {
    const next = new Set(permissionSelection)
    if (next.has(to)) next.delete(to); else next.add(to)
    updateSettings({ permissions: { ...(settings.permissions || {}), [permissionRole]: [...next] } })
    toast.success(`Permissions updated for ${permissionRole}.`)
  }
  const resetPermissions = () => {
    const next = { ...(settings.permissions || {}) }
    delete next[permissionRole]
    updateSettings({ permissions: next })
    toast.success(`${permissionRole} restored to default access.`)
  }

  const generateTranscript = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    if (!student) { toast.error('Student not found.'); return }
    
    const studentGrades = grades.filter(g => g.studentId === studentId)
    const studentExams = examinations.filter(e => studentGrades.some(g => g.examId === e.id))
    
    const gradeRows = studentGrades.map(g => {
      const exam = examinations.find(e => e.id === g.examId)
      const course = courses.find(c => c.id === exam?.courseId)
      const percentage = exam ? Math.round((g.marks / exam.maxMarks) * 100) : 0
      const gradeScale = settings.gradingScale.find(gs => percentage >= gs.min && percentage <= gs.max)
      
      return {
        course: course?.name || '—',
        code: course?.code || '—',
        credits: course?.creditHours || 0,
        exam: exam?.name || '—',
        marks: g.marks,
        max: exam?.maxMarks || 0,
        percentage,
        grade: gradeScale?.grade || '—',
        points: gradeScale?.points || 0
      }
    })
    
    const totalCredits = gradeRows.reduce((sum, r) => sum + r.credits, 0)
    const totalGradePoints = gradeRows.reduce((sum, r) => sum + (r.points * r.credits), 0)
    const gpa = totalCredits > 0 ? (totalGradePoints / totalCredits).toFixed(2) : '0.00'
    
    const win = window.open('', '_blank')
    if (!win) { toast.error('Popup blocked. Please allow popups.'); return }
    
    win.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Academic Transcript - ${student.firstName} ${student.lastName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Arial', sans-serif; padding: 40px; color: #111; }
    .header { text-align: center; border-bottom: 3px solid #1d4ed8; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { font-size: 24px; color: #1d4ed8; margin-bottom: 5px; }
    .header p { font-size: 12px; color: #666; }
    .title { text-align: center; font-size: 20px; font-weight: bold; margin: 30px 0; text-transform: uppercase; letter-spacing: 1px; }
    .student-info { display: grid; grid-template-columns: 150px 1fr; gap: 8px; margin: 20px 0; font-size: 14px; }
    .student-info .label { font-weight: bold; color: #333; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px; }
    th { background: #f3f4f6; padding: 10px; text-align: left; border: 1px solid #ddd; font-weight: 600; }
    td { padding: 8px; border: 1px solid #ddd; }
    .summary { margin-top: 30px; padding: 15px; background: #f9fafb; border: 1px solid #e5e7eb; }
    .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; }
    .summary-item .label { font-size: 12px; color: #666; }
    .summary-item .value { font-size: 18px; font-weight: bold; color: #1d4ed8; }
    .footer { margin-top: 50px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 11px; color: #666; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; margin-top: 60px; }
    .signature { text-align: center; }
    .signature-line { border-top: 1px solid #333; padding-top: 5px; margin-top: 50px; }
    @media print {
      body { padding: 20px; }
      button { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${settings.collegeName}</h1>
    <p>${settings.address}</p>
    <p>Phone: ${settings.phone} | Email: ${settings.email}</p>
  </div>
  
  <div class="title">Official Academic Transcript</div>
  
  <div class="student-info">
    <span class="label">Student Name:</span><span>${student.firstName} ${student.middleName} ${student.lastName}</span>
    <span class="label">Student ID:</span><span>${student.studentId}</span>
    <span class="label">Date of Birth:</span><span>${student.dateOfBirth}</span>
    <span class="label">Department:</span><span>${deptName(student.departmentId)}</span>
    <span class="label">Academic Year:</span><span>${student.academicYear}</span>
    <span class="label">Semester:</span><span>${student.semester}</span>
    <span class="label">Enrollment Date:</span><span>${student.enrollmentDate}</span>
    <span class="label">Issue Date:</span><span>${new Date().toLocaleDateString()}</span>
  </div>
  
  <table>
    <thead>
      <tr>
        <th>Course Code</th>
        <th>Course Name</th>
        <th>Credits</th>
        <th>Examination</th>
        <th>Marks</th>
        <th>Percentage</th>
        <th>Grade</th>
        <th>Points</th>
      </tr>
    </thead>
    <tbody>
      ${gradeRows.map(r => `
        <tr>
          <td>${r.code}</td>
          <td>${r.course}</td>
          <td>${r.credits}</td>
          <td>${r.exam}</td>
          <td>${r.marks}/${r.max}</td>
          <td>${r.percentage}%</td>
          <td><strong>${r.grade}</strong></td>
          <td>${r.points.toFixed(2)}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
  
  <div class="summary">
    <div class="summary-grid">
      <div class="summary-item">
        <div class="label">Total Credits</div>
        <div class="value">${totalCredits}</div>
      </div>
      <div class="summary-item">
        <div class="label">Total Grade Points</div>
        <div class="value">${totalGradePoints.toFixed(2)}</div>
      </div>
      <div class="summary-item">
        <div class="label">Cumulative GPA</div>
        <div class="value">${gpa}</div>
      </div>
    </div>
  </div>
  
  <div class="signatures">
    <div class="signature">
      <div class="signature-line">Registrar's Signature</div>
    </div>
    <div class="signature">
      <div class="signature-line">Institution Seal</div>
    </div>
  </div>
  
  <div class="footer">
    <p>This is an official transcript issued by ${settings.collegeName}. Any alteration or forgery is punishable by law.</p>
    <p>Generated on ${new Date().toLocaleString()}</p>
  </div>
  
  <div style="text-align: center; margin-top: 30px;">
    <button onclick="window.print()" style="background: #1d4ed8; color: white; border: none; padding: 12px 24px; font-size: 14px; cursor: pointer; border-radius: 6px;">Print Transcript</button>
    <button onclick="window.close()" style="background: #6b7280; color: white; border: none; padding: 12px 24px; font-size: 14px; cursor: pointer; border-radius: 6px; margin-left: 10px;">Close</button>
  </div>
</body>
</html>
    `)
    win.document.close()
    toast.success('Transcript generated successfully!')
  }

  const generateEnrollmentCertificate = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    if (!student) { toast.error('Student not found.'); return }
    
    const studentEnrollments = enrollments.filter(e => e.studentId === studentId && e.status === 'Active')
    const enrolledCourses = courses.filter(c => studentEnrollments.some(e => e.courseId === c.id))
    
    const win = window.open('', '_blank')
    if (!win) { toast.error('Popup blocked.'); return }
    
    win.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Enrollment Certificate - ${student.firstName} ${student.lastName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Georgia', serif; padding: 60px; color: #111; }
    .letterhead { text-align: center; margin-bottom: 40px; }
    .letterhead h1 { font-size: 28px; color: #1d4ed8; margin-bottom: 10px; }
    .letterhead p { font-size: 13px; color: #666; line-height: 1.6; }
    .title { text-align: center; font-size: 22px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; margin: 40px 0; border-top: 2px solid #1d4ed8; border-bottom: 2px solid #1d4ed8; padding: 15px 0; }
    .content { font-size: 15px; line-height: 1.8; text-align: justify; margin: 30px 0; }
    .content p { margin-bottom: 20px; }
    .highlight { font-weight: bold; color: #1d4ed8; }
    .courses { margin: 20px 0; padding: 15px; background: #f9fafb; border-left: 4px solid #1d4ed8; }
    .courses ul { list-style: none; padding: 0; }
    .courses li { padding: 5px 0; }
    .signature-section { margin-top: 80px; display: grid; grid-template-columns: 1fr 1fr; gap: 60px; }
    .signature { text-align: center; }
    .signature-line { border-top: 2px solid #333; padding-top: 8px; margin-top: 60px; font-size: 14px; }
    .seal { text-align: center; margin-top: 40px; padding: 20px; border: 3px solid #1d4ed8; display: inline-block; font-weight: bold; color: #1d4ed8; }
    @media print { button { display: none; } body { padding: 40px; } }
  </style>
</head>
<body>
  <div class="letterhead">
    <h1>${settings.collegeName}</h1>
    <p>${settings.address}</p>
    <p>Phone: ${settings.phone} | Email: ${settings.email} | Website: ${settings.website}</p>
  </div>
  
  <div class="title">Certificate of Enrollment</div>
  
  <div class="content">
    <p style="text-align: right; color: #666;">Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
    
    <p style="margin-top: 40px;">TO WHOM IT MAY CONCERN</p>
    
    <p>
      This is to certify that <span class="highlight">${student.firstName} ${student.middleName} ${student.lastName}</span>, 
      bearing Student ID <span class="highlight">${student.studentId}</span>, is currently enrolled as a 
      <span class="highlight">${student.status}</span> student at ${settings.collegeName} for the 
      <span class="highlight">${settings.academicYear}</span> academic year, <span class="highlight">${settings.semester}</span>.
    </p>
    
    <p>
      The student is registered in the <span class="highlight">${deptName(student.departmentId)}</span> department 
      and is pursuing the following courses during the current semester:
    </p>
    
    <div class="courses">
      <ul>
        ${enrolledCourses.length > 0 ? enrolledCourses.map(c => `
          <li><strong>${c.code}</strong> - ${c.name} (${c.creditHours} credits)</li>
        `).join('') : '<li>No active course enrollments on record.</li>'}
      </ul>
    </div>
    
    <p>
      The student's enrollment commenced on <span class="highlight">${new Date(student.enrollmentDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span> 
      and is in good academic standing as of the date of this certificate.
    </p>
    
    <p>
      This certificate is issued upon the student's request for official purposes and is valid as of the date mentioned above.
    </p>
  </div>
  
  <div class="signature-section">
    <div class="signature">
      <div class="signature-line">
        Registrar's Signature<br>
        ${settings.collegeName}
      </div>
    </div>
    <div class="signature">
      <div style="margin-top: 40px;">
        <div class="seal">OFFICIAL SEAL</div>
      </div>
    </div>
  </div>
  
  <div style="text-align: center; margin-top: 60px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 11px; color: #666;">
    <p>This is a computer-generated certificate issued by the Registrar's Office.</p>
    <p>For verification, please contact: ${settings.email} | ${settings.phone}</p>
  </div>
  
  <div style="text-align: center; margin-top: 30px;">
    <button onclick="window.print()" style="background: #1d4ed8; color: white; border: none; padding: 12px 24px; font-size: 14px; cursor: pointer; border-radius: 6px;">Print Certificate</button>
    <button onclick="window.close()" style="background: #6b7280; color: white; border: none; padding: 12px 24px; font-size: 14px; cursor: pointer; border-radius: 6px; margin-left: 10px;">Close</button>
  </div>
</body>
</html>
    `)
    win.document.close()
    toast.success('Enrollment certificate generated!')
  }

  const generateAdmissionLetter = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    if (!student) { toast.error('Student not found.'); return }
    
    const program = programs.find(p => p.id === student.programId)
    
    const win = window.open('', '_blank')
    if (!win) { toast.error('Popup blocked.'); return }
    
    win.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Admission Letter - ${student.firstName} ${student.lastName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Georgia', serif; padding: 60px; color: #111; }
    .letterhead { text-align: center; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 3px solid #1d4ed8; }
    .letterhead h1 { font-size: 28px; color: #1d4ed8; margin-bottom: 10px; }
    .letterhead p { font-size: 13px; color: #666; line-height: 1.6; }
    .ref { text-align: right; font-size: 13px; color: #666; margin: 20px 0; }
    .address { margin: 30px 0; font-size: 14px; }
    .content { font-size: 15px; line-height: 1.8; text-align: justify; }
    .content p { margin-bottom: 20px; }
    .highlight { font-weight: bold; color: #1d4ed8; }
    .congrats { text-align: center; font-size: 20px; font-weight: bold; color: #059669; margin: 30px 0; padding: 20px; background: #d1fae5; border-radius: 8px; }
    .details { margin: 30px 0; padding: 20px; background: #f9fafb; border-left: 4px solid #1d4ed8; }
    .details-grid { display: grid; grid-template-columns: 180px 1fr; gap: 10px; font-size: 14px; }
    .details-grid .label { font-weight: bold; color: #333; }
    .signature-section { margin-top: 60px; }
    .signature-line { border-top: 2px solid #333; padding-top: 8px; margin-top: 60px; font-size: 14px; width: 250px; }
    @media print { button { display: none; } body { padding: 40px; } }
  </style>
</head>
<body>
  <div class="letterhead">
    <h1>${settings.collegeName}</h1>
    <p>${settings.address}</p>
    <p>Phone: ${settings.phone} | Email: ${settings.email} | Website: ${settings.website}</p>
  </div>
  
  <div class="ref">
    Ref: ADM/${new Date().getFullYear()}/${student.studentId}<br>
    Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
  </div>
  
  <div class="address">
    <strong>${student.firstName} ${student.middleName} ${student.lastName}</strong><br>
    ${student.address}<br>
    Email: ${student.email}<br>
    Phone: ${student.phone}
  </div>
  
  <div style="margin: 30px 0; font-weight: bold; font-size: 16px;">
    Subject: Letter of Admission for Academic Year ${settings.academicYear}
  </div>
  
  <div class="content">
    <p>Dear ${student.firstName} ${student.lastName},</p>
    
    <div class="congrats">
      🎓 CONGRATULATIONS! 🎓<br>
      <span style="font-size: 16px; font-weight: normal; color: #333; margin-top: 10px; display: block;">You have been admitted to ${settings.collegeName}</span>
    </div>
    
    <p>
      We are pleased to inform you that you have been <span class="highlight">admitted</span> to 
      <span class="highlight">${settings.collegeName}</span> for the <span class="highlight">${settings.academicYear}</span> academic year.
    </p>
    
    <div class="details">
      <div class="details-grid">
        <span class="label">Student ID:</span><span>${student.studentId}</span>
        <span class="label">Program:</span><span>${program?.name || 'General Studies'}</span>
        <span class="label">Department:</span><span>${deptName(student.departmentId)}</span>
        <span class="label">Academic Year:</span><span>${student.academicYear}</span>
        <span class="label">Semester:</span><span>${student.semester}</span>
        <span class="label">Start Date:</span><span>${student.enrollmentDate}</span>
      </div>
    </div>
    
    <p>
      Your admission is subject to the following conditions:
    </p>
    
    <ul style="margin-left: 30px; margin-bottom: 20px; line-height: 1.8;">
      <li>Payment of tuition fees before the commencement of classes</li>
      <li>Submission of all required original documents for verification</li>
      <li>Compliance with the institution's rules and regulations</li>
      <li>Medical fitness certificate (if required by the program)</li>
    </ul>
    
    <p>
      Please report to the Registrar's Office on or before <span class="highlight">${new Date(student.enrollmentDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span> 
      to complete your registration formalities.
    </p>
    
    <p>
      We look forward to welcoming you to our institution and wish you success in your academic journey.
    </p>
    
    <p style="margin-top: 30px;">Yours sincerely,</p>
  </div>
  
  <div class="signature-section">
    <div class="signature-line">
      Admissions Office<br>
      ${settings.collegeName}
    </div>
  </div>
  
  <div style="margin-top: 50px; padding: 20px; background: #fef3c7; border-left: 4px solid #f59e0b; font-size: 13px;">
    <strong>Important:</strong> This letter must be presented during registration along with original documents. 
    For any queries, please contact our admissions office at ${settings.email} or ${settings.phone}.
  </div>
  
  <div style="text-align: center; margin-top: 30px;">
    <button onclick="window.print()" style="background: #1d4ed8; color: white; border: none; padding: 12px 24px; font-size: 14px; cursor: pointer; border-radius: 6px;">Print Letter</button>
    <button onclick="window.close()" style="background: #6b7280; color: white; border: none; padding: 12px 24px; font-size: 14px; cursor: pointer; border-radius: 6px; margin-left: 10px;">Close</button>
  </div>
</body>
</html>
    `)
    win.document.close()
    toast.success('Admission letter generated!')
  }

  const generateStudentIDCard = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    if (!student) { toast.error('Student not found.'); return }
    
    const win = window.open('', '_blank')
    if (!win) { toast.error('Popup blocked.'); return }
    
    win.document.write(`
<!DOCTYPE html>
<html>
<head>
  <title>Student ID Card - ${student.firstName} ${student.lastName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Arial', sans-serif; padding: 40px; background: #f3f4f6; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
    .id-card { width: 350px; height: 220px; background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%); border-radius: 15px; padding: 20px; color: white; position: relative; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
    .id-header { text-align: center; border-bottom: 2px solid rgba(255,255,255,0.3); padding-bottom: 10px; margin-bottom: 15px; }
    .id-header h1 { font-size: 16px; font-weight: bold; margin-bottom: 2px; }
    .id-header p { font-size: 10px; opacity: 0.9; }
    .id-content { display: grid; grid-template-columns: 80px 1fr; gap: 15px; }
    .photo-placeholder { width: 80px; height: 100px; background: white; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #1d4ed8; font-size: 36px; font-weight: bold; }
    .info { font-size: 12px; }
    .info-row { margin-bottom: 6px; }
    .info-row .label { font-size: 9px; opacity: 0.8; text-transform: uppercase; letter-spacing: 0.5px; }
    .info-row .value { font-weight: bold; font-size: 13px; }
    .id-number { position: absolute; bottom: 15px; right: 20px; font-size: 14px; font-weight: bold; background: rgba(255,255,255,0.2); padding: 5px 12px; border-radius: 20px; }
    @media print { body { background: white; padding: 0; } .id-card { box-shadow: none; margin: 20px; } button { display: none; } }
  </style>
</head>
<body>
  <div class="id-card">
    <div class="id-header">
      <h1>${settings.logoText || 'ZTC'}</h1>
      <p>${settings.collegeName}</p>
    </div>
    <div class="id-content">
      <div class="photo-placeholder">
        ${student.firstName.charAt(0)}${student.lastName.charAt(0)}
      </div>
      <div class="info">
        <div class="info-row">
          <div class="label">Student Name</div>
          <div class="value">${student.firstName} ${student.lastName}</div>
        </div>
        <div class="info-row">
          <div class="label">Department</div>
          <div class="value">${deptName(student.departmentId)}</div>
        </div>
        <div class="info-row">
          <div class="label">Academic Year</div>
          <div class="value">${student.academicYear}</div>
        </div>
        <div class="info-row">
          <div class="label">Valid Until</div>
          <div class="value">${new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</div>
        </div>
      </div>
    </div>
    <div class="id-number">${student.studentId}</div>
  </div>
  
  <div style="position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); display: flex; gap: 10px;">
    <button onclick="window.print()" style="background: #1d4ed8; color: white; border: none; padding: 12px 24px; font-size: 14px; cursor: pointer; border-radius: 6px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">Print ID Card</button>
    <button onclick="window.close()" style="background: #6b7280; color: white; border: none; padding: 12px 24px; font-size: 14px; cursor: pointer; border-radius: 6px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">Close</button>
  </div>
</body>
</html>
    `)
    win.document.close()
    toast.success('Student ID card generated!')
  }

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

  const staffReportRows = staffRows.map(s => ({
    Staff_Type: s.type, Staff_ID: s.badgeId, Full_Name: s.name, Email: s.email, Department: deptName(s.departmentId),
    Position_or_Specialization: s.detail, Qualification: s.qualification, Employment_Date: s.employmentDate, Status: s.status,
  }))
  const attendanceReportRows = [
    ...teachers.map(t => ({ Staff_Type: 'Teacher', Staff_ID: t.teacherId, Full_Name: `${t.firstName} ${t.lastName}`, ...attendanceStatsFor(t.id) })),
    ...admins.map(a => ({ Staff_Type: 'Administrator', Staff_ID: a.adminId, Full_Name: a.fullName, ...attendanceStatsFor(a.id) })),
  ]
  function attendanceStatsFor(staffId: string) {
    const records = staffAttendance.filter(a => a.staffId === staffId)
    const present = records.filter(a => a.status === 'Present').length
    const late = records.filter(a => a.status === 'Late').length
    const absent = records.filter(a => a.status === 'Absent').length
    const leave = records.filter(a => a.status === 'Leave').length
    return { Sessions: records.length, Present: present, Late: late, Absent: absent, Leave: leave, Attendance_Rate_Percent: percent(present + late, records.length) }
  }
  const departmentReportRows = departments.map(d => ({
    Department: d.name, Code: d.code, Teachers: teachers.filter(t => t.departmentId === d.id).length,
    Administrators: admins.filter(a => a.departmentId === d.id).length,
    Students: students.filter(s => s.departmentId === d.id).length,
    Head: staffName(d.headTeacherId || '', 'Teacher'), Status: d.status,
  }))

  const staffColumns = [
    { key: 'name', header: 'Staff Member', render: (s: StaffRow) => <div><p className="font-medium">{s.name}</p><p className="text-xs text-muted-foreground">{s.badgeId} · {s.email}</p></div> },
    { key: 'type', header: 'Type', render: (s: StaffRow) => <Badge variant={s.type === 'Teacher' ? 'info' : 'muted'}>{s.type}</Badge> },
    { key: 'department', header: 'Department', render: (s: StaffRow) => deptName(s.departmentId) },
    { key: 'detail', header: 'Position / Specialization', render: (s: StaffRow) => <span className="block max-w-[200px] truncate">{s.detail || '—'}</span> },
    { key: 'qualification', header: 'Qualification', render: (s: StaffRow) => <span className="block max-w-[180px] truncate">{s.qualification || '—'}</span> },
    { key: 'employmentDate', header: 'Employed Since', render: (s: StaffRow) => formatDate(s.employmentDate) },
    { key: 'status', header: 'Status', render: (s: StaffRow) => <Badge variant={statusVariant(s.status)}>{s.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (s: StaffRow) => (
      <div className="flex gap-1">
        <button onClick={() => navigate(s.type === 'Teacher' ? `/teachers/${s.id}` : '/administrators')} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Open profile"><FileText size={16} /></button>
        <button onClick={() => openStaffDialog(s)} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Edit"><Pencil size={16} /></button>
        <button onClick={() => setConfirmStaff(s)} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600" title="Delete"><Trash2 size={16} /></button>
      </div>
    )},
  ]

  const qualificationColumns = [
    { key: 'staff', header: 'Staff Member', render: (q: StaffQualification) => <div><p className="font-medium">{staffName(q.staffId, q.staffType)}</p><p className="text-xs text-muted-foreground">{q.staffType}</p></div> },
    { key: 'degree', header: 'Qualification', render: (q: StaffQualification) => <div><p className="font-medium">{q.degree} · {q.field}</p><p className="text-xs text-muted-foreground">{q.institution} · {q.completionYear}</p></div> },
    { key: 'actions', header: 'Actions', render: (q: StaffQualification) => (
      <div className="flex gap-1">
        <button onClick={() => { setEditingQual(q); setQualForm({ ...emptyQualification, ...q }); setQualOpen(true) }} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil size={16} /></button>
        <button onClick={() => { remove('staffQualifications', q.id); toast.success('Qualification deleted.') }} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
      </div>
    )},
  ]

  const tabs = ['overview', 'staff', 'qualifications', 'attendance', 'departments', 'reports'] as const
  const tabLabels: Record<string, string> = { overview: 'Overview', staff: 'Staff Directory', qualifications: 'Qualifications', attendance: 'Staff Attendance', departments: 'Staff Departments', reports: 'Staff Reports' }

  const attendanceStaffRows = [
    ...teachers.map(t => ({ key: t.id, type: 'Teacher' as const, badge: t.teacherId, name: `${t.firstName} ${t.lastName}` })),
    ...admins.map(a => ({ key: a.id, type: 'Administrator' as const, badge: a.adminId, name: a.fullName })),
    ...(staff || []).map(s => ({ key: s.id, type: 'Staff' as const, badge: s.staffId, name: s.fullName })),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="HR & Institution Administration"
        description="Register teachers and staff, manage employment profiles and qualifications, staff attendance, departments, permissions, and staff reports."
        breadcrumbs={[{ label: 'Home' }, { label: 'HR & Staff' }]}
        action={
          tab === 'staff' ? <>
            <Button variant="outline" onClick={() => openStaffDialog(undefined, 'Administrator')}><Plus size={16} />Register Administrator</Button>
            <Button variant="outline" onClick={() => openStaffDialog(undefined, 'Teacher')}><Plus size={16} />Register Teacher</Button>
            <Button onClick={() => openStaffDialog(undefined, 'Staff')}><Plus size={16} />Register Staff</Button>
          </> :
          tab === 'qualifications' ? <Button onClick={() => { setEditingQual(null); setQualForm({ ...emptyQualification, staffId: teachers[0]?.id || '' }); setQualOpen(true) }}><Plus size={16} />Add Qualification</Button> :
          tab === 'departments' ? <Button onClick={() => { setEditingDept(null); setDeptForm(emptyDepartment); setDeptOpen(true) }}><Plus size={16} />Add Department</Button> :
          tab === 'attendance' ? <Button onClick={saveAttendance}>Save Attendance</Button> :
          tab === 'overview' ? <Button variant="outline" onClick={() => navigate('/settings')}>Institution Settings</Button> :
          undefined
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {tabs.map(key => (
          <button key={key} onClick={() => setTab(key as any)} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>{tabLabels[key]}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard title="Teachers" value={teachers.length} icon={GraduationCap} tone="blue" />
            <StatCard title="Administrative Staff" value={admins.length} icon={Shield} tone="violet" />
            <StatCard title="Departments" value={departments.length} icon={Building2} tone="blue" />
            <StatCard title="Qualifications Recorded" value={staffQualifications.length} icon={Award} tone="green" />
            <StatCard title="Staff Attendance Rate" value={`${attendanceRateAll}%`} icon={CalendarCheck} tone={attendanceRateAll >= 90 ? 'green' : 'amber'} />
          </div>
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Institution Management Shortcuts</CardTitle><CardDescription>Modules configured by the institution administrator.</CardDescription></CardHeader>
              <CardContent className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => navigate('/students')}>Students</Button>
                <Button variant="outline" onClick={() => navigate('/teachers')}>Teachers</Button>
                <Button variant="outline" onClick={() => navigate('/departments')}>Departments & Grades</Button>
                <Button variant="outline" onClick={() => navigate('/classrooms')}>Classes & Classrooms</Button>
                <Button variant="outline" onClick={() => navigate('/finance')}>Financial Settings & Fees</Button>
                <Button variant="outline" onClick={() => navigate('/')}>Institutional Reports</Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Staff on Leave / Inactive</CardTitle><CardDescription>Employment status requiring HR attention.</CardDescription></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {[...teachers.map(t => ({ name: `${t.firstName} ${t.lastName}`, status: t.status, dept: deptName(t.departmentId) })), ...admins.map(a => ({ name: a.fullName, status: a.status, dept: deptName(a.departmentId) }))]
                  .filter(s => s.status !== 'Active').map(s => <div key={s.name} className="flex items-center justify-between border-b border-border/60 pb-2"><div><p className="font-medium">{s.name}</p><p className="text-xs text-muted-foreground">{s.dept}</p></div><Badge variant="warning">{s.status}</Badge></div>)}
                {teachers.every(t => t.status === 'Active') && admins.every(a => a.status === 'Active') && <p className="py-6 text-center text-muted-foreground">All staff are active.</p>}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === 'staff' && (
        <DataTable data={staffRows} columns={staffColumns} searchPlaceholder="Search staff..." searchKeys={['name', 'badgeId', 'email', 'detail', 'status']} />
      )}

      {tab === 'qualifications' && (
        <DataTable data={staffQualifications} columns={qualificationColumns} searchPlaceholder="Search qualifications..." searchKeys={['degree', 'field', 'institution', 'completionYear']} />
      )}

      {tab === 'attendance' && (
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Staff Attendance</CardTitle><CardDescription>Mark teacher and staff attendance for a chosen date, then save all records at once.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="w-72"><Label>Date</Label><Input type="date" value={attendanceDate} onChange={e => { setAttendanceDate(e.target.value); setAttendanceDraft({}) }} /></div>
              <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {attendanceStaffRows.map(s => (
                  <div key={s.key} className="rounded-lg border border-border p-3">
                    <p className="text-sm font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.badge} · {s.type}</p>
                    <Select className="mt-2" value={currentAttendanceStatus(s.key)} onChange={e => setAttendanceDraft({ ...attendanceDraft, [s.key]: e.target.value })}>
                      <option>Present</option><option>Late</option><option>Absent</option><option>Leave</option>
                    </Select>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recent Records</CardTitle><CardDescription>Latest saved staff attendance entries.</CardDescription></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {staffAttendance.slice(-8).reverse().map(a => (
                <div key={a.id} className="flex items-center justify-between border-b border-border/60 pb-2">
                  <div><p className="font-medium">{staffName(a.staffId, a.staffType)}</p><p className="text-xs text-muted-foreground">{formatDate(a.date)}</p></div>
                  <Badge variant={statusVariant(a.status)}>{a.status}</Badge>
                </div>
              ))}
              {staffAttendance.length === 0 && <p className="py-6 text-center text-muted-foreground">No staff attendance recorded yet.</p>}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'departments' && (
        <Card>
          <CardHeader><CardTitle>Staff Departments</CardTitle><CardDescription>Academic and administrative departments with staffing counts.</CardDescription></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">Department</th><th className="py-2 pr-4">Head</th><th className="py-2 pr-4">Teachers</th><th className="py-2 pr-4">Staff</th><th className="py-2 pr-4">Status</th><th className="py-2">Actions</th></tr></thead>
                <tbody>
                  {departments.map(d => (
                    <tr key={d.id} className="border-b border-border/60">
                      <td className="py-2.5 pr-4 font-medium">{d.code}</td>
                      <td className="py-2.5 pr-4">{d.name}</td>
                      <td className="py-2.5 pr-4">{d.headTeacherId ? staffName(d.headTeacherId, 'Teacher') : '—'}</td>
                      <td className="py-2.5 pr-4">{teachers.filter(t => t.departmentId === d.id).length}</td>
                      <td className="py-2.5 pr-4">{admins.filter(a => a.departmentId === d.id).length}</td>
                      <td className="py-2.5 pr-4"><Badge variant={statusVariant(d.status)}>{d.status}</Badge></td>
                      <td className="py-2.5">
                        <div className="flex gap-1">
                          <button onClick={() => { setEditingDept(d); setDeptForm({ ...emptyDepartment, ...d, headTeacherId: d.headTeacherId || '' }); setDeptOpen(true) }} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil size={16} /></button>
                          <button onClick={() => { remove('departments', d.id); toast.success('Department deleted.') }} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'permissions' && (
        <Card>
          <CardHeader><CardTitle>Staff Permissions</CardTitle><CardDescription>Configure module access per staff role. Changes apply immediately to the sidebar and route protection.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-72"><Label>Staff Role</Label>
                <Select value={permissionRole} onChange={e => setPermissionRole(e.target.value)}>
                  {MANAGED_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </Select>
              </div>
              <Button variant="outline" onClick={resetPermissions}>Restore Default Access</Button>
            </div>
            {permissionRole === 'Super Administrator' ? (
              <p className="text-sm text-muted-foreground">The Super Administrator role always has full access to every module and cannot be restricted.</p>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">{settings.permissions?.[permissionRole] ? 'Access customized for this role.' : 'Using default access. Ticking or unticking a module saves an override for this role.'}</p>
                <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                  {MODULES.map(m => (
                    <label key={m.to} className="flex items-center gap-3 rounded-lg border border-border p-3 text-sm">
                      <input type="checkbox" checked={permissionSelection.has(m.to)} onChange={() => togglePermission(m.to)} />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-border bg-muted/40 text-left text-muted-foreground"><th className="px-3 py-2">Role</th><th className="px-3 py-2">Default Modules</th></tr></thead>
                <tbody>
                  {MANAGED_ROLES.map(r => <tr key={r} className="border-b border-border/60"><td className="px-3 py-2 font-medium">{r}</td><td className="px-3 py-2 text-muted-foreground">{DEFAULT_ROLE_ACCESS[r]?.length === 1 && DEFAULT_ROLE_ACCESS[r][0] === '*' ? 'All modules' : MODULES.filter(m => (DEFAULT_ROLE_ACCESS[r] || []).includes(m.to)).map(m => m.label).join(', ')}</td></tr>)}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'institution' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Institution Profile & Contact</CardTitle>
              <CardDescription>Basic institution information displayed across the system.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                <div className="sm:col-span-2"><Label>Institution Name</Label><Input value={settings.collegeName} onChange={e => updateSettings({ collegeName: e.target.value })} /></div>
                <div><Label>Logo Text / Abbreviation</Label><Input value={settings.logoText} onChange={e => updateSettings({ logoText: e.target.value })} placeholder="ZTC" /></div>
                <div><Label>Phone Number</Label><Input value={settings.phone} onChange={e => updateSettings({ phone: e.target.value })} /></div>
                <div className="sm:col-span-2"><Label>Physical Address</Label><Input value={settings.address} onChange={e => updateSettings({ address: e.target.value })} /></div>
                <div><Label>Email Address</Label><Input type="email" value={settings.email} onChange={e => updateSettings({ email: e.target.value })} /></div>
                <div><Label>Website URL</Label><Input value={settings.website} onChange={e => updateSettings({ website: e.target.value })} /></div>
              </div>
              <Button onClick={() => toast.success('Institution profile saved.')}>Save Profile</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Academic Calendar & Policies</CardTitle>
              <CardDescription>Configure academic year, semester, and institutional policies.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                <div><Label>Academic Year</Label><Select value={settings.academicYear} onChange={e => updateSettings({ academicYear: e.target.value })}><option>2026/2027</option><option>2025/2026</option><option>2027/2028</option><option>2024/2025</option></Select></div>
                <div><Label>Current Semester</Label><Select value={settings.semester} onChange={e => updateSettings({ semester: e.target.value })}><option>Semester I</option><option>Semester II</option><option>Summer</option></Select></div>
              </div>
              <div className="rounded-lg bg-muted/40 p-4 space-y-3">
                <p className="text-sm font-medium">Attendance Policies</p>
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                  <div><Label>Late Threshold (minutes)</Label><Input type="number" value={settings.attendanceRules.lateThresholdMinutes} onChange={e => updateSettings({ attendanceRules: { ...settings.attendanceRules, lateThresholdMinutes: Number(e.target.value) } })} /></div>
                  <div><Label>Minimum Attendance (%)</Label><Input type="number" value={settings.attendanceRules.minimumAttendancePercent} onChange={e => updateSettings({ attendanceRules: { ...settings.attendanceRules, minimumAttendancePercent: Number(e.target.value) } })} /></div>
                </div>
              </div>
              <div className="rounded-lg bg-muted/40 p-4 space-y-3">
                <p className="text-sm font-medium">Financial Policies</p>
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                  <div><Label>Currency Code</Label><Input value={settings.finance?.currency || 'ETB'} onChange={e => updateSettings({ finance: { penaltyPerDay: settings.finance?.penaltyPerDay || 10, currency: e.target.value } })} /></div>
                  <div><Label>Late Payment Penalty (per day)</Label><Input type="number" value={settings.finance?.penaltyPerDay || 10} onChange={e => updateSettings({ finance: { currency: settings.finance?.currency || 'ETB', penaltyPerDay: Number(e.target.value) } })} /></div>
                </div>
              </div>
              <Button onClick={() => toast.success('Academic settings saved.')}>Save Settings</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Grading System Configuration</CardTitle>
              <CardDescription>Define the institution's grading scale used for all examinations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-border">
                  <thead className="bg-muted/40">
                    <tr className="border-b border-border">
                      <th className="text-left px-3 py-2 text-muted-foreground">Grade</th>
                      <th className="text-left px-3 py-2 text-muted-foreground">Min %</th>
                      <th className="text-left px-3 py-2 text-muted-foreground">Max %</th>
                      <th className="text-left px-3 py-2 text-muted-foreground">Grade Points</th>
                      <th className="px-3 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {settings.gradingScale.map((g, i) => (
                      <tr key={i} className="border-b border-border/60">
                        <td className="px-3 py-2"><Input value={g.grade} className="h-8 w-16" onChange={e => updateSettings({ gradingScale: settings.gradingScale.map((x, xi) => xi === i ? { ...x, grade: e.target.value } : x) })} /></td>
                        <td className="px-3 py-2"><Input type="number" value={g.min} className="h-8 w-16" onChange={e => updateSettings({ gradingScale: settings.gradingScale.map((x, xi) => xi === i ? { ...x, min: Number(e.target.value) } : x) })} /></td>
                        <td className="px-3 py-2"><Input type="number" value={g.max} className="h-8 w-16" onChange={e => updateSettings({ gradingScale: settings.gradingScale.map((x, xi) => xi === i ? { ...x, max: Number(e.target.value) } : x) })} /></td>
                        <td className="px-3 py-2"><Input type="number" step="0.25" value={g.points} className="h-8 w-20" onChange={e => updateSettings({ gradingScale: settings.gradingScale.map((x, xi) => xi === i ? { ...x, points: Number(e.target.value) } : x) })} /></td>
                        <td className="px-3 py-2"><Button size="sm" variant="outline" onClick={() => updateSettings({ gradingScale: settings.gradingScale.filter((_, xi) => xi !== i) })}>Remove</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button variant="outline" onClick={() => updateSettings({ gradingScale: [...settings.gradingScale, { grade: '', min: 0, max: 0, points: 0 }] })}>Add Grade Level</Button>
              <Button onClick={() => toast.success('Grading scale saved.')}>Save Grading Scale</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Branches & Campuses</CardTitle>
              <CardDescription>Manage institutional branches (use Departments tab to create branch/campus units).</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Branches and campuses can be represented as departments. Create a department named "Main Campus", "Branch A", etc., and assign staff and students accordingly.
              </p>
              <Button variant="outline" onClick={() => setTab('departments')}>Go to Departments</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Working Days & Holidays</CardTitle>
              <CardDescription>Configure institutional calendar (future enhancement).</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">Holiday configuration will be added in a future update. Currently, the system operates on a Monday-Saturday schedule as defined in timetables.</p>
              <div className="rounded-lg border border-border p-3 text-sm">
                <p className="font-medium mb-2">Default Working Days:</p>
                <div className="flex gap-2 flex-wrap">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                    <span key={day} className="px-3 py-1 bg-primary/10 text-primary rounded-md">{day}</span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'documents' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Document Management System</CardTitle>
              <CardDescription>Centralized document storage and certificate generation for students and staff.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                <Button variant="outline" className="h-24 flex-col" onClick={() => navigate('/registrar')}>
                  <FileText size={24} className="mb-2" />
                  <span className="font-medium">Student Documents</span>
                  <span className="text-xs text-muted-foreground">Transcripts, certificates, records</span>
                </Button>
                <Button variant="outline" className="h-24 flex-col" onClick={() => setTab('qualifications')}>
                  <Award size={24} className="mb-2" />
                  <span className="font-medium">Staff Certificates</span>
                  <span className="text-xs text-muted-foreground">Qualifications, degrees</span>
                </Button>
                <Button variant="outline" className="h-24 flex-col" onClick={() => navigate('/students')}>
                  <UserCheck size={24} className="mb-2" />
                  <span className="font-medium">Student ID Cards</span>
                  <span className="text-xs text-muted-foreground">Generate and print IDs</span>
                </Button>
                <Button variant="outline" className="h-24 flex-col" onClick={() => navigate('/registrar')}>
                  <FileCheck2 size={24} className="mb-2" />
                  <span className="font-medium">Admission Letters</span>
                  <span className="text-xs text-muted-foreground">Acceptance documents</span>
                </Button>
                <Button variant="outline" className="h-24 flex-col" onClick={() => navigate('/finance')}>
                  <ClipboardCheck size={24} className="mb-2" />
                  <span className="font-medium">Payment Receipts</span>
                  <span className="text-xs text-muted-foreground">Fee payment records</span>
                </Button>
                <Button variant="outline" className="h-24 flex-col" onClick={() => navigate('/registrar')}>
                  <FileSpreadsheet size={24} className="mb-2" />
                  <span className="font-medium">Enrollment Certificates</span>
                  <span className="text-xs text-muted-foreground">Proof of enrollment</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generate Institutional Documents</CardTitle>
              <CardDescription>Create official letters, certificates, and transcripts for students and staff.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">Student Transcripts</p>
                    <p className="text-xs text-muted-foreground mt-1">Generate official academic transcripts with grades and credits.</p>
                  </div>
                  <Button size="sm" onClick={() => setDocGenType('transcript')}>Generate</Button>
                </div>
              </div>
              <div className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">Enrollment Certificates</p>
                    <p className="text-xs text-muted-foreground mt-1">Proof of enrollment for currently registered students.</p>
                  </div>
                  <Button size="sm" onClick={() => setDocGenType('enrollment')}>Generate</Button>
                </div>
              </div>
              <div className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">Admission Letters</p>
                    <p className="text-xs text-muted-foreground mt-1">Official acceptance letters for newly admitted students.</p>
                  </div>
                  <Button size="sm" onClick={() => setDocGenType('admission')}>Generate</Button>
                </div>
              </div>
              <div className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">Student ID Cards</p>
                    <p className="text-xs text-muted-foreground mt-1">Generate and print student identification cards.</p>
                  </div>
                  <Button size="sm" onClick={() => setDocGenType('id-card')}>Generate</Button>
                </div>
              </div>
              <div className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">Staff Credentials</p>
                    <p className="text-xs text-muted-foreground mt-1">Generate and print staff login credentials slips.</p>
                  </div>
                  <Button size="sm" onClick={() => { setTab('staff'); toast.success('Register new staff to generate credentials.') }}>Generate</Button>
                </div>
              </div>
              <div className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">Payment Receipts</p>
                    <p className="text-xs text-muted-foreground mt-1">Official payment receipts for student fee payments.</p>
                  </div>
                  <Button size="sm" onClick={() => { navigate('/finance'); toast.success('Opening finance module for receipts.') }}>View/Print</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Download Institutional Documents</CardTitle>
              <CardDescription>Export comprehensive institution-wide reports and records.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <span className="text-sm">Complete Staff Directory</span>
                <Button size="sm" variant="outline" onClick={() => { setTab('reports'); toast.info('Opening staff reports tab.') }}>Download</Button>
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <span className="text-sm">Student Enrollment Report</span>
                <Button size="sm" variant="outline" onClick={() => { navigate('/reports'); toast.info('Opening institutional reports.') }}>Download</Button>
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <span className="text-sm">Financial Summary</span>
                <Button size="sm" variant="outline" onClick={() => { navigate('/finance'); toast.info('Opening finance reports.') }}>Download</Button>
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <span className="text-sm">Department Staffing</span>
                <Button size="sm" variant="outline" onClick={() => { setTab('reports'); toast.info('Opening department reports.') }}>Download</Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Document Access Permissions</CardTitle>
              <CardDescription>Control which roles can view, edit, or generate institutional documents.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">Document access is controlled by role-based permissions configured in the Permissions tab. Super Administrators have full document access by default.</p>
              <div className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40">
                    <tr className="border-b border-border text-left">
                      <th className="px-3 py-2 text-muted-foreground">Document Type</th>
                      <th className="px-3 py-2 text-muted-foreground">View Access</th>
                      <th className="px-3 py-2 text-muted-foreground">Generate/Edit</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border/60">
                      <td className="px-3 py-2">Student Documents</td>
                      <td className="px-3 py-2 text-muted-foreground">Registrar, Admins</td>
                      <td className="px-3 py-2 text-muted-foreground">Registrar</td>
                    </tr>
                    <tr className="border-b border-border/60">
                      <td className="px-3 py-2">Staff Certificates</td>
                      <td className="px-3 py-2 text-muted-foreground">HR Admin, Dept Head</td>
                      <td className="px-3 py-2 text-muted-foreground">HR Admin</td>
                    </tr>
                    <tr className="border-b border-border/60">
                      <td className="px-3 py-2">Financial Records</td>
                      <td className="px-3 py-2 text-muted-foreground">Finance Admin, Registrar</td>
                      <td className="px-3 py-2 text-muted-foreground">Finance Admin</td>
                    </tr>
                    <tr className="border-b border-border/60">
                      <td className="px-3 py-2">Transcripts</td>
                      <td className="px-3 py-2 text-muted-foreground">Registrar, Teachers, Students (own)</td>
                      <td className="px-3 py-2 text-muted-foreground">Registrar</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2">Admission Letters</td>
                      <td className="px-3 py-2 text-muted-foreground">Registrar, Admins</td>
                      <td className="px-3 py-2 text-muted-foreground">Registrar</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-4">
                <Button variant="outline" onClick={() => setTab('permissions')}>Configure Role Permissions</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Staff Report</CardTitle><CardDescription>Full teacher and administrative staff roster with employment details.</CardDescription></div>{exportButtons('zion-staff-report', 'Staff Report', staffReportRows)}</CardHeader>
            <CardContent className="text-sm text-muted-foreground">{staffReportRows.length} staff records included in the export.</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Staff Attendance Report</CardTitle><CardDescription>Attendance session counts and rate per staff member.</CardDescription></div>{exportButtons('zion-staff-attendance-report', 'Staff Attendance Report', attendanceReportRows)}</CardHeader>
            <CardContent className="text-sm text-muted-foreground">Aggregated across all recorded staff attendance sessions.</CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Department Staffing Report</CardTitle><CardDescription>Teachers, administrative staff, and students per department.</CardDescription></div>{exportButtons('zion-department-staffing-report', 'Department Staffing Report', departmentReportRows)}</CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Department</th><th className="py-2 pr-4">Teachers</th><th className="py-2 pr-4">Staff</th><th className="py-2 pr-4">Students</th><th className="py-2">Head</th></tr></thead>
                <tbody>
                  {departmentReportRows.map(r => <tr key={r.Code} className="border-b border-border/60"><td className="py-2.5 pr-4 font-medium">{r.Department}</td><td className="py-2.5 pr-4">{r.Teachers}</td><td className="py-2.5 pr-4">{r.Administrators}</td><td className="py-2.5 pr-4">{r.Students}</td><td className="py-2.5">{r.Head}</td></tr>)}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      <Dialog open={staffOpen} onOpenChange={v => {
        setStaffOpen(v)
        if (!v && pendingCredentials.current) {
          const creds = pendingCredentials.current
          pendingCredentials.current = null
          setTimeout(() => {
            console.log('Opening HR credentials dialog:', creds)
            setCredentialsInfo(creds)
          }, 200)
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><div><DialogTitle>{editingStaff ? `Edit ${staffType}` : `Register ${staffType}`}</DialogTitle><DialogDescription>{staffType === 'Teacher' ? 'Teacher profile, qualifications, and employment information.' : staffType === 'Administrator' ? 'Administrative staff profile, role, and employment information.' : 'Support staff profile, role, and employment information.'}</DialogDescription></div><DialogClose onClose={() => setStaffOpen(false)} /></DialogHeader>
          <form onSubmit={submitStaff} className="space-y-4">
            {staffType === 'Teacher' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label>First Name *</Label><Input value={teacherForm.firstName} onChange={e => setTeacherForm({ ...teacherForm, firstName: e.target.value })} required /></div>
                <div><Label>Last Name *</Label><Input value={teacherForm.lastName} onChange={e => setTeacherForm({ ...teacherForm, lastName: e.target.value })} required /></div>
                <div><Label>Middle Name</Label><Input value={teacherForm.middleName} onChange={e => setTeacherForm({ ...teacherForm, middleName: e.target.value })} /></div>
                <div><Label>Gender</Label><Select value={teacherForm.gender} onChange={e => setTeacherForm({ ...teacherForm, gender: e.target.value })}><option>Male</option><option>Female</option></Select></div>
                <div><Label>Email *</Label><Input type="email" value={teacherForm.email} onChange={e => setTeacherForm({ ...teacherForm, email: e.target.value })} required /></div>
                <div><Label>Phone</Label><Input value={teacherForm.phone} onChange={e => setTeacherForm({ ...teacherForm, phone: e.target.value })} /></div>
                <div><Label>Department *</Label><Select value={teacherForm.departmentId} onChange={e => setTeacherForm({ ...teacherForm, departmentId: e.target.value })} required><option value="">Select department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
                <div><Label>Specialization</Label><Input value={teacherForm.specialization} onChange={e => setTeacherForm({ ...teacherForm, specialization: e.target.value })} /></div>
                <div><Label>Qualification Summary</Label><Input value={teacherForm.qualification} onChange={e => setTeacherForm({ ...teacherForm, qualification: e.target.value })} placeholder="e.g. MSc Software Engineering" /></div>
                <div><Label>Employment Date</Label><Input type="date" value={teacherForm.employmentDate} onChange={e => setTeacherForm({ ...teacherForm, employmentDate: e.target.value })} /></div>
                <div><Label>Status</Label><Select value={teacherForm.status} onChange={e => setTeacherForm({ ...teacherForm, status: e.target.value })}><option>Active</option><option>On Leave</option><option>Inactive</option></Select></div>
              </div>
            ) : staffType === 'Administrator' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><Label>Full Name *</Label><Input value={adminForm.fullName} onChange={e => setAdminForm({ ...adminForm, fullName: e.target.value })} required /></div>
                <div><Label>Email *</Label><Input type="email" value={adminForm.email} onChange={e => setAdminForm({ ...adminForm, email: e.target.value })} required /></div>
                <div><Label>Phone</Label><Input value={adminForm.phone} onChange={e => setAdminForm({ ...adminForm, phone: e.target.value })} /></div>
                <div><Label>Position *</Label><Input value={adminForm.position} onChange={e => setAdminForm({ ...adminForm, position: e.target.value })} required /></div>
                <div><Label>Admin Role</Label><Select value={adminForm.role} onChange={e => setAdminForm({ ...adminForm, role: e.target.value })}>{ADMIN_ROLES.map(r => <option key={r}>{r}</option>)}</Select></div>
                <div><Label>Department</Label><Select value={adminForm.departmentId} onChange={e => setAdminForm({ ...adminForm, departmentId: e.target.value })}><option value="">Not department-bound</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
                <div><Label>Employment Date</Label><Input type="date" value={adminForm.employmentDate} onChange={e => setAdminForm({ ...adminForm, employmentDate: e.target.value })} /></div>
                <div><Label>Status</Label><Select value={adminForm.status} onChange={e => setAdminForm({ ...adminForm, status: e.target.value })}><option>Active</option><option>On Leave</option><option>Inactive</option></Select></div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><Label>Full Name *</Label><Input value={staffForm.fullName} onChange={e => setStaffForm({ ...staffForm, fullName: e.target.value })} required /></div>
                <div><Label>Email *</Label><Input type="email" value={staffForm.email} onChange={e => setStaffForm({ ...staffForm, email: e.target.value })} required /></div>
                <div><Label>Phone</Label><Input value={staffForm.phone} onChange={e => setStaffForm({ ...staffForm, phone: e.target.value })} /></div>
                <div><Label>Gender</Label><Select value={staffForm.gender} onChange={e => setStaffForm({ ...staffForm, gender: e.target.value })}><option>Male</option><option>Female</option></Select></div>
                <div><Label>Date of Birth</Label><Input type="date" value={staffForm.dateOfBirth} onChange={e => setStaffForm({ ...staffForm, dateOfBirth: e.target.value })} /></div>
                <div className="sm:col-span-2"><Label>Address</Label><Input value={staffForm.address} onChange={e => setStaffForm({ ...staffForm, address: e.target.value })} /></div>
                <div><Label>Staff Role *</Label><Select value={staffForm.role} onChange={e => setStaffForm({ ...staffForm, role: e.target.value })} required><option>Driver</option><option>Librarian</option><option>Lab Assistant</option><option>Security Guard</option><option>Cleaner</option><option>Support Staff</option><option>IT Support</option><option>Nurse</option><option>Accountant</option><option>Other</option></Select></div>
                <div><Label>Department/Section</Label><Input value={staffForm.department} onChange={e => setStaffForm({ ...staffForm, department: e.target.value })} placeholder="e.g. Main Library" /></div>
                {staffForm.role === 'Driver' && <div className="sm:col-span-2"><Label>License Number</Label><Input value={staffForm.licenseNumber} onChange={e => setStaffForm({ ...staffForm, licenseNumber: e.target.value })} /></div>}
                <div><Label>Employment Date</Label><Input type="date" value={staffForm.employmentDate} onChange={e => setStaffForm({ ...staffForm, employmentDate: e.target.value })} /></div>
                <div><Label>Status</Label><Select value={staffForm.status} onChange={e => setStaffForm({ ...staffForm, status: e.target.value })}><option>Active</option><option>On Leave</option><option>Inactive</option></Select></div>
                <div className="sm:col-span-2"><Label>Special Notes</Label><Input value={staffForm.specialNotes} onChange={e => setStaffForm({ ...staffForm, specialNotes: e.target.value })} placeholder="Any special notes or certifications" /></div>
              </div>
            )}
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setStaffOpen(false)}>Cancel</Button><Button type="submit">{editingStaff ? 'Save Changes' : 'Register'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={qualOpen} onOpenChange={setQualOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><div><DialogTitle>{editingQual ? 'Edit Qualification' : 'Add Staff Qualification'}</DialogTitle><DialogDescription>Degrees and certifications held by teachers and staff.</DialogDescription></div><DialogClose onClose={() => setQualOpen(false)} /></DialogHeader>
          <form onSubmit={submitQualification} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Staff Member *</Label><Select value={qualForm.staffId} onChange={e => { const isTeacher = teachers.some(t => t.id === e.target.value); setQualForm({ ...qualForm, staffId: e.target.value, staffType: isTeacher ? 'Teacher' : 'Administrator' }) }} required>
                <option value="">Select staff</option>
                {[...teachers.map(t => ({ id: t.id, label: `${t.firstName} ${t.lastName} (Teacher)` })), ...admins.map(a => ({ id: a.id, label: `${a.fullName} (Staff)` }))].map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              </Select></div>
              <div><Label>Degree *</Label><Input value={qualForm.degree} onChange={e => setQualForm({ ...qualForm, degree: e.target.value })} placeholder="e.g. MSc" required /></div>
              <div><Label>Field *</Label><Input value={qualForm.field} onChange={e => setQualForm({ ...qualForm, field: e.target.value })} required /></div>
              <div><Label>Institution</Label><Input value={qualForm.institution} onChange={e => setQualForm({ ...qualForm, institution: e.target.value })} /></div>
              <div><Label>Completion Year</Label><Input value={qualForm.completionYear} onChange={e => setQualForm({ ...qualForm, completionYear: e.target.value })} placeholder="e.g. 2018" /></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setQualOpen(false)}>Cancel</Button><Button type="submit">{editingQual ? 'Save Changes' : 'Add Qualification'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deptOpen} onOpenChange={setDeptOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><div><DialogTitle>{editingDept ? 'Edit Department' : 'Add Department'}</DialogTitle><DialogDescription>Departments configure academic organization for staff and students.</DialogDescription></div><DialogClose onClose={() => setDeptOpen(false)} /></DialogHeader>
          <form onSubmit={submitDepartment} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Code *</Label><Input value={deptForm.code} onChange={e => setDeptForm({ ...deptForm, code: e.target.value })} required /></div>
              <div><Label>Name *</Label><Input value={deptForm.name} onChange={e => setDeptForm({ ...deptForm, name: e.target.value })} required /></div>
              <div className="sm:col-span-2"><Label>Description</Label><Input value={deptForm.description} onChange={e => setDeptForm({ ...deptForm, description: e.target.value })} /></div>
              <div><Label>Department Head</Label><Select value={deptForm.headTeacherId} onChange={e => setDeptForm({ ...deptForm, headTeacherId: e.target.value })}><option value="">Unassigned</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}</Select></div>
              <div><Label>Status</Label><Select value={deptForm.status} onChange={e => setDeptForm({ ...deptForm, status: e.target.value })}><option>Active</option><option>Inactive</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setDeptOpen(false)}>Cancel</Button><Button type="submit">{editingDept ? 'Save Changes' : 'Add Department'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmStaff} onOpenChange={v => !v && setConfirmStaff(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Remove Staff Member</DialogTitle><DialogDescription>This will permanently remove the staff profile from local storage.</DialogDescription></div><DialogClose onClose={() => setConfirmStaff(null)} /></DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmStaff(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { if (confirmStaff) { remove(confirmStaff.collection, confirmStaff.id); toast.success('Staff member removed.'); setConfirmStaff(null) } }}>Remove</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!credentialsInfo} onOpenChange={v => !v && setCredentialsInfo(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Account Created — Login Credentials</DialogTitle><DialogDescription>Give this slip to the new staff member. They can change their password in Settings after first login.</DialogDescription></div><DialogClose onClose={() => setCredentialsInfo(null)} /></DialogHeader>
          {credentialsInfo && (
            <div className="space-y-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 mb-3 font-medium text-emerald-700 dark:text-emerald-300"><UserCheck size={18} />Account created successfully</div>
                <div className="grid grid-cols-[110px_1fr] gap-y-2">
                  <span className="text-muted-foreground">Role</span><span className="font-medium">{credentialsInfo.type}</span>
                  <span className="text-muted-foreground">Staff ID</span><span className="font-medium">{credentialsInfo.id}</span>
                  <span className="text-muted-foreground">Full Name</span><span className="font-medium">{credentialsInfo.name}</span>
                  <span className="text-muted-foreground">Login Email</span><span className="font-mono font-medium">{credentialsInfo.email}</span>
                  <span className="text-muted-foreground">Temp Password</span>
                  <span className="font-mono font-bold text-xl tracking-widest text-primary">{credentialsInfo.password}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">The staff member should change this password immediately after their first login via Settings → Change Password.</p>
              <div className="flex justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => {
                  const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;')
                  const win = window.open('', '_blank')
                  if (!win) return
                  win.document.write(`<!doctype html><html><head><title>Login Credentials</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#111}h2{font-size:18px;margin:0 0 4px}p.sub{color:#555;font-size:13px;margin:0 0 20px}table{border-collapse:collapse;font-size:14px}td{padding:6px 16px 6px 0;vertical-align:top}td:first-child{color:#666;white-space:nowrap}.pw{font-size:24px;font-weight:700;letter-spacing:4px;color:#1d4ed8}</style></head><body><h2>Zion Technology College — Staff Portal</h2><p class="sub">Login credentials — please keep this slip safe and change your password after first login.</p><table><tr><td>Role</td><td>${esc(credentialsInfo.type)}</td></tr><tr><td>Staff ID</td><td>${esc(credentialsInfo.id)}</td></tr><tr><td>Name</td><td>${esc(credentialsInfo.name)}</td></tr><tr><td>Login Email</td><td>${esc(credentialsInfo.email)}</td></tr><tr><td>Temporary Password</td><td class="pw">${esc(credentialsInfo.password)}</td></tr></table></body></html>`)
                  win.document.close(); win.focus(); win.print()
                }}><Printer size={15} />Print Slip</Button>
                <Button onClick={() => setCredentialsInfo(null)}>Done</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!docGenType} onOpenChange={v => !v && setDocGenType(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div>
              <DialogTitle>
                {docGenType === 'transcript' && 'Generate Student Transcript'}
                {docGenType === 'enrollment' && 'Generate Enrollment Certificate'}
                {docGenType === 'admission' && 'Generate Admission Letter'}
                {docGenType === 'id-card' && 'Generate Student ID Card'}
              </DialogTitle>
              <DialogDescription>Select a student to generate the document.</DialogDescription>
            </div>
            <DialogClose onClose={() => setDocGenType(null)} />
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Select Student</Label>
              <Select value={docGenStudent} onChange={e => setDocGenStudent(e.target.value)}>
                <option value="">-- Choose a student --</option>
                {students.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.studentId} - {s.firstName} {s.lastName} ({deptName(s.departmentId)})
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button variant="outline" onClick={() => setDocGenType(null)}>Cancel</Button>
              <Button onClick={() => {
                console.log('Generate button clicked', { docGenStudent, docGenType })
                
                if (!docGenStudent) { 
                  console.log('No student selected')
                  toast.error('Please select a student.') 
                  return 
                }
                
                console.log('Attempting to generate document...')
                
                try {
                  if (docGenType === 'transcript') {
                    console.log('Generating transcript')
                    generateTranscript(docGenStudent)
                  } else if (docGenType === 'enrollment') {
                    console.log('Generating enrollment certificate')
                    generateEnrollmentCertificate(docGenStudent)
                  } else if (docGenType === 'admission') {
                    console.log('Generating admission letter')
                    generateAdmissionLetter(docGenStudent)
                  } else if (docGenType === 'id-card') {
                    console.log('Generating ID card')
                    generateStudentIDCard(docGenStudent)
                  }
                  
                  console.log('Document generation complete')
                  setDocGenType(null)
                  setDocGenStudent('')
                } catch (error) {
                  console.error('Document generation error:', error)
                  toast.error('Failed to generate document. Check console for details.')
                }
              }}>Generate Document</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
