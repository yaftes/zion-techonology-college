import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Printer, Download } from 'lucide-react'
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
import { formatCurrency, formatDate, uid, downloadCSV } from '@/lib/utils'
import type { Payment } from '@/types'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'

const empty = { studentId:'', feeType:'Tuition Fee', amount:0, date: new Date().toISOString().slice(0,10), method:'Cash', reference:'', status:'Paid', semester:'Semester I', academicYear:'2026/2027' }

export function FinancePage() {
  const { payments, students, settings, add, update, remove } = useAppStore()
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState<Payment|null>(null); const [form, setForm] = useState<any>(empty); const [confirmId, setConfirmId] = useState<string|null>(null)
  const [statusFilter, setStatusFilter] = useState(''); const [receipt, setReceipt] = useState<Payment|null>(null)

  const filtered = useMemo(()=>payments.filter(p=>!statusFilter||p.status===statusFilter),[payments,statusFilter])
  const sName = (id:string)=>{const s=students.find(x=>x.id===id); return s?`${s.firstName} ${s.lastName}`:'—'}
  const openAdd = () => { setEditing(null); setForm({...empty, studentId:students[0]?.id||'', reference:`TXN-${Date.now().toString().slice(-6)}`}); setOpen(true) }
  const openEdit = (p:Payment) => { setEditing(p); setForm({...p}); setOpen(true) }
  const submit = (e:React.FormEvent) => { e.preventDefault(); if(!form.studentId||!form.amount||!form.feeType){toast.error('Student, fee type and amount are required.');return;} const payload={...form, amount:Number(form.amount)}; if(editing){update('payments',editing.id,payload); toast.success('Payment updated.')} else { add('payments',{...payload,id:uid('pay'),paymentId:`ZTC-PAY-2026-${String(1100+payments.length)}`,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}); toast.success('Payment recorded.') } setOpen(false) }

  const totalCollected = payments.filter(p=>p.status==='Paid'||p.status==='Partial').reduce((s,p)=>s+p.amount,0)
  const pending = payments.filter(p=>p.status==='Pending').reduce((s,p)=>s+p.amount,0)
  const expected = students.length * 22800
  const outstanding = Math.max(0, expected - totalCollected)

  const revenueData = [
    { month:'May', collected:185000 }, {month:'Jun', collected:240000}, {month:'Jul', collected:310000}, {month:'Aug', collected:420000}, {month:'Sep', collected:560000}, {month:'Oct', collected: totalCollected > 0 ? Math.round(totalCollected/2) : 640000}
  ]

  const columns = [
    { key:'paymentId', header:'Payment', render:(p:Payment)=><div><p className="font-medium">{p.paymentId}</p><p className="text-xs text-muted-foreground">{formatDate(p.date)}</p></div> },
    { key:'student', header:'Student', render:(p:Payment)=>sName(p.studentId) },
    { key:'feeType', header:'Fee Type' },
    { key:'amount', header:'Amount', render:(p:Payment)=>formatCurrency(p.amount) },
    { key:'method', header:'Method' },
    { key:'status', header:'Status', render:(p:Payment)=><Badge variant={statusVariant(p.status)}>{p.status}</Badge> },
    { key:'actions', header:'Actions', render:(p:Payment)=><div className="flex gap-1"><button onClick={()=>setReceipt(p)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground" title="Receipt"><Printer size={16}/></button><button onClick={()=>openEdit(p)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16}/></button><button onClick={()=>setConfirmId(p.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16}/></button></div> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title="Finance & Payments" description="Track tuition, fees, collections, and outstanding balances." breadcrumbs={[{label:'Home'},{label:'Finance & Payments'}]} action={<><Button variant="outline" onClick={()=>{downloadCSV('zion-payments.csv', filtered.map(p=>({Payment_ID:p.paymentId,Student:sName(p.studentId),Fee_Type:p.feeType,Amount:p.amount,Date:p.date,Method:p.method,Reference:p.reference,Status:p.status}))); toast.success('Payments CSV exported.')}}><Download size={16}/>Export CSV</Button><Button onClick={openAdd}><Plus size={16}/>Record Payment</Button></>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Expected</p><p className="mt-2 text-2xl font-semibold">{formatCurrency(expected)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Collected</p><p className="mt-2 text-2xl font-semibold text-emerald-600">{formatCurrency(totalCollected)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Outstanding</p><p className="mt-2 text-2xl font-semibold text-amber-600">{formatCurrency(outstanding)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Pending Entries</p><p className="mt-2 text-2xl font-semibold">{formatCurrency(pending)}</p></CardContent></Card>
      </div>

      <Card><CardHeader><CardTitle>Revenue Collection</CardTitle><CardDescription>Monthly collections overview (ETB).</CardDescription></CardHeader><CardContent className="h-72">
        <ResponsiveContainer width="100%" height="100%"><AreaChart data={revenueData}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="month" tick={{fontSize:12}} /><YAxis tick={{fontSize:12}} /><Tooltip formatter={(v)=>formatCurrency(Number(v))} /><Legend /><Area type="monotone" dataKey="collected" stroke="#2563eb" fill="#2563eb" fillOpacity={0.12} /></AreaChart></ResponsiveContainer>
      </CardContent></Card>

      <DataTable data={filtered} columns={columns} searchPlaceholder="Search payments..." searchKeys={['paymentId','feeType','method','reference','status']} filters={[{key:'status',label:'All Statuses',value:statusFilter,onChange:setStatusFilter,options:['Paid','Partial','Pending'].map(s=>({label:s,value:s}))}]} />

      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-2xl"><DialogHeader><div><DialogTitle>{editing?'Edit Payment':'Record Payment'}</DialogTitle><DialogDescription>Record a student payment transaction.</DialogDescription></div><DialogClose onClose={()=>setOpen(false)}/></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label>Student *</Label><Select value={form.studentId} onChange={e=>setForm({...form,studentId:e.target.value})} required><option value="">Select student</option>{students.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
            <div><Label>Fee Type *</Label><Select value={form.feeType} onChange={e=>setForm({...form,feeType:e.target.value})}><option>Tuition Fee</option><option>Registration Fee</option><option>Laboratory Fee</option><option>Library & ICT Fee</option><option>Other</option></Select></div>
            <div><Label>Amount (ETB) *</Label><Input type="number" min={0} value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} required/></div>
            <div><Label>Payment Date</Label><Input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></div>
            <div><Label>Method</Label><Select value={form.method} onChange={e=>setForm({...form,method:e.target.value})}><option>Cash</option><option>Bank Transfer</option><option>Mobile Money</option></Select></div>
            <div><Label>Reference</Label><Input value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})}/></div>
            <div><Label>Status</Label><Select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Paid</option><option>Partial</option><option>Pending</option></Select></div>
            <div><Label>Academic Year</Label><Select value={form.academicYear} onChange={e=>setForm({...form,academicYear:e.target.value})}><option>2026/2027</option><option>2025/2026</option></Select></div>
            <div><Label>Semester</Label><Select value={form.semester} onChange={e=>setForm({...form,semester:e.target.value})}><option>Semester I</option><option>Semester II</option></Select></div>
          </div>
          <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button type="submit">{editing?'Save Changes':'Record Payment'}</Button></div>
        </form></DialogContent></Dialog>

      <Dialog open={!!receipt} onOpenChange={(v)=>!v&&setReceipt(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader><div><DialogTitle>Payment Receipt</DialogTitle><DialogDescription>Printable payment receipt.</DialogDescription></div><DialogClose onClose={()=>setReceipt(null)} /></DialogHeader>
          {receipt && (
            <div className="space-y-4">
              <div id="receipt-area" className="rounded-lg border border-border p-6 bg-white text-slate-900">
                <div className="flex items-start justify-between border-b pb-4">
                  <div><h3 className="text-lg font-bold">{settings.collegeName}</h3><p className="text-xs text-slate-500">{settings.address}</p><p className="text-xs text-slate-500">{settings.phone} · {settings.email}</p></div>
                  <div className="text-right"><p className="text-sm font-semibold">Official Receipt</p><p className="text-xs text-slate-500">{receipt.paymentId}</p></div>
                </div>
                <div className="mt-4 grid gap-2 text-sm">
                  {[['Student', sName(receipt.studentId)],['Fee Type', receipt.feeType],['Amount', formatCurrency(receipt.amount)],['Date', formatDate(receipt.date)],['Method', receipt.method],['Reference', receipt.reference],['Status', receipt.status],['Academic Period', `${receipt.academicYear} · ${receipt.semester}`]].map(([k,v])=>(<div key={k} className="flex justify-between border-b border-slate-100 py-1"><span className="text-slate-500">{k}</span><span className="font-medium">{v}</span></div>))}
                </div>
                <div className="mt-6 flex justify-between text-xs text-slate-500"><span>Issued by Zion Technology College</span><span>Thank you</span></div>
              </div>
              <div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>window.print()}><Printer size={16}/>Print</Button></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={(v)=>!v&&setConfirmId(null)}><DialogContent className="max-w-md"><DialogHeader><div><DialogTitle>Delete Payment</DialogTitle><DialogDescription>Remove this payment record.</DialogDescription></div><DialogClose onClose={()=>setConfirmId(null)}/></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmId(null)}>Cancel</Button><Button variant="destructive" onClick={()=>{if(confirmId){remove('payments',confirmId);toast.success('Payment deleted.');setConfirmId(null)}}}>Delete</Button></div></DialogContent></Dialog>
    </div>
  )
}
