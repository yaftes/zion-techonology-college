import { useState, useMemo } from 'react'
import { useAppStore } from '@/stores/app.store'
import { CreditCard, DollarSign, AlertCircle, Calendar, Filter, Download, ExternalLink } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { chapaService, ChapaService } from '@/services/chapa.service'
import type { Student, Invoice, Payment } from '@/types'

type PaymentFilter = 'all' | 'monthly' | 'semester'
type StatusFilter = 'all' | 'unpaid' | 'overdue' | 'partial' | 'paid'

export default function PaymentsPage() {
  const currentSession = useAppStore(s => s.settings.currentSession)
  const students = useAppStore(s => s.students)
  const invoices = useAppStore(s => s.invoices)
  const payments = useAppStore(s => s.payments)
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [selectedChild, setSelectedChild] = useState<string>('') // For parents


  const isParent = currentSession?.role === 'Parent'
  const isStudent = currentSession?.role === 'Student'

  // Get parent data if logged in as parent
  const parents = useAppStore(s => s.parents)
  const currentParent = useMemo(() => {
    if (!isParent || !currentSession) return null
    return parents.find(p => p.id === currentSession.userId)
  }, [isParent, currentSession, parents])

  const studentIds = useMemo(() => {
    if (isStudent) {
      return [currentSession?.userId]
    }
    if (isParent && currentParent) {
      // Use the parent's studentIds array
      if (selectedChild) {
        return [selectedChild]
      }
      return currentParent.studentIds
    }
    return []
  }, [isStudent, isParent, currentSession, currentParent, selectedChild])

  const children = useMemo(() => {
    if (!isParent || !currentParent) return []
    // Get students based on parent's studentIds
    return students.filter((s: Student) => currentParent.studentIds.includes(s.id))
  }, [isParent, currentParent, students])

  // Filter invoices for the student(s)
  const filteredInvoices = useMemo(() => {
    let filtered = invoices.filter((inv: Invoice) => studentIds.includes(inv.studentId))

    // Filter by payment type
    if (paymentFilter === 'monthly') {
      filtered = filtered.filter((inv: Invoice) => 
        inv.items.some(item => item.description.toLowerCase().includes('month'))
      )
    } else if (paymentFilter === 'semester') {
      filtered = filtered.filter((inv: Invoice) => 
        inv.items.some(item => 
          item.description.toLowerCase().includes('semester') ||
          item.description.toLowerCase().includes('tuition')
        )
      )
    }

    // Filter by status
    if (statusFilter === 'unpaid') {
      filtered = filtered.filter((inv: Invoice) => inv.status === 'Unpaid')
    } else if (statusFilter === 'overdue') {
      filtered = filtered.filter((inv: Invoice) => 
        inv.status !== 'Paid' && new Date(inv.dueDate) < new Date()
      )
    } else if (statusFilter === 'partial') {
      filtered = filtered.filter((inv: Invoice) => inv.status === 'Partial')
    } else if (statusFilter === 'paid') {
      filtered = filtered.filter((inv: Invoice) => inv.status === 'Paid')
    }

    return filtered.sort((a: Invoice, b: Invoice) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [invoices, studentIds, paymentFilter, statusFilter])

  // Calculate summary stats
  const stats = useMemo(() => {
    const userInvoices = invoices.filter((inv: Invoice) => studentIds.includes(inv.studentId))
    const totalOutstanding = userInvoices
      .filter((inv: Invoice) => inv.status !== 'Paid')
      .reduce((sum: number, inv: Invoice) => sum + (inv.netAmount - inv.paidAmount), 0)
    
    const totalOverdue = userInvoices
      .filter((inv: Invoice) => inv.status !== 'Paid' && new Date(inv.dueDate) < new Date())
      .reduce((sum: number, inv: Invoice) => sum + (inv.netAmount - inv.paidAmount), 0)
    
    const totalPaid = userInvoices
      .filter((inv: Invoice) => inv.status === 'Paid')
      .reduce((sum: number, inv: Invoice) => sum + inv.netAmount, 0)

    return { totalOutstanding, totalOverdue, totalPaid }
  }, [invoices, studentIds])

  const getStudent = (studentId: string) => students.find((s: Student) => s.id === studentId)

  const getStatusColor = (invoice: Invoice) => {
    if (invoice.status === 'Paid') return 'bg-green-100 text-green-800'
    if (invoice.status === 'Partial') return 'bg-yellow-100 text-yellow-800'
    if (new Date(invoice.dueDate) < new Date()) return 'bg-red-100 text-red-800'
    return 'bg-blue-100 text-blue-800'
  }

  const getStatusLabel = (invoice: Invoice) => {
    if (invoice.status === 'Paid') return 'Paid'
    if (invoice.status === 'Partial') return 'Partially Paid'
    if (new Date(invoice.dueDate) < new Date()) return 'Overdue'
    return 'Unpaid'
  }

  const handlePayment = async (invoice: Invoice) => {
    const amount = invoice.netAmount - invoice.paidAmount
    
    const chapaUrl = `https://dashboard.chapa.co/`
    window.open(chapaUrl, '_blank')
    
    toast.info(`Amount to pay: ETB ${amount.toLocaleString()}. Opening Chapa...`)
  }
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Payments</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {isParent ? "Manage your children's fee payments" : "View and pay your fees"}
          </p>
        </div>
        <CreditCard className="w-8 h-8 text-indigo-600" />
      </div>

      {/* Parent: Child Selector */}
      {isParent && children.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Select Child
          </label>
          <select
            value={selectedChild}
            onChange={(e) => setSelectedChild(e.target.value)}
            className="w-full md:w-64 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">All Children</option>
            {children.map((child: Student) => (
              <option key={child.id} value={child.id}>
                {child.firstName} {child.middleName} {child.lastName} ({child.studentId})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Outstanding</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                ETB {stats.totalOutstanding.toLocaleString()}
              </p>
            </div>
            <DollarSign className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Overdue</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                ETB {stats.totalOverdue.toLocaleString()}
              </p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Paid</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                ETB {stats.totalPaid.toLocaleString()}
              </p>
            </div>
            <Calendar className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Filters:</span>
          </div>

          <div className="flex flex-wrap gap-4">
            <div>
              <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Payment Type</label>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
              >
                <option value="all">All Types</option>
                <option value="monthly">Monthly</option>
                <option value="semester">Semester</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-sm"
              >
                <option value="all">All Status</option>
                <option value="unpaid">Unpaid</option>
                <option value="overdue">Overdue</option>
                <option value="partial">Partially Paid</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Invoices List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Invoices</h2>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">No invoices found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredInvoices.map((invoice: Invoice) => {
              const student = getStudent(invoice.studentId)
              const isOverdue = invoice.status !== 'Paid' && new Date(invoice.dueDate) < new Date()
              const remainingAmount = invoice.netAmount - invoice.paidAmount

              return (
                <div key={invoice.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    {/* Invoice Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-lg font-semibold text-gray-900 dark:text-white">
                          {invoice.invoiceId}
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice)}`}>
                          {getStatusLabel(invoice)}
                        </span>
                      </div>

                      {isParent && student && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                          Student: {student.firstName} {student.middleName} {student.lastName} ({student.studentId})
                        </p>
                      )}

                      <div className="space-y-1 mb-2">
                        {invoice.items.map((item, idx) => (
                          <p key={idx} className="text-sm text-gray-700 dark:text-gray-300">
                            • {item.description}: ETB {item.amount.toLocaleString()}
                          </p>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <span>Academic Year: {invoice.academicYear}</span>
                        <span>Semester: {invoice.semester}</span>
                        <span className={isOverdue ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                          Due: {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                        </span>
                      </div>
                    </div>

                    {/* Amount & Actions */}
                    <div className="flex flex-col items-end gap-3 min-w-[200px]">
                      <div className="text-right">
                        {invoice.status !== 'Paid' && (
                          <>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Amount Due</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white">
                              ETB {remainingAmount.toLocaleString()}
                            </p>
                          </>
                        )}
                        {invoice.status === 'Partial' && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Paid: ETB {invoice.paidAmount.toLocaleString()} / {invoice.netAmount.toLocaleString()}
                          </p>
                        )}
                        {invoice.status === 'Paid' && (
                          <>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Total Paid</p>
                            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                              ETB {invoice.netAmount.toLocaleString()}
                            </p>
                          </>
                        )}
                        {invoice.discountAmount > 0 && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                            Discount: ETB {invoice.discountAmount.toLocaleString()}
                          </p>
                        )}
                        {invoice.penaltyAmount > 0 && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                            Penalty: ETB {invoice.penaltyAmount.toLocaleString()}
                          </p>
                        )}
                      </div>

                      {invoice.status !== 'Paid' && (
                        <button
                          onClick={() => handlePayment(invoice)}
                          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Pay with Chapa
                        </button>
                      )}

                      {invoice.status === 'Paid' && (
                        <button
                          onClick={() => alert('Receipt download feature coming soon')}
                          className="flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          Receipt
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Payment History */}
      {payments.filter((p: Payment) => studentIds.includes(p.studentId)).length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Payments</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Reference</th>
                  {isParent && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Student</th>}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Fee Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Method</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {payments
                  .filter((p: Payment) => studentIds.includes(p.studentId))
                  .sort((a: Payment, b: Payment) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 10)
                  .map((payment: Payment) => {
                    const student = getStudent(payment.studentId)
                    return (
                      <tr key={payment.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                        <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                          {format(new Date(payment.date), 'MMM dd, yyyy')}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{payment.reference}</td>
                        {isParent && (
                          <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                            {student ? `${student.firstName} ${student.lastName}` : 'N/A'}
                          </td>
                        )}
                        <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{payment.feeType}</td>
                        <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{payment.method}</td>
                        <td className="px-6 py-4 text-sm text-right font-medium text-gray-900 dark:text-white">
                          ETB {payment.amount.toLocaleString()}
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
