import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Printer, Download, CheckCircle, XCircle, Wallet, TrendingUp, AlertCircle, Receipt } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Badge, statusVariant } from '@/components/ui/badge'
import { DataTable } from '@/components/common/DataTable'
import { StatCard } from '@/components/common/StatCard'
import { formatCurrency, formatDate, uid, downloadCSV } from '@/lib/utils'
import type { Payment, FeeStructure, Discount, Invoice, InstallmentPlan } from '@/types'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'

const FEE_TYPES = ['Tuition', 'Registration', 'Examination', 'Laboratory', 'Library', 'Transportation', 'Accommodation', 'Other']
const PENALTY_RATE_PER_DAY = 10

const emptyPayment = { studentId: '', feeType: 'Tuition Fee', amount: 0, date: new Date().toISOString().slice(0, 10), method: 'Cash', reference: '', status: 'Paid', semester: 'Semester I', academicYear: '2026/2027' }
const emptyFee = { name: '', type: 'Tuition', amount: 0, programId: '', academicYear: '2026/2027', semester: 'Semester I' }
const emptyDiscount = { studentId: '', type: 'Scholarship', name: '', amount: 0, isPercentage: false, academicYear: '2026/2027', semester: 'Semester I', reason: '', approvedBy: '', status: 'Active' }

function calcPenalty(dueDate: string, paidAmount: number, netAmount: number, penaltyPerDay: number): number {
  if (paidAmount >= netAmount) return 0
  const due = new Date(dueDate).getTime()
  const now = Date.now()
  if (now <= due) return 0
  const days = Math.floor((now - due) / (1000 * 60 * 60 * 24))
  return days * penaltyPerDay
}

export function FinancePage() {
  const { payments, students, fees, programs, discounts, invoices, installmentPlans, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isStudent = session?.role === 'Student'

  const [tab, setTab] = useState<'overview' | 'payments' | 'fees' | 'discounts' | 'invoices' | 'installments' | 'verify' | 'statement'>('overview')
  const [payOpen, setPayOpen] = useState(false)
  const [editingPay, setEditingPay] = useState<Payment | null>(null)
  const [payForm, setPayForm] = useState<any>(emptyPayment)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [confirmType, setConfirmType] = useState<'payments' | 'fees' | 'discounts'>('payments')
  const [receipt, setReceipt] = useState<Payment | null>(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [feeOpen, setFeeOpen] = useState(false)
  const [editingFee, setEditingFee] = useState<FeeStructure | null>(null)
  const [feeForm, setFeeForm] = useState<any>(emptyFee)
  const [discountOpen, setDiscountOpen] = useState(false)
  const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null)
  const [discountForm, setDiscountForm] = useState<any>(emptyDiscount)
  const [invoiceOpen, setInvoiceOpen] = useState(false)
  const [invoiceStudentId, setInvoiceStudentId] = useState('')
  const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null)
  const [installmentOpen, setInstallmentOpen] = useState(false)
  const [installForm, setInstallForm] = useState({ invoiceId: '', count: 2 })
  const [statementStudentId, setStatementStudentId] = useState(isStudent && session ? session.userId : '')

  const sName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }
  const sCode = (id: string) => students.find(x => x.id === id)?.studentId || '—'
  const progName = (id?: string) => programs.find(p => p.id === id)?.name || 'All Programs'

  const myPayments = useMemo(() => isStudent && session ? payments.filter(p => p.studentId === session.userId) : payments, [payments, isStudent, session])
  const myInvoices = useMemo(() => isStudent && session ? invoices.filter(i => i.studentId === session.userId) : invoices, [invoices, isStudent, session])
  const scopedStudents = useMemo(() => isStudent && session ? students.filter(s => s.id === session.userId) : students, [students, isStudent, session])

  const feesFor = (studentId: string) => {
    const s = students.find(x => x.id === studentId)
    return s ? fees.filter(f => !f.programId || f.programId === s.programId) : []
  }
  const discountValueFor = (studentId: string, base: number) =>
    discounts.filter(d => d.studentId === studentId && d.status === 'Active' && d.academicYear === settings.academicYear)
      .reduce((t, d) => t + (d.isPercentage ? Math.round(base * d.amount / 100) : d.amount), 0)

  const totalCollected = myPayments.filter(p => p.status === 'Paid' || p.status === 'Partial').reduce((s, p) => s + p.amount, 0)
  const totalPending = myPayments.filter(p => p.status === 'Pending').reduce((s, p) => s + p.amount, 0)
  const expected = useMemo(() => scopedStudents.reduce((sum, s) => {
    const billed = invoices.filter(i => i.studentId === s.id && i.academicYear === settings.academicYear && i.semester === settings.semester)
      .reduce((t, i) => t + i.netAmount + i.penaltyAmount, 0)
    if (billed > 0) return sum + billed
    const base = feesFor(s.id).reduce((t, f) => t + f.amount, 0)
    return sum + Math.max(0, base - discountValueFor(s.id, base))
  }, 0), [scopedStudents, invoices, fees, discounts, settings.academicYear, settings.semester])
  const outstanding = Math.max(0, expected - totalCollected)
  const pendingPayments = useMemo(() => payments.filter(p => p.status === 'Pending'), [payments])
  const filteredPayments = useMemo(() => myPayments.filter(p => !statusFilter || p.status === statusFilter), [myPayments, statusFilter])

  const overdueInvoices = useMemo(() =>
    myInvoices.filter(i => {
      if (i.status === 'Paid') return false
      return new Date(i.dueDate) < new Date()
    }),
    [myInvoices]
  )

  const revenueData = useMemo(() => {
    const map = new Map<string, number>()
    myPayments.filter(p => p.status !== 'Pending').forEach(p => {
      const key = p.date.slice(0, 7)
      map.set(key, (map.get(key) || 0) + p.amount)
    })
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([month, collected]) => ({ month, collected }))
  }, [myPayments])
  const activeMethods = [...new Set(myPayments.map(p => p.method))]
  const activeFeeTypes = [...new Set(myPayments.map(p => p.feeType))]
  const activeDiscountTypes = [...new Set(discounts.map(d => d.type))] as Array<Discount['type']>

  const syncInvoicesFor = (studentId: string) => {
    if (!studentId) return
    const live = useAppStore.getState()
    const paid = live.payments
      .filter(p => p.studentId === studentId && p.status !== 'Pending' && p.academicYear === settings.academicYear && p.semester === settings.semester)
      .reduce((s, p) => s + p.amount, 0)
    live.invoices
      .filter(i => i.studentId === studentId && i.academicYear === settings.academicYear && i.semester === settings.semester)
      .forEach(inv => {
        const status: Invoice['status'] = paid >= inv.netAmount ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid'
        update('invoices', inv.id, { paidAmount: Math.min(paid, inv.netAmount), status })
      })
  }

  const submitPayment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!payForm.studentId || !payForm.amount || !payForm.feeType) { toast.error('Student, fee type and amount are required.'); return }
    const payload = { ...payForm, amount: Number(payForm.amount) }
    if (editingPay) {
      update('payments', editingPay.id, payload)
      syncInvoicesFor(payload.studentId)
      toast.success('Payment updated.')
    } else {
      add('payments', { ...payload, id: uid('pay'), paymentId: `ZTC-PAY-2026-${String(1100 + payments.length)}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      syncInvoicesFor(payload.studentId)
      toast.success('Payment recorded.')
    }
    setPayOpen(false)
  }

  const verifyPayment = (p: Payment) => {
    update('payments', p.id, { status: 'Paid' })
    syncInvoicesFor(p.studentId)
    toast.success(`Payment ${p.paymentId} verified.`)
  }

  const submitFee = (e: React.FormEvent) => {
    e.preventDefault()
    if (!feeForm.name || !feeForm.amount) { toast.error('Name and amount are required.'); return }
    const payload = { ...feeForm, amount: Number(feeForm.amount), programId: feeForm.programId || undefined }
    if (editingFee) { update('fees', editingFee.id, payload); toast.success('Fee structure updated.') }
    else { add('fees', { ...payload, id: uid('fee'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); toast.success('Fee structure created.') }
    setFeeOpen(false)
  }

  const submitDiscount = (e: React.FormEvent) => {
    e.preventDefault()
    if (!discountForm.studentId || !discountForm.name || !discountForm.amount) { toast.error('Student, name and amount are required.'); return }
    const payload = { ...discountForm, amount: Number(discountForm.amount), isPercentage: discountForm.isPercentage === 'true' || discountForm.isPercentage === true }
    if (editingDiscount) { update('discounts', editingDiscount.id, payload); toast.success('Discount updated.') }
    else { add('discounts', { ...payload, id: uid('dis'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as Discount); toast.success('Discount applied.') }
    setDiscountOpen(false)
  }

  const generateInvoice = () => {
    if (!invoiceStudentId) { toast.error('Select a student.'); return }
    const student = students.find(s => s.id === invoiceStudentId)
    if (!student) return
    const studentFees = fees.filter(f => !f.programId || f.programId === student.programId)
    const studentDiscounts = discounts.filter(d => d.studentId === invoiceStudentId && d.status === 'Active' && d.academicYear === settings.academicYear)
    const items = studentFees.map(f => ({ description: f.name, amount: f.amount }))
    const totalAmount = items.reduce((s, i) => s + i.amount, 0)
    const discountAmount = studentDiscounts.reduce((s, d) => s + (d.isPercentage ? Math.round(totalAmount * d.amount / 100) : d.amount), 0)
    const netAmount = Math.max(0, totalAmount - discountAmount)
    const paidAmount = payments.filter(p => p.studentId === invoiceStudentId && p.status !== 'Pending').reduce((s, p) => s + p.amount, 0)
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    const penalty = calcPenalty(dueDate, paidAmount, netAmount, settings.finance?.penaltyPerDay ?? PENALTY_RATE_PER_DAY)
    const existing = invoices.find(i => i.studentId === invoiceStudentId && i.academicYear === settings.academicYear && i.semester === settings.semester)
    const invoiceData = { items, totalAmount, discountAmount, netAmount, paidAmount, dueDate, penaltyAmount: penalty, status: (paidAmount >= netAmount ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Unpaid') as Invoice['status'], academicYear: settings.academicYear, semester: settings.semester }
    if (existing) { update('invoices', existing.id, invoiceData); syncInvoicesFor(invoiceStudentId); toast.success('Invoice updated.') }
    else { add('invoices', { ...invoiceData, id: uid('inv'), invoiceId: `ZTC-INV-${String(1000 + invoices.length + 1)}`, studentId: invoiceStudentId, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as Invoice); syncInvoicesFor(invoiceStudentId); toast.success('Invoice generated.') }
    setInvoiceOpen(false)
  }

  const applyPenalties = () => {
    let count = 0
    overdueInvoices.forEach(inv => {
      const penalty = calcPenalty(inv.dueDate, inv.paidAmount, inv.netAmount, settings.finance?.penaltyPerDay ?? PENALTY_RATE_PER_DAY)
      if (penalty > inv.penaltyAmount) {
        update('invoices', inv.id, { penaltyAmount: penalty })
        count++
      }
    })
    toast.success(count > 0 ? `Penalties updated for ${count} overdue invoice${count > 1 ? 's' : ''}.` : 'All penalties are up to date.')
  }

  const createInstallmentPlan = (e: React.FormEvent) => {
    e.preventDefault()
    const invoice = invoices.find(i => i.id === installForm.invoiceId)
    if (!invoice) { toast.error('Select an invoice.'); return }
    const count = Number(installForm.count)
    const perInstallment = Math.ceil(invoice.netAmount / count)
    const installments = Array.from({ length: count }, (_, i) => ({
      dueDate: new Date(Date.now() + (i + 1) * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      amount: i === count - 1 ? invoice.netAmount - perInstallment * (count - 1) : perInstallment,
      status: 'Pending' as const,
    }))
    add('installmentPlans', {
      id: uid('ipl'), planId: `ZTC-IPL-${String(1000 + installmentPlans.length + 1)}`,
      studentId: invoice.studentId, invoiceId: invoice.id,
      totalAmount: invoice.netAmount, installments,
      academicYear: invoice.academicYear, semester: invoice.semester, status: 'Active',
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    } as InstallmentPlan)
    toast.success(`Installment plan created with ${count} payments.`)
    setInstallmentOpen(false)
  }

  const payInstallment = (planId: string, index: number) => {
    const plan = installmentPlans.find(p => p.id === planId)
    if (!plan) return
    const updated = plan.installments.map((inst, i) => i === index ? { ...inst, status: 'Paid' as const } : inst)
    const allPaid = updated.every(i => i.status === 'Paid')
    update('installmentPlans', planId, { installments: updated, status: allPaid ? 'Completed' : 'Active' })
    toast.success('Installment marked as paid.')
  }

  const paymentColumns = [
    { key: 'paymentId', header: 'Payment', render: (p: Payment) => <div><p className="font-medium">{p.paymentId}</p><p className="text-xs text-muted-foreground">{formatDate(p.date)}</p></div> },
    ...(!isStudent ? [{ key: 'student', header: 'Student', render: (p: Payment) => <div><p className="font-medium">{sName(p.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(p.studentId)}</p></div> }] : []),
    { key: 'feeType', header: 'Fee Type' },
    { key: 'amount', header: 'Amount', render: (p: Payment) => formatCurrency(p.amount) },
    { key: 'method', header: 'Method' },
    { key: 'status', header: 'Status', render: (p: Payment) => <Badge variant={statusVariant(p.status)}>{p.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (p: Payment) => (
      <div className="flex gap-1">
        <button onClick={() => setReceipt(p)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground" title="Receipt"><Printer size={16} /></button>
        {!isStudent && <><button onClick={() => { setEditingPay(p); setPayForm({ ...p }); setPayOpen(true) }} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16} /></button><button onClick={() => { setConfirmId(p.id); setConfirmType('payments') }} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16} /></button></>}
      </div>
    )},
  ]

  const feeColumns = [
    { key: 'name', header: 'Fee Name', render: (f: FeeStructure) => <div><p className="font-medium">{f.name}</p><p className="text-xs text-muted-foreground">{f.type}</p></div> },
    { key: 'program', header: 'Program', render: (f: FeeStructure) => progName(f.programId) },
    { key: 'amount', header: 'Amount', render: (f: FeeStructure) => formatCurrency(f.amount) },
    { key: 'semester', header: 'Semester' },
    { key: 'academicYear', header: 'Year' },
    { key: 'actions', header: 'Actions', render: (f: FeeStructure) => <div className="flex gap-1"><button onClick={() => { setEditingFee(f); setFeeForm({ ...f, programId: f.programId || '' }); setFeeOpen(true) }} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16} /></button><button onClick={() => { setConfirmId(f.id); setConfirmType('fees') }} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16} /></button></div> },
  ]

  const discountColumns = [
    { key: 'student', header: 'Student', render: (d: Discount) => <div><p className="font-medium">{sName(d.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(d.studentId)}</p></div> },
    { key: 'name', header: 'Name', render: (d: Discount) => <div><p className="font-medium">{d.name}</p><Badge variant="info">{d.type}</Badge></div> },
    { key: 'amount', header: 'Amount', render: (d: Discount) => <span>{d.isPercentage ? `${d.amount}%` : formatCurrency(d.amount)}</span> },
    { key: 'reason', header: 'Reason' },
    { key: 'status', header: 'Status', render: (d: Discount) => <Badge variant={statusVariant(d.status)}>{d.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (d: Discount) => <div className="flex gap-1"><button onClick={() => { setEditingDiscount(d); setDiscountForm({ ...d }); setDiscountOpen(true) }} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16} /></button><button onClick={() => { setConfirmId(d.id); setConfirmType('discounts') }} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16} /></button></div> },
  ]

  const invoiceColumns = [
    { key: 'invoiceId', header: 'Invoice', render: (i: Invoice) => <div><p className="font-medium">{i.invoiceId}</p><p className="text-xs text-muted-foreground">{i.semester} · {i.academicYear}</p></div> },
    ...(!isStudent ? [{ key: 'student', header: 'Student', render: (i: Invoice) => <div><p className="font-medium">{sName(i.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(i.studentId)}</p></div> }] : []),
    { key: 'net', header: 'Net Amount', render: (i: Invoice) => formatCurrency(i.netAmount) },
    { key: 'paid', header: 'Paid', render: (i: Invoice) => <span className="text-emerald-600">{formatCurrency(i.paidAmount)}</span> },
    { key: 'penalty', header: 'Penalty', render: (i: Invoice) => i.penaltyAmount > 0 ? <span className="text-red-600">+{formatCurrency(i.penaltyAmount)}</span> : <span className="text-muted-foreground">—</span> },
    { key: 'balance', header: 'Balance', render: (i: Invoice) => { const bal = (i.netAmount + i.penaltyAmount) - i.paidAmount; return <span className={bal > 0 ? 'text-red-600 font-medium' : 'text-emerald-600'}>{formatCurrency(Math.max(0, bal))}</span> } },
    { key: 'due', header: 'Due Date', render: (i: Invoice) => <span className={new Date(i.dueDate) < new Date() && i.status !== 'Paid' ? 'text-red-600' : ''}>{formatDate(i.dueDate)}</span> },
    { key: 'status', header: 'Status', render: (i: Invoice) => <Badge variant={statusVariant(i.status)}>{i.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (i: Invoice) => <button onClick={() => setViewInvoice(i)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Printer size={16} /></button> },
  ]

  const statementStudent = students.find(s => s.id === statementStudentId)
  const statementPayments = payments.filter(p => p.studentId === statementStudentId)
  const statementInvoices = invoices.filter(i => i.studentId === statementStudentId)
  const statementDiscounts = discounts.filter(d => d.studentId === statementStudentId && d.status === 'Active')
  const statementPaid = statementPayments.filter(p => p.status !== 'Pending').reduce((s, p) => s + p.amount, 0)
  const statementNet = statementInvoices.reduce((s, i) => s + i.netAmount, 0)
  const statementBalance = Math.max(0, statementNet - statementPaid)
  const statementPenalty = statementInvoices.reduce((s, i) => s + (i.penaltyAmount || 0), 0)

  const tabs = isStudent
    ? ['overview', 'payments', 'invoices', 'installments', 'statement'] as const
    : ['overview', 'payments', 'fees', 'discounts', 'invoices', 'installments', 'verify', 'statement'] as const

  const tabLabels: Record<string, string> = {
    overview: 'Overview', payments: 'Payments', fees: 'Fee Structures',
    discounts: 'Discounts & Scholarships', invoices: 'Invoices',
    installments: 'Installment Plans', verify: 'Verify Transactions', statement: 'Financial Statement'
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance & Payments"
        description="Manage fee structures, invoices, payments, discounts, and financial statements."
        breadcrumbs={[{ label: 'Home' }, { label: 'Finance' }]}
        action={
          tab === 'payments' && !isStudent ? <><Button variant="outline" onClick={() => { downloadCSV('zion-payments.csv', filteredPayments.map(p => ({ Payment_ID: p.paymentId, Student: sName(p.studentId), Fee_Type: p.feeType, Amount: p.amount, Date: p.date, Method: p.method, Status: p.status }))); toast.success('Exported.') }}><Download size={16} />Export CSV</Button><Button onClick={() => { setEditingPay(null); setPayForm({ ...emptyPayment, studentId: students[0]?.id || '', reference: `TXN-${Date.now().toString().slice(-6)}` }); setPayOpen(true) }}><Plus size={16} />Record Payment</Button></> :
          tab === 'fees' ? <Button onClick={() => { setEditingFee(null); setFeeForm(emptyFee); setFeeOpen(true) }}><Plus size={16} />Add Fee Structure</Button> :
          tab === 'discounts' ? <Button onClick={() => { setEditingDiscount(null); setDiscountForm({ ...emptyDiscount, studentId: students[0]?.id || '', approvedBy: session?.name || '' }); setDiscountOpen(true) }}><Plus size={16} />Add Discount</Button> :
          tab === 'invoices' && !isStudent ? <><Button variant="outline" onClick={applyPenalties}><AlertCircle size={16} />Apply Penalties</Button><Button onClick={() => setInvoiceOpen(true)}><Plus size={16} />Generate Invoice</Button></> :
          tab === 'installments' && !isStudent ? <Button onClick={() => setInstallmentOpen(true)}><Plus size={16} />Create Plan</Button> :
          undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title={isStudent ? 'Total Fees' : 'Total Expected'} value={formatCurrency(expected)} icon={Wallet} tone="blue" />
        <StatCard title="Total Collected" value={formatCurrency(totalCollected)} icon={TrendingUp} tone="green" />
        <StatCard title="Outstanding" value={formatCurrency(outstanding)} icon={AlertCircle} tone="rose" />
        <StatCard title={isStudent ? 'My Payments' : 'Pending Verification'} value={isStudent ? myPayments.length : pendingPayments.length} icon={Receipt} tone="amber" />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {tabs.map(key => (
          <button key={key} onClick={() => setTab(key as any)} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
            {tabLabels[key]}
            {key === 'verify' && pendingPayments.length > 0 && <span className="ml-2 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">{pendingPayments.length}</span>}
            {key === 'invoices' && overdueInvoices.length > 0 && <span className="ml-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">{overdueInvoices.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          {!isStudent && (
          <Card>
            <CardHeader><CardTitle>Revenue Collection</CardTitle><CardDescription>Monthly collections overview (ETB).</CardDescription></CardHeader>
            <CardContent className="h-72">
              {revenueData.length === 0 ? (
                <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No confirmed collections yet.</p>
              ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="month" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip formatter={(v) => formatCurrency(Number(v))} /><Legend /><Area type="monotone" dataKey="collected" stroke="#2563eb" fill="#2563eb" fillOpacity={0.12} /></AreaChart>
              </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
          )}
          <div className="grid gap-4 xl:grid-cols-3">
            <Card>
              <CardHeader><CardTitle>Payment Methods</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {activeMethods.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No payment method activity yet.</p>}
                {activeMethods.map(method => {
                  const amount = myPayments.filter(p => p.method === method).reduce((s, p) => s + p.amount, 0)
                  const count = myPayments.filter(p => p.method === method).length
                  return <div key={method} className="flex items-center justify-between border-b border-border/60 pb-3 last:border-0 last:pb-0"><div><p className="text-sm font-medium">{method}</p><p className="text-xs text-muted-foreground">{count} transactions</p></div><span className="text-sm font-medium">{formatCurrency(amount)}</span></div>
                })}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Fee Collections by Type</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {activeFeeTypes.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No collections recorded yet.</p>}
                {activeFeeTypes.map(type => {
                  const amount = myPayments.filter(p => p.feeType === type && p.status !== 'Pending').reduce((s, p) => s + p.amount, 0)
                  return amount > 0 ? <div key={type} className="flex items-center justify-between border-b border-border/60 pb-3 last:border-0 last:pb-0"><span className="text-sm">{type}</span><span className="text-sm font-medium">{formatCurrency(amount)}</span></div> : null
                })}
              </CardContent>
            </Card>
            {!isStudent && (
              <Card>
                <CardHeader><CardTitle>Scholarships & Discounts</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {(activeDiscountTypes.length > 0 ? activeDiscountTypes : (['Scholarship', 'Discount', 'Waiver'] as Array<Discount['type']>)).map(type => {
                    const count = discounts.filter(d => d.type === type && d.status === 'Active').length
                    const amount = discounts.filter(d => d.type === type && d.status === 'Active').reduce((s, d) => s + d.amount, 0)
                    return <div key={type} className="flex items-center justify-between border-b border-border/60 pb-3 last:border-0 last:pb-0"><div><p className="text-sm font-medium">{type}</p><p className="text-xs text-muted-foreground">{count} students</p></div><span className="text-sm font-medium">{formatCurrency(amount)}</span></div>
                  })}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <DataTable data={filteredPayments} columns={paymentColumns} searchPlaceholder="Search payments..." searchKeys={['paymentId', 'feeType', 'method', 'status']} filters={[{ key: 'status', label: 'All Statuses', value: statusFilter, onChange: setStatusFilter, options: ['Paid', 'Partial', 'Pending'].map(s => ({ label: s, value: s })) }]} />
      )}

      {tab === 'fees' && (
        <DataTable data={fees} columns={feeColumns} searchPlaceholder="Search fee structures..." searchKeys={['name', 'type', 'semester']} />
      )}

      {tab === 'discounts' && (
        <DataTable data={discounts} columns={discountColumns} searchPlaceholder="Search discounts..." searchKeys={['name', 'type', 'reason', 'status']} />
      )}

      {tab === 'invoices' && (
        <DataTable data={myInvoices} columns={invoiceColumns} searchPlaceholder="Search invoices..." searchKeys={['invoiceId', 'status']} />
      )}

      {tab === 'installments' && (
        <div className="space-y-4">
          {installmentPlans.filter(p => !isStudent || p.studentId === session?.userId).map(plan => {
            const invoice = invoices.find(i => i.id === plan.invoiceId)
            return (
              <Card key={plan.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-sm">{plan.planId} · {sName(plan.studentId)}</CardTitle>
                      <CardDescription>{invoice?.invoiceId} · {plan.semester} · {formatCurrency(plan.totalAmount)} total</CardDescription>
                    </div>
                    <Badge variant={statusVariant(plan.status)}>{plan.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">#</th><th className="py-2 pr-4">Due Date</th><th className="py-2 pr-4">Amount</th><th className="py-2">Status</th>{!isStudent && <th className="py-2">Action</th>}</tr></thead>
                      <tbody>
                        {plan.installments.map((inst, i) => (
                          <tr key={i} className="border-b border-border/60">
                            <td className="py-3 pr-4">{i + 1}</td>
                            <td className="py-3 pr-4">{formatDate(inst.dueDate)}</td>
                            <td className="py-3 pr-4">{formatCurrency(inst.amount)}</td>
                            <td className="py-3 pr-4"><Badge variant={inst.status === 'Paid' ? 'success' : 'warning'}>{inst.status}</Badge></td>
                            {!isStudent && <td className="py-3">{inst.status === 'Pending' && <Button size="sm" variant="outline" onClick={() => payInstallment(plan.id, i)}>Mark Paid</Button>}</td>}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )
          })}
          {installmentPlans.filter(p => !isStudent || p.studentId === session?.userId).length === 0 && (
            <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">No installment plans created yet.</CardContent></Card>
          )}
        </div>
      )}

      {tab === 'verify' && !isStudent && (
        <Card>
          <CardHeader><CardTitle>Pending Transactions</CardTitle><CardDescription>Review and verify payment transactions awaiting confirmation.</CardDescription></CardHeader>
          <CardContent>
            {pendingPayments.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No pending transactions.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Payment ID</th><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">Fee Type</th><th className="py-2 pr-4">Amount</th><th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Date</th><th className="py-2">Actions</th></tr></thead>
                  <tbody>
                    {pendingPayments.map(p => (
                      <tr key={p.id} className="border-b border-border/60">
                        <td className="py-3 pr-4 font-medium">{p.paymentId}</td>
                        <td className="py-3 pr-4"><p className="font-medium">{sName(p.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(p.studentId)}</p></td>
                        <td className="py-3 pr-4">{p.feeType}</td>
                        <td className="py-3 pr-4 font-medium">{formatCurrency(p.amount)}</td>
                        <td className="py-3 pr-4">{p.method}</td>
                        <td className="py-3 pr-4">{formatDate(p.date)}</td>
                        <td className="py-3">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => verifyPayment(p)} className="text-emerald-600 border-emerald-200 hover:bg-emerald-50"><CheckCircle size={14} />Verify</Button>
                            <Button size="sm" variant="outline" onClick={() => { update('payments', p.id, { status: 'Pending' }); syncInvoicesFor(p.studentId) }} className="text-red-600 border-red-200 hover:bg-red-50"><XCircle size={14} />Reject</Button>                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'statement' && (
        <div className="space-y-4">
          {!isStudent && (
            <div className="w-72">
              <Label>Select Student</Label>
              <Select value={statementStudentId} onChange={e => setStatementStudentId(e.target.value)}>
                <option value="">Select student</option>
                {students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}
              </Select>
            </div>
          )}
          {statementStudentId && statementStudent && (
            <div className="rounded-lg border border-border p-6 bg-card space-y-6">
              <div className="flex items-start justify-between border-b pb-4">
                <div>
                  <h3 className="text-lg font-bold">{settings.collegeName}</h3>
                  <p className="text-sm text-muted-foreground">Student Financial Statement</p>
                  <p className="text-sm text-muted-foreground">{settings.academicYear} · {settings.semester}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{statementStudent.firstName} {statementStudent.lastName}</p>
                  <p className="text-sm text-muted-foreground">{statementStudent.studentId}</p>
                  <Button variant="outline" size="sm" className="mt-2" onClick={() => window.print()}><Printer size={14} />Print</Button>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-4 text-sm">
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">Total Invoiced</p><p className="text-xl font-semibold">{formatCurrency(statementNet)}</p></div>
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/20 p-3"><p className="text-muted-foreground">Total Paid</p><p className="text-xl font-semibold text-emerald-600">{formatCurrency(statementPaid)}</p></div>
                <div className="rounded-lg bg-red-50 dark:bg-red-950/20 p-3"><p className="text-muted-foreground">Penalty</p><p className="text-xl font-semibold text-red-600">{formatCurrency(statementPenalty)}</p></div>
                <div className={`rounded-lg p-3 ${statementBalance > 0 ? 'bg-amber-50 dark:bg-amber-950/20' : 'bg-emerald-50 dark:bg-emerald-950/20'}`}><p className="text-muted-foreground">Balance Due</p><p className={`text-xl font-semibold ${statementBalance > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{formatCurrency(statementBalance + statementPenalty)}</p></div>
              </div>
              {statementDiscounts.length > 0 && (
                <div>
                  <p className="font-semibold text-sm mb-2">Discounts & Scholarships</p>
                  <div className="space-y-2">
                    {statementDiscounts.map(d => <div key={d.id} className="flex justify-between text-sm border-b border-border/60 pb-2"><span>{d.name} ({d.type})</span><span className="text-emerald-600">-{d.isPercentage ? `${d.amount}%` : formatCurrency(d.amount)}</span></div>)}
                  </div>
                </div>
              )}
              <div>
                <p className="font-semibold text-sm mb-2">Payment History</p>
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Date</th><th className="py-2 pr-4">Payment ID</th><th className="py-2 pr-4">Type</th><th className="py-2 pr-4">Method</th><th className="py-2 pr-4">Amount</th><th className="py-2">Status</th></tr></thead>
                  <tbody>
                    {statementPayments.map(p => <tr key={p.id} className="border-b border-border/60"><td className="py-2 pr-4">{formatDate(p.date)}</td><td className="py-2 pr-4">{p.paymentId}</td><td className="py-2 pr-4">{p.feeType}</td><td className="py-2 pr-4">{p.method}</td><td className="py-2 pr-4">{formatCurrency(p.amount)}</td><td className="py-2"><Badge variant={statusVariant(p.status)}>{p.status}</Badge></td></tr>)}
                    {statementPayments.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-muted-foreground">No payments recorded.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {!statementStudentId && !isStudent && <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">Select a student to view their financial statement.</CardContent></Card>}
        </div>
      )}

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><div><DialogTitle>{editingPay ? 'Edit Payment' : 'Record Payment'}</DialogTitle><DialogDescription>Record a student payment transaction.</DialogDescription></div><DialogClose onClose={() => setPayOpen(false)} /></DialogHeader>
          <form onSubmit={submitPayment} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label>Student *</Label><Select value={payForm.studentId} onChange={e => setPayForm({ ...payForm, studentId: e.target.value })} required><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
              <div><Label>Fee Type *</Label><Select value={payForm.feeType} onChange={e => setPayForm({ ...payForm, feeType: e.target.value })}><option>Tuition Fee</option><option>Registration Fee</option><option>Examination Fee</option><option>Laboratory Fee</option><option>Library & ICT Fee</option><option>Transportation Fee</option><option>Accommodation Fee</option><option>Other</option></Select></div>
              <div><Label>Amount (ETB) *</Label><Input type="number" min={0} value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} required /></div>
              <div><Label>Date</Label><Input type="date" value={payForm.date} onChange={e => setPayForm({ ...payForm, date: e.target.value })} /></div>
              <div><Label>Method</Label><Select value={payForm.method} onChange={e => setPayForm({ ...payForm, method: e.target.value })}><option>Cash</option><option>Bank Transfer</option><option>Mobile Money</option></Select></div>
              <div><Label>Reference</Label><Input value={payForm.reference} onChange={e => setPayForm({ ...payForm, reference: e.target.value })} /></div>
              <div><Label>Status</Label><Select value={payForm.status} onChange={e => setPayForm({ ...payForm, status: e.target.value })}><option>Paid</option><option>Partial</option><option>Pending</option></Select></div>
              <div><Label>Academic Year</Label><Select value={payForm.academicYear} onChange={e => setPayForm({ ...payForm, academicYear: e.target.value })}><option>2026/2027</option><option>2025/2026</option></Select></div>
              <div><Label>Semester</Label><Select value={payForm.semester} onChange={e => setPayForm({ ...payForm, semester: e.target.value })}><option>Semester I</option><option>Semester II</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setPayOpen(false)}>Cancel</Button><Button type="submit">{editingPay ? 'Save Changes' : 'Record Payment'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={feeOpen} onOpenChange={setFeeOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><div><DialogTitle>{editingFee ? 'Edit Fee Structure' : 'Add Fee Structure'}</DialogTitle><DialogDescription>Configure a fee item for student billing.</DialogDescription></div><DialogClose onClose={() => setFeeOpen(false)} /></DialogHeader>
          <form onSubmit={submitFee} className="space-y-4">
            <div><Label>Fee Name *</Label><Input value={feeForm.name} onChange={e => setFeeForm({ ...feeForm, name: e.target.value })} required /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Type</Label><Select value={feeForm.type} onChange={e => setFeeForm({ ...feeForm, type: e.target.value })}>{FEE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</Select></div>
              <div><Label>Amount (ETB) *</Label><Input type="number" min={0} value={feeForm.amount} onChange={e => setFeeForm({ ...feeForm, amount: e.target.value })} required /></div>
              <div><Label>Program</Label><Select value={feeForm.programId} onChange={e => setFeeForm({ ...feeForm, programId: e.target.value })}><option value="">All Programs</option>{programs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></div>
              <div><Label>Academic Year</Label><Select value={feeForm.academicYear} onChange={e => setFeeForm({ ...feeForm, academicYear: e.target.value })}><option>2026/2027</option><option>2025/2026</option></Select></div>
              <div><Label>Semester</Label><Select value={feeForm.semester} onChange={e => setFeeForm({ ...feeForm, semester: e.target.value })}><option>Semester I</option><option>Semester II</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setFeeOpen(false)}>Cancel</Button><Button type="submit">{editingFee ? 'Save Changes' : 'Add Fee Structure'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={discountOpen} onOpenChange={setDiscountOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><div><DialogTitle>{editingDiscount ? 'Edit Discount' : 'Add Discount / Scholarship'}</DialogTitle><DialogDescription>Apply a discount or scholarship to a student.</DialogDescription></div><DialogClose onClose={() => setDiscountOpen(false)} /></DialogHeader>
          <form onSubmit={submitDiscount} className="space-y-4">
            <div><Label>Student *</Label><Select value={discountForm.studentId} onChange={e => setDiscountForm({ ...discountForm, studentId: e.target.value })} required><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Type</Label><Select value={discountForm.type} onChange={e => setDiscountForm({ ...discountForm, type: e.target.value })}><option>Scholarship</option><option>Discount</option><option>Waiver</option></Select></div>
              <div><Label>Name *</Label><Input value={discountForm.name} onChange={e => setDiscountForm({ ...discountForm, name: e.target.value })} required /></div>
              <div><Label>Amount *</Label><Input type="number" min={0} value={discountForm.amount} onChange={e => setDiscountForm({ ...discountForm, amount: e.target.value })} required /></div>
              <div><Label>Amount Type</Label><Select value={String(discountForm.isPercentage)} onChange={e => setDiscountForm({ ...discountForm, isPercentage: e.target.value === 'true' })}><option value="false">Fixed (ETB)</option><option value="true">Percentage (%)</option></Select></div>
              <div><Label>Academic Year</Label><Select value={discountForm.academicYear} onChange={e => setDiscountForm({ ...discountForm, academicYear: e.target.value })}><option>2026/2027</option><option>2025/2026</option></Select></div>
              <div><Label>Status</Label><Select value={discountForm.status} onChange={e => setDiscountForm({ ...discountForm, status: e.target.value })}><option>Active</option><option>Inactive</option></Select></div>
              <div className="sm:col-span-2"><Label>Reason</Label><Input value={discountForm.reason} onChange={e => setDiscountForm({ ...discountForm, reason: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Approved By</Label><Input value={discountForm.approvedBy} onChange={e => setDiscountForm({ ...discountForm, approvedBy: e.target.value })} /></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setDiscountOpen(false)}>Cancel</Button><Button type="submit">{editingDiscount ? 'Save Changes' : 'Apply Discount'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={invoiceOpen} onOpenChange={setInvoiceOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Generate Invoice</DialogTitle><DialogDescription>Generate an invoice based on fee structures and discounts.</DialogDescription></div><DialogClose onClose={() => setInvoiceOpen(false)} /></DialogHeader>
          <div className="space-y-4">
            <div><Label>Student *</Label><Select value={invoiceStudentId} onChange={e => setInvoiceStudentId(e.target.value)}><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
            {invoiceStudentId && (() => {
              const student = students.find(s => s.id === invoiceStudentId)
              const studentFees = fees.filter(f => !f.programId || f.programId === student?.programId)
              const studentDisc = discounts.filter(d => d.studentId === invoiceStudentId && d.status === 'Active')
              const total = studentFees.reduce((s, f) => s + f.amount, 0)
              const disc = studentDisc.reduce((s, d) => s + (d.isPercentage ? Math.round(total * d.amount / 100) : d.amount), 0)
              return (
                <div className="rounded-lg bg-muted/40 p-3 text-sm space-y-1">
                  {studentFees.map(f => <div key={f.id} className="flex justify-between"><span>{f.name}</span><span>{formatCurrency(f.amount)}</span></div>)}
                  {disc > 0 && <div className="flex justify-between text-emerald-600 border-t pt-1"><span>Discount</span><span>-{formatCurrency(disc)}</span></div>}
                  <div className="flex justify-between font-semibold border-t pt-1"><span>Net Amount</span><span>{formatCurrency(Math.max(0, total - disc))}</span></div>
                </div>
              )
            })()}
            <div className="flex justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={() => setInvoiceOpen(false)}>Cancel</Button><Button onClick={generateInvoice}>Generate</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={installmentOpen} onOpenChange={setInstallmentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Create Installment Plan</DialogTitle><DialogDescription>Split an invoice into equal installment payments.</DialogDescription></div><DialogClose onClose={() => setInstallmentOpen(false)} /></DialogHeader>
          <form onSubmit={createInstallmentPlan} className="space-y-4">
            <div><Label>Invoice *</Label><Select value={installForm.invoiceId} onChange={e => setInstallForm({ ...installForm, invoiceId: e.target.value })} required><option value="">Select invoice</option>{invoices.filter(i => i.status !== 'Paid').map(i => <option key={i.id} value={i.id}>{i.invoiceId} · {sName(i.studentId)} · {formatCurrency(i.netAmount)}</option>)}</Select></div>
            <div><Label>Number of Installments</Label><Select value={String(installForm.count)} onChange={e => setInstallForm({ ...installForm, count: Number(e.target.value) })}><option value="2">2 payments</option><option value="3">3 payments</option><option value="4">4 payments</option><option value="6">6 payments</option></Select></div>
            {installForm.invoiceId && (() => {
              const inv = invoices.find(i => i.id === installForm.invoiceId)
              if (!inv) return null
              const per = Math.ceil(inv.netAmount / installForm.count)
              return <div className="rounded-lg bg-muted/40 p-3 text-sm"><p className="font-medium mb-1">Payment schedule:</p>{Array.from({ length: installForm.count }, (_, i) => <div key={i} className="flex justify-between"><span>Payment {i + 1} (Month {i + 1})</span><span>{formatCurrency(i === installForm.count - 1 ? inv.netAmount - per * (installForm.count - 1) : per)}</span></div>)}</div>
            })()}
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setInstallmentOpen(false)}>Cancel</Button><Button type="submit">Create Plan</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewInvoice} onOpenChange={v => !v && setViewInvoice(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader><div><DialogTitle>Invoice · {viewInvoice?.invoiceId}</DialogTitle><DialogDescription>Due: {formatDate(viewInvoice?.dueDate || '')}</DialogDescription></div><DialogClose onClose={() => setViewInvoice(null)} /></DialogHeader>
          {viewInvoice && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border p-5 text-sm space-y-3">
                <div className="flex justify-between border-b pb-3"><div><p className="font-bold">{settings.collegeName}</p><p className="text-xs text-muted-foreground">{settings.address}</p></div><div className="text-right"><p className="font-semibold">{sName(viewInvoice.studentId)}</p><p className="text-xs text-muted-foreground">{sCode(viewInvoice.studentId)}</p><p className="text-xs text-muted-foreground">{viewInvoice.semester} · {viewInvoice.academicYear}</p></div></div>
                {viewInvoice.items.map((item, i) => <div key={i} className="flex justify-between border-b border-border/40 py-1"><span>{item.description}</span><span>{formatCurrency(item.amount)}</span></div>)}
                {viewInvoice.discountAmount > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{formatCurrency(viewInvoice.discountAmount)}</span></div>}
                <div className="flex justify-between font-semibold border-t pt-2"><span>Net Amount</span><span>{formatCurrency(viewInvoice.netAmount)}</span></div>
                {viewInvoice.penaltyAmount > 0 && <div className="flex justify-between text-red-600"><span>Penalty (overdue)</span><span>+{formatCurrency(viewInvoice.penaltyAmount)}</span></div>}
                <div className="flex justify-between text-emerald-600"><span>Amount Paid</span><span>{formatCurrency(viewInvoice.paidAmount)}</span></div>
                <div className="flex justify-between font-bold text-red-600 border-t pt-2"><span>Balance Due</span><span>{formatCurrency(Math.max(0, viewInvoice.netAmount + viewInvoice.penaltyAmount - viewInvoice.paidAmount))}</span></div>
                <Badge variant={statusVariant(viewInvoice.status)}>{viewInvoice.status}</Badge>
              </div>
              <div className="flex justify-end"><Button variant="outline" onClick={() => window.print()}><Printer size={16} />Print</Button></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!receipt} onOpenChange={v => !v && setReceipt(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader><div><DialogTitle>Payment Receipt</DialogTitle><DialogDescription>{receipt?.paymentId}</DialogDescription></div><DialogClose onClose={() => setReceipt(null)} /></DialogHeader>
          {receipt && (
            <div className="space-y-4">
              <div className="rounded-lg border border-border p-6 bg-white text-slate-900 text-sm">
                <div className="flex items-start justify-between border-b pb-4 mb-4"><div><h3 className="text-lg font-bold">{settings.collegeName}</h3><p className="text-xs text-slate-500">{settings.address}</p><p className="text-xs text-slate-500">{settings.phone} · {settings.email}</p></div><div className="text-right"><p className="font-semibold">Official Receipt</p><p className="text-xs text-slate-500">{receipt.paymentId}</p></div></div>
                {[['Student', sName(receipt.studentId)], ['Fee Type', receipt.feeType], ['Amount', formatCurrency(receipt.amount)], ['Date', formatDate(receipt.date)], ['Method', receipt.method], ['Reference', receipt.reference], ['Status', receipt.status], ['Academic Period', `${receipt.academicYear} · ${receipt.semester}`]].map(([k, v]) => <div key={k} className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-500">{k}</span><span className="font-medium">{v}</span></div>)}
                <div className="mt-4 flex justify-between text-xs text-slate-500"><span>Issued by {settings.collegeName}</span><span>Thank you</span></div>
              </div>
              <div className="flex justify-end"><Button variant="outline" onClick={() => window.print()}><Printer size={16} />Print</Button></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={v => !v && setConfirmId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Delete Record</DialogTitle><DialogDescription>This record will be permanently removed.</DialogDescription></div><DialogClose onClose={() => setConfirmId(null)} /></DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { if (confirmId) { const removedPayment = confirmType === 'payments' ? payments.find(x => x.id === confirmId) : null; remove(confirmType, confirmId); if (removedPayment) syncInvoicesFor(removedPayment.studentId); toast.success('Deleted.'); setConfirmId(null) } }}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
