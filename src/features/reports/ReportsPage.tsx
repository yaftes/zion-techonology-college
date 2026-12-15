import { useMemo, useState } from 'react'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Badge, statusVariant } from '@/components/ui/badge'
import { downloadCSV, formatCurrency, formatDate } from '@/lib/utils'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import type { Discount } from '@/types'

const weekKey = (iso: string) => { const d = new Date(iso); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); return d.toISOString().slice(0, 10) }

export function ReportsPage() {
  const { students, departments, payments, fees, discounts, invoices, settings } = useAppStore()
  const [dept, setDept] = useState('')
  const [historyStudentId, setHistoryStudentId] = useState('')

  const sName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }
  const sCode = (id: string) => students.find(x => x.id === id)?.studentId || '—'
  const inDept = (studentId: string) => { const s = students.find(x => x.id === studentId); return !!s && (!dept || s.departmentId === dept) }

  const scopedStudents = useMemo(() => students.filter(s => !dept || s.departmentId === dept), [students, dept])
  const scopedPayments = useMemo(() => payments.filter(p => inDept(p.studentId)), [payments, students, dept])
  const scopedInvoices = useMemo(() => invoices.filter(i => inDept(i.studentId)), [invoices, students, dept])
  const scopedDiscounts = useMemo(() => discounts.filter(d => inDept(d.studentId)), [discounts, students, dept])

  const confirmed = useMemo(() => scopedPayments.filter(p => p.status === 'Paid' || p.status === 'Partial'), [scopedPayments])
  const pendingList = useMemo(() => scopedPayments.filter(p => p.status === 'Pending'), [scopedPayments])
  const totalRevenue = confirmed.reduce((s, p) => s + p.amount, 0)

  const collectionGroups = useMemo(() => {
    const sumBy = (keyOf: (p: typeof payments[number]) => string) => {
      const map = new Map<string, { count: number; amount: number }>()
      confirmed.forEach(p => { const k = keyOf(p); const cur = map.get(k) || { count: 0, amount: 0 }; cur.count++; cur.amount += p.amount; map.set(k, cur) })
      return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([key, v]) => ({ key, ...v }))
    }
    return { daily: sumBy(p => p.date.slice(0, 10)), weekly: sumBy(p => weekKey(p.date)), monthly: sumBy(p => p.date.slice(0, 7)) }
  }, [confirmed])

  const methodSummaries = useMemo(() => [...new Set(scopedPayments.map(p => p.method))].map(method => {
    const list = scopedPayments.filter(p => p.method === method)
    return { method, count: list.length, pending: list.filter(p => p.status === 'Pending').length, amount: list.filter(p => p.status !== 'Pending').reduce((s, p) => s + p.amount, 0) }
  }), [scopedPayments])

  const feesTotalFor = (studentId: string) => { const s = students.find(x => x.id === studentId); return s ? fees.filter(f => !f.programId || f.programId === s.programId).reduce((t, f) => t + f.amount, 0) : 0 }
  const discountValue = (d: Discount, base: number) => d.isPercentage ? Math.round(base * d.amount / 100) : d.amount

  const outstandingRows = useMemo(() => scopedStudents.map(s => {
    const base = feesTotalFor(s.id)
    const discountTotal = scopedDiscounts.filter(d => d.studentId === s.id && d.status === 'Active').reduce((t, d) => t + discountValue(d, base), 0)
    const billed = scopedInvoices.filter(i => i.studentId === s.id).reduce((t, i) => t + i.netAmount + i.penaltyAmount, 0)
    const expected = billed > 0 ? billed : Math.max(0, base - discountTotal)
    const paid = confirmed.filter(p => p.studentId === s.id).reduce((t, p) => t + p.amount, 0)
    return { id: s.id, code: s.studentId, name: `${s.firstName} ${s.lastName}`, expected, paid, outstanding: Math.max(0, expected - paid) }
  }).filter(r => r.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding), [scopedStudents, scopedDiscounts, scopedInvoices, confirmed, fees, students])

  const scholarshipRows = scopedDiscounts.filter(d => d.type === 'Scholarship')
  const discountOnlyRows = scopedDiscounts.filter(d => d.type !== 'Scholarship')
  const historyPayments = useMemo(() => scopedPayments.filter(p => !historyStudentId || p.studentId === historyStudentId).sort((a, b) => (a.date < b.date ? 1 : -1)), [scopedPayments, historyStudentId])

  const invoicedPaid = scopedInvoices.reduce((s, i) => s + i.paidAmount, 0)
  const reconciliation = { recorded: scopedPayments.length, confirmedCount: confirmed.length, confirmedAmount: totalRevenue, pendingCount: pendingList.length, pendingAmount: pendingList.reduce((s, p) => s + p.amount, 0), invoicedPaid, variance: totalRevenue - invoicedPaid }

  const exportReport = (name: string, rows: any[]) => { downloadCSV(name, rows); toast.success('Report exported.') }

  const collectionCard = (title: string, groups: { key: string; count: number; amount: number }[], label: (g: { key: string }) => string, exportName: string) => (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>{title}</CardTitle><CardDescription>Confirmed collection totals per period.</CardDescription></div><Button variant="outline" size="sm" onClick={() => exportReport(exportName, groups.map(g => ({ Period: g.key, Transactions: g.count, Amount: g.amount })))}><Download size={15} />CSV</Button></CardHeader>
      <CardContent className="max-h-64 space-y-2 overflow-y-auto text-sm">
        {groups.length === 0 && <p className="py-6 text-center text-muted-foreground">No collections recorded.</p>}
        {groups.map(g => <div key={g.key} className="flex items-center justify-between border-b border-border/60 pb-2"><div><p className="font-medium">{label(g)}</p><p className="text-xs text-muted-foreground">{g.count} transaction{g.count > 1 ? 's' : ''}</p></div><span className="font-medium">{formatCurrency(g.amount)}</span></div>)}
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      <PageHeader title="Financial Reports" description="Total revenue, daily, weekly, and monthly collections, outstanding fees, student payment history, payment method summaries, scholarship reports, discount reports, and transaction reconciliation." breadcrumbs={[{ label: 'Home' }, { label: 'Reports' }]} />

      <Card>
        <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full sm:w-64"><Label>Department</Label><Select value={dept} onChange={e => setDept(e.target.value)}><option value="">All Departments</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
          <div className="text-sm text-muted-foreground sm:ml-auto">Academic Year: <span className="font-medium text-foreground">{settings.academicYear}</span></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Total Revenue</CardTitle><CardDescription>Confirmed revenue collected across all fee types.</CardDescription></div><Button variant="outline" size="sm" onClick={() => exportReport('zion-total-revenue-report.csv', [{ Total_Revenue: totalRevenue, Confirmed_Transactions: reconciliation.confirmedCount, Pending_Amount: reconciliation.pendingAmount, Academic_Year: settings.academicYear }])}><Download size={15} />CSV</Button></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4 text-sm">
          <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Total Revenue</p><p className="text-xl font-semibold text-emerald-600">{formatCurrency(totalRevenue)}</p></div>
          <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Confirmed Transactions</p><p className="text-xl font-semibold">{reconciliation.confirmedCount}</p></div>
          <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Pending Amount</p><p className="text-xl font-semibold text-amber-600">{formatCurrency(reconciliation.pendingAmount)}</p></div>
          <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Academic Year</p><p className="text-xl font-semibold">{settings.academicYear}</p></div>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        {collectionCard('Daily Collections', collectionGroups.daily, g => formatDate(g.key), 'zion-daily-collections-report.csv')}
        {collectionCard('Weekly Collections', collectionGroups.weekly, g => `Week of ${formatDate(g.key)}`, 'zion-weekly-collections-report.csv')}
        {collectionCard('Monthly Collections', collectionGroups.monthly, g => g.key, 'zion-monthly-collections-report.csv')}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Outstanding Fee Report</CardTitle><CardDescription>Students with unpaid balances after confirmed payments.</CardDescription></div><Button variant="outline" size="sm" onClick={() => exportReport('zion-outstanding-fees-report.csv', outstandingRows.map(r => ({ Student_ID: r.code, Student: r.name, Expected: r.expected, Paid: r.paid, Outstanding: r.outstanding })))}><Download size={15} />CSV</Button></CardHeader>
        <CardContent>
          {outstandingRows.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No outstanding fees.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Student ID</th><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">Expected</th><th className="py-2 pr-4">Paid</th><th className="py-2">Outstanding</th></tr></thead>
                <tbody>
                  {outstandingRows.map(r => <tr key={r.id} className="border-b border-border/60"><td className="py-2.5 pr-4">{r.code}</td><td className="py-2.5 pr-4 font-medium">{r.name}</td><td className="py-2.5 pr-4">{formatCurrency(r.expected)}</td><td className="py-2.5 pr-4 text-emerald-600">{formatCurrency(r.paid)}</td><td className="py-2.5 font-medium text-amber-600">{formatCurrency(r.outstanding)}</td></tr>)}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Student Payment History</CardTitle><CardDescription>Chronological payment ledger for all students or a selected student.</CardDescription></div><Button variant="outline" size="sm" onClick={() => exportReport('zion-payment-history-report.csv', historyPayments.map(p => ({ Payment_ID: p.paymentId, Student: sName(p.studentId), Student_ID: sCode(p.studentId), Fee_Type: p.feeType, Amount: p.amount, Date: p.date, Method: p.method, Status: p.status })))}><Download size={15} />CSV</Button></CardHeader>
        <CardContent className="space-y-3">
          <div className="w-72"><Label>Filter by student</Label><Select value={historyStudentId} onChange={e => setHistoryStudentId(e.target.value)}><option value="">All students</option>{scopedStudents.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Payment ID</th><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">Fee Type</th><th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Amount</th><th className="py-2">Status</th></tr></thead>
              <tbody>
                {historyPayments.map(p => <tr key={p.id} className="border-b border-border/60"><td className="py-2.5 pr-4">{formatDate(p.date)}</td><td className="py-2.5 pr-4">{p.paymentId}</td><td className="py-2.5 pr-4"><p className="font-medium">{sName(p.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(p.studentId)}</p></td><td className="py-2.5 pr-4">{p.feeType}</td><td className="py-2.5 pr-4">{p.method}</td><td className="py-2.5 pr-4">{formatCurrency(p.amount)}</td><td className="py-2.5"><Badge variant={statusVariant(p.status)}>{p.status}</Badge></td></tr>)}
                {historyPayments.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-muted-foreground">No payments recorded.</td></tr>}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Payment Method Summary</CardTitle><CardDescription>Confirmed collections and pending counts per payment method.</CardDescription></div><Button variant="outline" size="sm" onClick={() => exportReport('zion-payment-method-summary.csv', methodSummaries.map(m => ({ Method: m.method, Transactions: m.count, Pending: m.pending, Confirmed_Amount: m.amount })))}><Download size={15} />CSV</Button></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {methodSummaries.length === 0 && <p className="py-6 text-center text-muted-foreground">No payment method activity.</p>}
          {methodSummaries.map(m => <div key={m.method} className="flex items-center justify-between border-b border-border/60 pb-2"><div><p className="font-medium">{m.method}</p><p className="text-xs text-muted-foreground">{m.count} transaction{m.count > 1 ? 's' : ''} · {m.pending} pending</p></div><span className="font-medium">{formatCurrency(m.amount)}</span></div>)}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Scholarship Report</CardTitle><CardDescription>Applied scholarships with amounts and status.</CardDescription></div><Button variant="outline" size="sm" onClick={() => exportReport('zion-scholarship-report.csv', scholarshipRows.map(d => ({ Student: sName(d.studentId), Student_ID: sCode(d.studentId), Name: d.name, Value: d.isPercentage ? `${d.amount}%` : d.amount, Academic_Year: d.academicYear, Status: d.status })))}><Download size={15} />CSV</Button></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Scholarships</p><p className="text-xl font-semibold">{scholarshipRows.length}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Active</p><p className="text-xl font-semibold text-emerald-600">{scholarshipRows.filter(d => d.status === 'Active').length}</p></div>
            </div>
            {scholarshipRows.length === 0 && <p className="py-4 text-center text-muted-foreground">No scholarships recorded.</p>}
            {scholarshipRows.map(d => <div key={d.id} className="flex items-center justify-between border-b border-border/60 pb-2"><div><p className="font-medium">{d.name}</p><p className="text-xs text-muted-foreground">{sName(d.studentId)} · {d.academicYear}</p></div><div className="flex items-center gap-2"><span className="font-medium">{d.isPercentage ? `${d.amount}%` : formatCurrency(d.amount)}</span><Badge variant={statusVariant(d.status)}>{d.status}</Badge></div></div>)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Discount Report</CardTitle><CardDescription>Discounts and waivers applied to student billing.</CardDescription></div><Button variant="outline" size="sm" onClick={() => exportReport('zion-discount-report.csv', discountOnlyRows.map(d => ({ Student: sName(d.studentId), Student_ID: sCode(d.studentId), Name: d.name, Type: d.type, Value: d.isPercentage ? `${d.amount}%` : d.amount, Reason: d.reason, Status: d.status })))}><Download size={15} />CSV</Button></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Discounts & Waivers</p><p className="text-xl font-semibold">{discountOnlyRows.length}</p></div>
              <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Active</p><p className="text-xl font-semibold text-emerald-600">{discountOnlyRows.filter(d => d.status === 'Active').length}</p></div>
            </div>
            {discountOnlyRows.length === 0 && <p className="py-4 text-center text-muted-foreground">No discounts recorded.</p>}
            {discountOnlyRows.map(d => <div key={d.id} className="flex items-center justify-between border-b border-border/60 pb-2"><div><p className="font-medium">{d.name}</p><p className="text-xs text-muted-foreground">{sName(d.studentId)} · {d.type}</p></div><div className="flex items-center gap-2"><span className="font-medium">{d.isPercentage ? `${d.amount}%` : formatCurrency(d.amount)}</span><Badge variant={statusVariant(d.status)}>{d.status}</Badge></div></div>)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between"><div><CardTitle>Transaction Reconciliation Report</CardTitle><CardDescription>Reconciles recorded transactions against invoice settlements.</CardDescription></div><Button variant="outline" size="sm" onClick={() => exportReport('zion-transaction-reconciliation-report.csv', [{ Recorded_Transactions: reconciliation.recorded, Confirmed_Transactions: reconciliation.confirmedCount, Confirmed_Amount: reconciliation.confirmedAmount, Pending_Transactions: reconciliation.pendingCount, Pending_Amount: reconciliation.pendingAmount, Invoiced_Paid_Total: reconciliation.invoicedPaid, Variance: reconciliation.variance }])}><Download size={15} />CSV</Button></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Recorded Transactions</p><p className="text-xl font-semibold">{reconciliation.recorded}</p></div>
            <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Confirmed Amount</p><p className="text-xl font-semibold text-emerald-600">{formatCurrency(reconciliation.confirmedAmount)}</p></div>
            <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Pending Verification</p><p className="text-xl font-semibold text-amber-600">{reconciliation.pendingCount} · {formatCurrency(reconciliation.pendingAmount)}</p></div>
            <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Invoice Settlements</p><p className="text-xl font-semibold">{formatCurrency(reconciliation.invoicedPaid)}</p></div>
            <div className={`rounded-lg p-3 ${reconciliation.variance === 0 ? 'bg-muted/40' : 'bg-amber-50 dark:bg-amber-950/20'}`}><p className="text-muted-foreground">Variance</p><p className={`text-xl font-semibold ${reconciliation.variance === 0 ? '' : 'text-amber-600'}`}>{formatCurrency(reconciliation.variance)}</p></div>
            <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Status</p><p className="text-xl font-semibold">{reconciliation.variance === 0 ? 'Balanced' : 'Review'}</p></div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
