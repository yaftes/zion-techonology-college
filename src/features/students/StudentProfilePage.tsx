import { useParams, Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { ArrowUpCircle, Ban, Award, LogOut, RotateCcw, IdCard } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Avatar } from '@/components/common/Avatar'
import { formatDate, formatCurrency, percent, printDocument } from '@/lib/utils'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'

export function StudentProfilePage() {
  const { id } = useParams()
  const { students, departments, programs, courses, enrollments, attendance, examinations, grades, payments, fees, discounts, invoices, studentDocuments, transfers, settings, update } = useAppStore()
  const [tab, setTab] = useState('overview')
  const student = students.find(s => s.id === id)

  const dept = departments.find(d => d.id === student?.departmentId)
  const prog = programs.find(p => p.id === student?.programId)
  const myEnrollments = enrollments.filter(e => e.studentId === id)
  const myAttendance = attendance.filter(a => a.studentId === id)
  const myGrades = grades.filter(g => g.studentId === id)
  const myPayments = payments.filter(p => p.studentId === id)
  const myDocuments = studentDocuments.filter(d => d.studentId === id)
  const myTransfers = transfers.filter(t => t.studentId === id)

  const gpa = useMemo(() => {
    if (!myGrades.length) return 0
    const avgPct = myGrades.reduce((s, g) => { const ex = examinations.find(e => e.id === g.examId); return s + (ex ? (g.marks / ex.maxMarks) * 100 : 0) }, 0) / myGrades.length
    return Math.round((avgPct / 25) * 100) / 100
  }, [myGrades, examinations])

  const gradeChart = useMemo(() => myGrades.map(g => {
    const ex = examinations.find(e => e.id === g.examId); const c = courses.find(x => x.id === g.courseId)
    return { name: ex?.type || 'Exam', score: ex ? Math.round((g.marks / ex.maxMarks) * 100) : 0, course: c?.code || '' }
  }).slice(0, 8), [myGrades, examinations, courses])

  const billedTotal = useMemo(() => {
    if (!student) return 0
    const billed = invoices.filter(i => i.studentId === student.id && i.academicYear === student.academicYear && i.semester === student.semester)
      .reduce((t, i) => t + i.netAmount + i.penaltyAmount, 0)
    if (billed > 0) return billed
    const base = fees.filter(f => !f.programId || f.programId === student.programId).reduce((t, f) => t + f.amount, 0)
    const deduction = discounts.filter(d => d.studentId === student.id && d.status === 'Active' && d.academicYear === student.academicYear)
      .reduce((t, d) => t + (d.isPercentage ? Math.round(base * d.amount / 100) : d.amount), 0)
    return Math.max(0, base - deduction)
  }, [student, invoices, fees, discounts])

  if (!student) return <div className="space-y-4"><PageHeader title="Student Not Found" breadcrumbs={[{ label: 'Students' }, { label: 'Not Found' }]} /><Card><CardContent className="p-8 text-center text-muted-foreground">Student not found. <Link to="/students" className="text-blue-600 underline">Back to students</Link></CardContent></Card></div>

  const attTotal = myAttendance.length || 1
  const attPresent = myAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length
  const totalPaid = myPayments.filter(p => p.status === 'Paid' || p.status === 'Partial').reduce((s, p) => s + p.amount, 0)
  const balance = Math.max(0, billedTotal - totalPaid)

  const promote = () => {
    const nextSem = student.semester === 'Semester I' ? 'Semester II' : 'Semester I'
    let year = student.academicYear
    if (student.semester === 'Semester II') {
      const start = Number(student.academicYear.slice(0, 4))
      const end = Number(student.academicYear.slice(5, 9))
      if (Number.isFinite(start) && Number.isFinite(end)) year = `${start + 1}/${end + 1}`
    }
    update('students', student.id, { semester: nextSem, academicYear: year, status: student.status === 'Pending' ? 'Active' : student.status })
    toast.success(`${student.firstName} promoted to ${nextSem} of ${year}.`)
  }
  const setStatus = (status: typeof student.status, message: string) => { update('students', student.id, { status }); toast.success(message) }

  const printIdCard = () => {
    const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const photo = student.photo
      ? `<img src="${student.photo}" alt="photo" style="width:110px;height:110px;object-fit:cover;border-radius:8px;border:1px solid #999" />`
      : `<div style="width:110px;height:110px;border-radius:8px;border:1px dashed #999;display:flex;align-items:center;justify-content:center;font-size:28px;color:#777">${esc(student.firstName[0] + student.lastName[0])}</div>`
    printDocument('Student ID Card', `
      <div style="display:inline-block;border:2px solid #1d4ed8;border-radius:12px;overflow:hidden;width:520px;font-family:Arial,Helvetica,sans-serif">
        <div style="background:#1d4ed8;color:#fff;padding:12px 18px;display:flex;justify-content:space-between;align-items:center">
          <div><strong style="font-size:16px">${esc(settings.collegeName)}</strong><div style="font-size:11px">Student Identification Card</div></div>
          <div style="font-size:22px;font-weight:700">Z</div>
        </div>
        <div style="display:flex;gap:18px;padding:18px">${photo}
          <div style="font-size:12px;line-height:1.7">
            <div><strong>${esc(student.firstName)} ${esc(student.middleName)} ${esc(student.lastName)}</strong></div>
            <div>ID: <strong>${esc(student.studentId)}</strong></div>
            <div>Program: ${esc(prog?.name || '—')}</div>
            <div>Department: ${esc(dept?.name || '—')}</div>
            <div>Academic Year: ${esc(student.academicYear)} · ${esc(student.semester)}</div>
            <div>Status: ${esc(student.status)}</div>
          </div>
        </div>
        <div style="border-top:1px solid #ddd;padding:8px 18px;font-size:10px;color:#666;display:flex;justify-content:space-between"><span>${esc(settings.address)}</span><span>${esc(settings.phone)}</span></div>
      </div>`)
  }

  const lifecycleActions = (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      <Button size="sm" variant="outline" onClick={promote}><ArrowUpCircle size={15} />Promote</Button>
      {student.status === 'Suspended' || student.status === 'Withdrawn'
        ? <Button size="sm" variant="outline" onClick={() => setStatus('Active', `${student.firstName} reinstated as Active.`)}><RotateCcw size={15} />Reinstate</Button>
        : <Button size="sm" variant="outline" onClick={() => setStatus('Suspended', `${student.firstName} suspended.`)} className="text-amber-600"><Ban size={15} />Suspend</Button>}
      {student.status !== 'Withdrawn' && <Button size="sm" variant="outline" onClick={() => setStatus('Withdrawn', `${student.firstName} marked as withdrawn.`)} className="text-red-600"><LogOut size={15} />Withdraw</Button>}
      {student.status !== 'Graduated' && <Button size="sm" variant="outline" onClick={() => setStatus('Graduated', `${student.firstName} marked as graduated.`)} className="text-emerald-600"><Award size={15} />Graduate</Button>}
      <Button size="sm" variant="outline" onClick={() => setStatus('Completed', `${student.firstName} marked as completed.`)}>Mark Completed</Button>
      <Button size="sm" variant="outline" onClick={printIdCard}><IdCard size={15} />ID Card</Button>
    </div>
  )

  const tabs = ['overview', 'academic', 'attendance', 'grades', 'payments', 'documents']

  return (
    <div className="space-y-6">
      <PageHeader title={`${student.firstName} ${student.lastName}`} description={`${student.studentId} · ${dept?.name || ''} · ${student.status}`} breadcrumbs={[{ label: 'Home' }, { label: 'Students' }, { label: student.studentId }]} />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col items-center text-center">
                <Avatar name={`${student.firstName} ${student.lastName}`} src={student.photo} size={96} className="mb-4" />
                <h2 className="text-lg font-semibold">{student.firstName} {student.middleName} {student.lastName}</h2>
                <p className="text-sm text-muted-foreground">{student.studentId}</p>
                <div className="mt-2"><Badge variant={statusVariant(student.status)}>{student.status}</Badge></div>
              </div>
              <div className="mt-6 space-y-3 text-sm">
                {[
                  ['Email', student.email], ['Phone', student.phone], ['Gender', student.gender], ['Date of Birth', formatDate(student.dateOfBirth)],
                  ['Department', dept?.name || '—'], ['Program', prog?.name || '—'], ['Academic Year', student.academicYear], ['Semester', student.semester],
                  ['Enrollment Date', formatDate(student.enrollmentDate)], ['Address', student.address], ['Nationality', student.nationality],
                ].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-border/60 pb-2 last:border-0"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium text-foreground">{v}</span></div>)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-4 p-6">
              <p className="text-sm font-semibold">Guardian</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span>{student.guardianName || '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Relationship</span><span>{student.guardianRelation || '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Phone</span><span>{student.guardianPhone || '—'}</span></div>
              </div>
              <p className="text-sm font-semibold border-t border-border pt-3">Emergency Contact</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span>{student.emergencyName || '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Relationship</span><span>{student.emergencyRelation || '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Phone</span><span>{student.emergencyPhone || '—'}</span></div>
              </div>
              <p className="text-sm font-semibold border-t border-border pt-3">Previous Education</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">School</span><span className="text-right">{student.previousSchool || '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Qualification</span><span className="text-right">{student.previousQualification || '—'}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Completed</span><span>{student.previousCompletionYear || '—'}</span></div>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-4">
          <Card><CardContent className="p-4"><p className="mb-3 text-sm font-semibold">Lifecycle Actions</p>{lifecycleActions}</CardContent></Card>
          <div className="flex flex-wrap gap-2 border-b border-border pb-2">
            {tabs.map(t => <button key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-2 text-sm font-medium capitalize ${tab === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>{t}</button>)}
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">GPA (est.)</p><p className="mt-2 text-2xl font-semibold">{gpa.toFixed(2)}</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Attendance Rate</p><p className="mt-2 text-2xl font-semibold">{percent(attPresent, attTotal)}%</p></CardContent></Card>
                <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Balance Due</p><p className="mt-2 text-2xl font-semibold">{formatCurrency(balance)}</p></CardContent></Card>
              </div>
              <Card>
                <CardHeader><CardTitle>Academic Performance</CardTitle></CardHeader>
                <CardContent className="h-72">
                  {gradeChart.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={gradeChart}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="course" tick={{ fontSize: 12 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 12 }} /><Tooltip formatter={(v) => `${v}%`} /><Bar dataKey="score" fill="#2563eb" radius={[4, 4, 0, 0]} /></BarChart>
                    </ResponsiveContainer>
                  ) : <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No grade records yet.</div>}
                </CardContent>
              </Card>
              {myTransfers.length > 0 && (
                <Card><CardHeader><CardTitle>Program Transfer History</CardTitle></CardHeader><CardContent className="space-y-2 text-sm">
                  {myTransfers.map(t => <div key={t.id} className="flex items-center justify-between border-b border-border/60 pb-2"><div><p className="font-medium">{programs.find(p => p.id === t.fromProgramId)?.name || '—'} → {programs.find(p => p.id === t.toProgramId)?.name || '—'}</p><p className="text-xs text-muted-foreground">{t.reason}</p></div><span className="text-xs text-muted-foreground">{formatDate(t.date)}</span></div>)}
                </CardContent></Card>
              )}
            </div>
          )}

          {tab === 'academic' && (
            <Card><CardHeader><CardTitle>Academic History · Enrolled Classes</CardTitle></CardHeader><CardContent>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Code</th><th className="py-2 pr-4">Section</th><th className="py-2 pr-4">Semester</th><th className="py-2 pr-4">Enrolled On</th><th className="py-2">Status</th></tr></thead><tbody>
                {myEnrollments.map(e => { const c = courses.find(x => x.id === e.courseId); return <tr key={e.id} className="border-b border-border/60"><td className="py-3 pr-4 font-medium">{c?.name || '—'}</td><td className="py-3 pr-4">{c?.code || '—'}</td><td className="py-3 pr-4">{e.section || '—'}</td><td className="py-3 pr-4">{e.semester}</td><td className="py-3 pr-4">{formatDate(e.enrollmentDate)}</td><td className="py-3"><Badge variant={statusVariant(e.status)}>{e.status}</Badge></td></tr> })}
                {myEnrollments.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No enrollments found.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}

          {tab === 'attendance' && (
            <Card><CardHeader><CardTitle>Attendance History</CardTitle></CardHeader><CardContent>
              <div className="mb-4 text-sm text-muted-foreground">Present/Late: <span className="font-medium text-foreground">{attPresent}</span> / {myAttendance.length} sessions ({percent(attPresent, attTotal)}%)</div>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Course</th><th className="py-2">Status</th></tr></thead><tbody>
                {myAttendance.slice(0, 20).map(a => { const c = courses.find(x => x.id === a.courseId); return <tr key={a.id} className="border-b border-border/60"><td className="py-3 pr-4">{formatDate(a.date)}</td><td className="py-3 pr-4">{c?.code} - {c?.name}</td><td className="py-3"><Badge variant={statusVariant(a.status)}>{a.status}</Badge></td></tr> })}
                {myAttendance.length === 0 && <tr><td colSpan={3} className="py-8 text-center text-muted-foreground">No attendance records.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}

          {tab === 'grades' && (
            <Card><CardHeader><CardTitle>Examination Results</CardTitle></CardHeader><CardContent>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Exam</th><th className="py-2 pr-4">Course</th><th className="py-2 pr-4">Marks</th><th className="py-2">Percentage</th></tr></thead><tbody>
                {myGrades.map(g => { const ex = examinations.find(e => e.id === g.examId); const c = courses.find(x => x.id === g.courseId); const pct = ex ? Math.round((g.marks / ex.maxMarks) * 100) : 0; return <tr key={g.id} className="border-b border-border/60"><td className="py-3 pr-4">{ex?.name || '—'}</td><td className="py-3 pr-4">{c?.code || '—'}</td><td className="py-3 pr-4">{g.marks} / {ex?.maxMarks || '—'}</td><td className="py-3 font-medium">{pct}%</td></tr> })}
                {myGrades.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No grades recorded.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}

          {tab === 'payments' && (
            <Card><CardHeader><CardTitle>Payment History</CardTitle></CardHeader><CardContent>
              <div className="mb-4 grid gap-4 sm:grid-cols-3 text-sm">
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Total Billed</p><p className="font-semibold">{formatCurrency(billedTotal)}</p></div>
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Amount Paid</p><p className="font-semibold text-emerald-600">{formatCurrency(totalPaid)}</p></div>
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Balance</p><p className="font-semibold text-amber-600">{formatCurrency(balance)}</p></div>
              </div>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Payment ID</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Date</th><th className="py-2">Status</th></tr></thead><tbody>
                {myPayments.map(p => <tr key={p.id} className="border-b border-border/60"><td className="py-3 pr-4">{p.paymentId}</td><td className="py-3 pr-4">{p.feeType}</td><td className="py-3 pr-4">{p.method}</td><td className="py-3 pr-4">{formatCurrency(p.amount)}</td><td className="py-3 pr-4">{formatDate(p.date)}</td><td className="py-3"><Badge variant={statusVariant(p.status)}>{p.status}</Badge></td></tr>)}
                {myPayments.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No payments recorded.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}

          {tab === 'documents' && (
            <Card><CardHeader><CardTitle>Uploaded Documents</CardTitle></CardHeader><CardContent>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Document</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Submitted</th><th className="py-2 pr-4">Remarks</th><th className="py-2">Status</th></tr></thead><tbody>
                {myDocuments.map(d => <tr key={d.id} className="border-b border-border/60"><td className="py-3 pr-4 font-medium">{d.fileData ? <a href={d.fileData} target="_blank" rel="noreferrer" className="text-blue-600 underline">{d.name}</a> : d.name}</td><td className="py-3 pr-4">{d.type}</td><td className="py-3 pr-4">{d.submittedDate ? formatDate(d.submittedDate) : '—'}</td><td className="py-3 pr-4 text-xs text-muted-foreground">{d.remarks || '—'}</td><td className="py-3"><Badge variant={statusVariant(d.status)}>{d.status}</Badge></td></tr>)}
                {myDocuments.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">No documents uploaded for this student.</td></tr>}
              </tbody></table></div>
            </CardContent></Card>
          )}
        </div>
      </div>
    </div>
  )
}
