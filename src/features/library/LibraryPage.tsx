import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, BookOpen, BookCheck, AlertCircle, Library } from 'lucide-react'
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
import { formatDate, uid } from '@/lib/utils'
import type { Book, BorrowRecord } from '@/types'

const FINE_PER_DAY = 5
const CATEGORIES = ['Programming', 'Networking', 'Business', 'Accounting', 'Engineering', 'Mathematics', 'Science', 'Literature', 'Other']

const emptyBook = {
  title: '', author: '', publisher: '', isbn: '',
  category: 'Programming', totalCopies: 1, availableCopies: 1, status: 'Available',
}

const emptyIssue = {
  studentId: '',
  bookId: '',
  borrowDate: new Date().toISOString().slice(0, 10),
  dueDate: '',
}

function calcOverdueDays(dueDate: string, returnDate?: string): number {
  const due = new Date(dueDate).getTime()
  const compared = returnDate ? new Date(returnDate).getTime() : Date.now()
  const diff = Math.floor((compared - due) / (1000 * 60 * 60 * 24))
  return Math.max(0, diff)
}

function calcFine(dueDate: string, returnDate?: string): number {
  return calcOverdueDays(dueDate, returnDate) * FINE_PER_DAY
}

export function LibraryPage() {
  const { books, borrowRecords, students, add, update, remove } = useAppStore()

  const [tab, setTab] = useState<'books' | 'issue' | 'records'>('books')
  const [bookOpen, setBookOpen] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [bookForm, setBookForm] = useState<any>(emptyBook)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [issueForm, setIssueForm] = useState<any>(emptyIssue)
  const [statusFilter, setStatusFilter] = useState('')

  const totalBooks = books.reduce((s, b) => s + b.totalCopies, 0)
  const totalAvailable = books.reduce((s, b) => s + b.availableCopies, 0)
  const totalBorrowed = borrowRecords.filter(r => r.status === 'Borrowed' || r.status === 'Overdue').length
  const totalOverdue = borrowRecords.filter(r => r.status === 'Overdue').length

  const syncedRecords = useMemo(() =>
    borrowRecords.map(r => {
      if (r.status === 'Returned') return r
      const overdue = calcOverdueDays(r.dueDate) > 0
      return { ...r, status: overdue ? 'Overdue' : 'Borrowed', fine: calcFine(r.dueDate) } as BorrowRecord
    }),
    [borrowRecords]
  )

  const filteredRecords = useMemo(() =>
    syncedRecords.filter(r => !statusFilter || r.status === statusFilter),
    [syncedRecords, statusFilter]
  )

  const getStudent = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }
  const getStudentCode = (id: string) => students.find(x => x.id === id)?.studentId || '—'
  const getBook = (id: string) => books.find(x => x.id === id)

  const openAddBook = () => {
    setEditingBook(null)
    setBookForm({ ...emptyBook })
    setBookOpen(true)
  }

  const openEditBook = (b: Book) => {
    setEditingBook(b)
    setBookForm({ ...b })
    setBookOpen(true)
  }

  const submitBook = (e: React.FormEvent) => {
    e.preventDefault()
    if (!bookForm.title || !bookForm.author) {
      toast.error('Title and author are required.')
      return
    }
    const total = Number(bookForm.totalCopies)
    const available = Number(bookForm.availableCopies)
    if (available > total) {
      toast.error('Available copies cannot exceed total copies.')
      return
    }
    const payload = {
      ...bookForm,
      totalCopies: total,
      availableCopies: available,
      status: available > 0 ? 'Available' : 'Out of Stock',
    }
    if (editingBook) {
      update('books', editingBook.id, payload)
      toast.success('Book updated.')
    } else {
      add('books', {
        ...payload,
        id: uid('bk'),
        bookId: `ZTC-BK-${String(1000 + books.length + 1)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      toast.success('Book added to library.')
    }
    setBookOpen(false)
  }

  const deleteBook = () => {
    if (!confirmId) return
    const borrowed = borrowRecords.some(r => r.bookId === confirmId && r.status !== 'Returned')
    if (borrowed) {
      toast.error('Cannot delete a book that has unreturned copies.')
      setConfirmId(null)
      return
    }
    remove('books', confirmId)
    toast.success('Book removed from library.')
    setConfirmId(null)
  }

  const issueBook = (e: React.FormEvent) => {
    e.preventDefault()
    if (!issueForm.studentId || !issueForm.bookId || !issueForm.dueDate) {
      toast.error('Student, book, and due date are required.')
      return
    }
    const book = books.find(b => b.id === issueForm.bookId)
    if (!book) { toast.error('Book not found.'); return }
    if (book.availableCopies < 1) {
      toast.error('No available copies of this book.')
      return
    }
    const alreadyBorrowed = borrowRecords.some(
      r => r.studentId === issueForm.studentId && r.bookId === issueForm.bookId && r.status !== 'Returned'
    )
    if (alreadyBorrowed) {
      toast.error('This student already has an unreturned copy of this book.')
      return
    }
    add('borrowRecords', {
      id: uid('brw'),
      borrowId: `ZTC-BRW-${String(1000 + borrowRecords.length + 1)}`,
      bookId: issueForm.bookId,
      studentId: issueForm.studentId,
      borrowDate: issueForm.borrowDate,
      dueDate: issueForm.dueDate,
      status: 'Borrowed',
      fine: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as BorrowRecord)
    update('books', book.id, {
      availableCopies: book.availableCopies - 1,
      status: book.availableCopies - 1 === 0 ? 'Out of Stock' : 'Available',
    })
    toast.success(`Book issued to ${getStudent(issueForm.studentId)}.`)
    setIssueForm({ ...emptyIssue, borrowDate: new Date().toISOString().slice(0, 10) })
  }

  const returnBook = (record: BorrowRecord) => {
    const today = new Date().toISOString().slice(0, 10)
    const fine = calcFine(record.dueDate, today)
    const overdue = calcOverdueDays(record.dueDate, today)
    update('borrowRecords', record.id, {
      returnDate: today,
      status: 'Returned',
      fine,
    })
    const book = books.find(b => b.id === record.bookId)
    if (book) {
      update('books', book.id, {
        availableCopies: book.availableCopies + 1,
        status: 'Available',
      })
    }
    if (overdue > 0) {
      toast.warning(`Book returned. Fine: ETB ${fine} (${overdue} days overdue).`)
    } else {
      toast.success('Book returned successfully. No fine.')
    }
  }

  const bookColumns = [
    {
      key: 'title', header: 'Book',
      render: (b: Book) => (
        <div>
          <p className="font-medium text-foreground">{b.title}</p>
          <p className="text-xs text-muted-foreground">{b.bookId} · {b.isbn || 'No ISBN'}</p>
        </div>
      ),
    },
    { key: 'author', header: 'Author' },
    { key: 'publisher', header: 'Publisher' },
    { key: 'category', header: 'Category', render: (b: Book) => <Badge variant="info">{b.category}</Badge> },
    {
      key: 'copies', header: 'Copies',
      render: (b: Book) => (
        <div className="text-sm">
          <span className="font-medium text-emerald-600">{b.availableCopies}</span>
          <span className="text-muted-foreground"> / {b.totalCopies}</span>
          <p className="text-xs text-muted-foreground">available</p>
        </div>
      ),
    },
    {
      key: 'status', header: 'Status',
      render: (b: Book) => <Badge variant={b.status === 'Available' ? 'success' : 'danger'}>{b.status}</Badge>,
    },
    {
      key: 'actions', header: 'Actions',
      render: (b: Book) => (
        <div className="flex gap-1">
          <button onClick={() => openEditBook(b)} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground">
            <Pencil size={16} />
          </button>
          <button onClick={() => setConfirmId(b.id)} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600">
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ]

  const recordColumns = [
    {
      key: 'borrowId', header: 'Borrow ID',
      render: (r: BorrowRecord) => (
        <div>
          <p className="font-medium">{r.borrowId}</p>
          <p className="text-xs text-muted-foreground">{formatDate(r.borrowDate)}</p>
        </div>
      ),
    },
    {
      key: 'student', header: 'Student',
      render: (r: BorrowRecord) => (
        <div>
          <p className="font-medium">{getStudent(r.studentId)}</p>
          <p className="text-xs text-muted-foreground">{getStudentCode(r.studentId)}</p>
        </div>
      ),
    },
    {
      key: 'book', header: 'Book',
      render: (r: BorrowRecord) => <span>{getBook(r.bookId)?.title || '—'}</span>,
    },
    { key: 'dueDate', header: 'Due Date', render: (r: BorrowRecord) => formatDate(r.dueDate) },
    {
      key: 'returnDate', header: 'Returned',
      render: (r: BorrowRecord) => r.returnDate ? formatDate(r.returnDate) : <span className="text-muted-foreground">—</span>,
    },
    {
      key: 'fine', header: 'Fine (ETB)',
      render: (r: BorrowRecord) => (
        <span className={r.fine > 0 ? 'font-medium text-red-600' : 'text-muted-foreground'}>
          {r.fine > 0 ? `ETB ${r.fine}` : '—'}
        </span>
      ),
    },
    {
      key: 'status', header: 'Status',
      render: (r: BorrowRecord) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge>,
    },
    {
      key: 'actions', header: 'Actions',
      render: (r: BorrowRecord) =>
        r.status !== 'Returned' ? (
          <Button size="sm" variant="outline" onClick={() => returnBook(r)}>Return</Button>
        ) : (
          <span className="text-xs text-muted-foreground">Returned</span>
        ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library Management"
        description="Manage books, issue copies to students, and track returns and overdue fines."
        breadcrumbs={[{ label: 'Home' }, { label: 'Library' }]}
        action={tab === 'books' ? <Button onClick={openAddBook}><Plus size={16} />Add Book</Button> : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Books" value={totalBooks} icon={Library} tone="blue" />
        <StatCard title="Available Copies" value={totalAvailable} icon={BookCheck} tone="green" />
        <StatCard title="Currently Borrowed" value={totalBorrowed} icon={BookOpen} tone="amber" />
        <StatCard title="Overdue" value={totalOverdue} icon={AlertCircle} tone="rose" />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {(['books', 'issue', 'records'] as const).map(key => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
          >
            {key === 'books' ? 'Books Catalog' : key === 'issue' ? 'Issue Book' : 'Borrow Records'}
          </button>
        ))}
      </div>

      {tab === 'books' && (
        <DataTable
          data={books}
          columns={bookColumns}
          searchPlaceholder="Search by title, author, ISBN..."
          searchKeys={['title', 'author', 'isbn', 'category', 'bookId']}
          filters={[{ key: 'category', label: 'All Categories', value: '', onChange: () => {}, options: CATEGORIES.map(c => ({ label: c, value: c })) }]}
        />
      )}

      {tab === 'issue' && (
        <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Issue a Book</CardTitle>
              <CardDescription>Select a student and an available book to issue. Available copies will decrease by one automatically.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={issueBook} className="space-y-4">
                <div>
                  <Label>Student *</Label>
                  <Select value={issueForm.studentId} onChange={e => setIssueForm({ ...issueForm, studentId: e.target.value })} required>
                    <option value="">Select student</option>
                    {students.map(s => (
                      <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Book *</Label>
                  <Select value={issueForm.bookId} onChange={e => setIssueForm({ ...issueForm, bookId: e.target.value })} required>
                    <option value="">Select book</option>
                    {books.map(b => (
                      <option key={b.id} value={b.id} disabled={b.availableCopies === 0}>
                        {b.title} — {b.availableCopies} available
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Borrow Date *</Label>
                  <Input type="date" value={issueForm.borrowDate} onChange={e => setIssueForm({ ...issueForm, borrowDate: e.target.value })} required />
                </div>
                <div>
                  <Label>Due Date *</Label>
                  <Input type="date" value={issueForm.dueDate} min={issueForm.borrowDate} onChange={e => setIssueForm({ ...issueForm, dueDate: e.target.value })} required />
                </div>
                <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                  Late return fine: <span className="font-medium text-foreground">ETB {FINE_PER_DAY} per day</span> after due date.
                </div>
                <Button type="submit" className="w-full">Issue Book</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Currently Borrowed</CardTitle>
              <CardDescription>Books that have not yet been returned.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="py-2 pr-4">Student</th>
                      <th className="py-2 pr-4">Book</th>
                      <th className="py-2 pr-4">Due Date</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {syncedRecords.filter(r => r.status !== 'Returned').map(r => (
                      <tr key={r.id} className="border-b border-border/60">
                        <td className="py-3 pr-4">
                          <p className="font-medium">{getStudent(r.studentId)}</p>
                          <p className="text-xs text-muted-foreground">{getStudentCode(r.studentId)}</p>
                        </td>
                        <td className="py-3 pr-4">{getBook(r.bookId)?.title || '—'}</td>
                        <td className="py-3 pr-4">{formatDate(r.dueDate)}</td>
                        <td className="py-3"><Badge variant={statusVariant(r.status)}>{r.status}</Badge></td>
                      </tr>
                    ))}
                    {syncedRecords.filter(r => r.status !== 'Returned').length === 0 && (
                      <tr><td colSpan={4} className="py-10 text-center text-muted-foreground">No books currently borrowed.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'records' && (
        <DataTable
          data={filteredRecords}
          columns={recordColumns}
          searchPlaceholder="Search by student or borrow ID..."
          searchKeys={['borrowId', 'studentId', 'status']}
          filters={[{ key: 'status', label: 'All Statuses', value: statusFilter, onChange: setStatusFilter, options: ['Borrowed', 'Returned', 'Overdue'].map(s => ({ label: s, value: s })) }]}
        />
      )}

      <Dialog open={bookOpen} onOpenChange={setBookOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div>
              <DialogTitle>{editingBook ? 'Edit Book' : 'Add New Book'}</DialogTitle>
              <DialogDescription>{editingBook ? 'Update book details.' : 'Enter the book details to add it to the library catalog.'}</DialogDescription>
            </div>
            <DialogClose onClose={() => setBookOpen(false)} />
          </DialogHeader>
          <form onSubmit={submitBook} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Title *</Label>
                <Input value={bookForm.title} onChange={e => setBookForm({ ...bookForm, title: e.target.value })} required />
              </div>
              <div>
                <Label>Author *</Label>
                <Input value={bookForm.author} onChange={e => setBookForm({ ...bookForm, author: e.target.value })} required />
              </div>
              <div>
                <Label>Publisher</Label>
                <Input value={bookForm.publisher} onChange={e => setBookForm({ ...bookForm, publisher: e.target.value })} />
              </div>
              <div>
                <Label>ISBN</Label>
                <Input value={bookForm.isbn} onChange={e => setBookForm({ ...bookForm, isbn: e.target.value })} placeholder="e.g. 978-3-16-148410-0" />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={bookForm.category} onChange={e => setBookForm({ ...bookForm, category: e.target.value })}>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </Select>
              </div>
              <div>
                <Label>Total Copies</Label>
                <Input type="number" min={1} value={bookForm.totalCopies} onChange={e => setBookForm({ ...bookForm, totalCopies: e.target.value })} />
              </div>
              <div>
                <Label>Available Copies</Label>
                <Input type="number" min={0} max={bookForm.totalCopies} value={bookForm.availableCopies} onChange={e => setBookForm({ ...bookForm, availableCopies: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setBookOpen(false)}>Cancel</Button>
              <Button type="submit">{editingBook ? 'Save Changes' : 'Add Book'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={v => !v && setConfirmId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div>
              <DialogTitle>Delete Book</DialogTitle>
              <DialogDescription>This book will be permanently removed from the catalog. This cannot be undone.</DialogDescription>
            </div>
            <DialogClose onClose={() => setConfirmId(null)} />
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={deleteBook}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
