import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, BookOpen, BookCheck, AlertCircle, Library, Download, AlertTriangle, FileSpreadsheet, Printer, Search } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge, statusVariant } from '@/components/ui/badge'
import { DataTable } from '@/components/common/DataTable'
import { StatCard } from '@/components/common/StatCard'
import { formatDate, uid, downloadCSV, downloadExcel, printReportPDF } from '@/lib/utils'
import type { Book, BorrowRecord } from '@/types'

const DEFAULT_FINE_PER_DAY = 5
const DAMAGE_FINE = 500
const LOST_FINE = 1000

const DEFAULT_CATEGORIES = [
  'Programming', 'Networking', 'Business', 'Accounting', 'Engineering',
  'Mathematics', 'Science', 'Literature', 'History', 'Law', 'Medicine', 'Other',
]

const emptyBook = {
  title: '', author: '', publisher: '', isbn: '',
  category: 'Programming', totalCopies: 1, availableCopies: 1, status: 'Available',
  edition: '', language: 'English', shelfLocation: '', description: '',
}

function calcOverdueDays(dueDate: string, returnDate?: string): number {
  const due = new Date(dueDate).getTime()
  const compared = returnDate ? new Date(returnDate).getTime() : Date.now()
  return Math.max(0, Math.floor((compared - due) / (1000 * 60 * 60 * 24)))
}

export function LibraryPage() {
  const { books, borrowRecords, students, settings, add, update, remove, updateSettings } = useAppStore()
  const session = settings.currentSession
  const isStudent = session?.role === 'Student'
  const isLibrarian = session?.role === 'Librarian'
  const canManage = !isStudent

  const finePerDay: number = (settings as any).libraryFinePerDay ?? DEFAULT_FINE_PER_DAY

  const [tab, setTab] = useState<'catalog' | 'issue' | 'records' | 'authors' | 'categories' | 'incidents' | 'reports' | 'settings'>('catalog')
  const [bookOpen, setBookOpen] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [bookForm, setBookForm] = useState<any>(emptyBook)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [confirmType, setConfirmType] = useState<'book' | 'category'>('book')
  const [issueForm, setIssueForm] = useState({ studentId: '', bookId: '', borrowDate: new Date().toISOString().slice(0, 10), dueDate: '', notes: '' })
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [incidentTypeFilter, setIncidentTypeFilter] = useState('')
  const [incidentOpen, setIncidentOpen] = useState(false)
  const [incidentForm, setIncidentForm] = useState({ borrowRecordId: '', type: 'Damaged', note: '' })
  const [newCategory, setNewCategory] = useState('')
  const [editingCategory, setEditingCategory] = useState<{ old: string; val: string } | null>(null)
  const [catalogSearch, setCatalogSearch] = useState('')
  const [authorSearch, setAuthorSearch] = useState('')

  const categories: string[] = useMemo(() => {
    const stored: string[] = (settings as any).libraryCategories ?? DEFAULT_CATEGORIES
    const fromBooks = books.map(b => b.category).filter(c => !stored.includes(c))
    return [...new Set([...stored, ...fromBooks])].sort()
  }, [settings, books])

  const saveCategories = (cats: string[]) => {
    updateSettings({ libraryCategories: cats } as any)
  }

  const syncedRecords = useMemo(() =>
    borrowRecords.map(r => {
      if (r.status === 'Returned' || r.status === 'Lost' || r.status === 'Damaged') return r
      const days = calcOverdueDays(r.dueDate)
      return { ...r, status: days > 0 ? 'Overdue' as const : 'Borrowed' as const, fine: days * finePerDay }
    }), [borrowRecords, finePerDay])

  const myRecords = useMemo(() =>
    isStudent && session ? syncedRecords.filter(r => r.studentId === session.userId) : syncedRecords,
    [syncedRecords, isStudent, session])

  const filteredRecords = useMemo(() =>
    myRecords.filter(r => !statusFilter || r.status === statusFilter),
    [myRecords, statusFilter])

  const activeRecords = useMemo(() =>
    syncedRecords.filter(r => r.status === 'Borrowed' || r.status === 'Overdue'),
    [syncedRecords])

  const incidentRecords = useMemo(() =>
    syncedRecords.filter(r =>
      (r.status === 'Lost' || r.status === 'Damaged') &&
      (!incidentTypeFilter || r.status === incidentTypeFilter)
    ), [syncedRecords, incidentTypeFilter])

  const totalBooks = books.reduce((s, b) => s + b.totalCopies, 0)
  const totalAvailable = books.reduce((s, b) => s + b.availableCopies, 0)
  const totalBorrowed = activeRecords.length
  const totalOverdue = syncedRecords.filter(r => r.status === 'Overdue').length
  const totalLost = syncedRecords.filter(r => r.status === 'Lost').length
  const totalDamaged = syncedRecords.filter(r => r.status === 'Damaged').length
  const totalFines = syncedRecords.reduce((s, r) => s + (r.fine || 0), 0)

  const getStudent = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }
  const getStudentCode = (id: string) => students.find(x => x.id === id)?.studentId || '—'
  const getBook = (id: string) => books.find(x => x.id === id)

  const filteredCatalog = useMemo(() => {
    let list = books
    if (categoryFilter) list = list.filter(b => b.category === categoryFilter)
    if (catalogSearch) {
      const q = catalogSearch.toLowerCase()
      list = list.filter(b =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.publisher.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.bookId.toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q)
      )
    }
    return list
  }, [books, categoryFilter, catalogSearch])

  const authorList = useMemo(() => {
    const map = new Map<string, { books: number; titles: string[] }>()
    books.forEach(b => {
      const existing = map.get(b.author) || { books: 0, titles: [] }
      map.set(b.author, { books: existing.books + b.totalCopies, titles: [...existing.titles, b.title] })
    })
    return [...map.entries()]
      .map(([author, data]) => ({ author, bookCount: data.titles.length, copyCount: data.books, titles: data.titles }))
      .filter(a => !authorSearch || a.author.toLowerCase().includes(authorSearch.toLowerCase()))
      .sort((a, b) => b.bookCount - a.bookCount)
  }, [books, authorSearch])

  const publisherList = useMemo(() => {
    const map = new Map<string, number>()
    books.forEach(b => { if (b.publisher) map.set(b.publisher, (map.get(b.publisher) || 0) + 1) })
    return [...map.entries()].map(([publisher, count]) => ({ publisher, count })).sort((a, b) => b.count - a.count)
  }, [books])

  const submitBook = (e: React.FormEvent) => {
    e.preventDefault()
    if (!bookForm.title || !bookForm.author) { toast.error('Title and author are required.'); return }
    const total = Number(bookForm.totalCopies)
    const available = Number(bookForm.availableCopies)
    if (available > total) { toast.error('Available copies cannot exceed total copies.'); return }
    const payload = { ...bookForm, totalCopies: total, availableCopies: available, status: available > 0 ? 'Available' : 'Out of Stock' }
    if (editingBook) {
      update('books', editingBook.id, payload)
      toast.success('Book updated.')
    } else {
      add('books', {
        ...payload, id: uid('bk'),
        bookId: `ZTC-BK-${String(1000 + books.length + 1)}`,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      })
      toast.success('Book added to library.')
    }
    setBookOpen(false)
  }

  const issueBook = (e: React.FormEvent) => {
    e.preventDefault()
    if (!issueForm.studentId || !issueForm.bookId || !issueForm.dueDate) { toast.error('Student, book and due date are required.'); return }
    const book = books.find(b => b.id === issueForm.bookId)
    if (!book) { toast.error('Book not found.'); return }
    if (book.availableCopies < 1) { toast.error('No available copies.'); return }
    const alreadyBorrowed = borrowRecords.some(r => r.studentId === issueForm.studentId && r.bookId === issueForm.bookId && r.status !== 'Returned' && r.status !== 'Lost')
    if (alreadyBorrowed) { toast.error('This student already has an unreturned copy of this book.'); return }
    add('borrowRecords', {
      id: uid('brw'), borrowId: `ZTC-BRW-${String(1000 + borrowRecords.length + 1)}`,
      bookId: issueForm.bookId, studentId: issueForm.studentId,
      borrowDate: issueForm.borrowDate, dueDate: issueForm.dueDate,
      status: 'Borrowed', fine: 0,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    } as BorrowRecord)
    update('books', book.id, { availableCopies: book.availableCopies - 1, status: book.availableCopies - 1 === 0 ? 'Out of Stock' : 'Available' })
    toast.success(`Book issued to ${getStudent(issueForm.studentId)}.`)
    setIssueForm({ studentId: '', bookId: '', borrowDate: new Date().toISOString().slice(0, 10), dueDate: '', notes: '' })
  }

  const returnBook = (record: BorrowRecord) => {
    const today = new Date().toISOString().slice(0, 10)
    const days = calcOverdueDays(record.dueDate, today)
    const fine = days * finePerDay
    update('borrowRecords', record.id, { returnDate: today, status: 'Returned', fine })
    const book = books.find(b => b.id === record.bookId)
    if (book) update('books', book.id, { availableCopies: book.availableCopies + 1, status: 'Available' })
    if (days > 0) toast.warning(`Book returned. Fine: ETB ${fine} (${days} days overdue).`)
    else toast.success('Book returned successfully. No fine.')
  }

  const reportIncident = (e: React.FormEvent) => {
    e.preventDefault()
    if (!incidentForm.borrowRecordId) { toast.error('Select a borrow record.'); return }
    const record = borrowRecords.find(r => r.id === incidentForm.borrowRecordId)
    if (!record) return
    const fine = incidentForm.type === 'Lost' ? LOST_FINE : DAMAGE_FINE
    update('borrowRecords', record.id, { status: incidentForm.type as BorrowRecord['status'], fine, returnDate: new Date().toISOString().slice(0, 10) })
    if (incidentForm.type === 'Lost') {
      const book = books.find(b => b.id === record.bookId)
      if (book) update('books', book.id, { totalCopies: Math.max(0, book.totalCopies - 1), status: book.availableCopies > 0 ? 'Available' : 'Out of Stock' })
    }
    toast.success(`Incident recorded. Fine applied: ETB ${fine}.`)
    setIncidentOpen(false)
    setIncidentForm({ borrowRecordId: '', type: 'Damaged', note: '' })
  }

  const exportRows = (name: string, title: string, rows: Record<string, unknown>[], format: 'csv' | 'excel' | 'pdf') => {
    if (!rows.length) { toast.error('Nothing to export.'); return }
    if (format === 'csv') downloadCSV(`${name}.csv`, rows)
    else if (format === 'excel') downloadExcel(`${name}.xlsx`, rows)
    else printReportPDF(title, rows)
    toast.success('Report exported.')
  }

  const exportButtons = (name: string, title: string, rows: Record<string, unknown>[]) => (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={() => exportRows(name, title, rows, 'csv')}><Download size={15} />CSV</Button>
      <Button variant="outline" size="sm" onClick={() => exportRows(name, title, rows, 'excel')}><FileSpreadsheet size={15} />Excel</Button>
      <Button variant="outline" size="sm" onClick={() => exportRows(name, title, rows, 'pdf')}><Printer size={15} />PDF</Button>
    </div>
  )

  const catalogExportRows = filteredCatalog.map(b => ({
    Book_ID: b.bookId, Title: b.title, Author: b.author, Publisher: b.publisher,
    ISBN: b.isbn, Category: b.category, Total_Copies: b.totalCopies,
    Available_Copies: b.availableCopies, Status: b.status,
  }))

  const borrowExportRows = syncedRecords.map(r => {
    const b = getBook(r.bookId)
    return {
      Borrow_ID: r.borrowId, Student: getStudent(r.studentId), Student_ID: getStudentCode(r.studentId),
      Book: b?.title || '—', Author: b?.author || '—', Category: b?.category || '—',
      Borrow_Date: r.borrowDate, Due_Date: r.dueDate, Return_Date: r.returnDate || '—',
      Status: r.status, Fine_ETB: r.fine,
    }
  })

  const bookColumns = [
    { key: 'title', header: 'Book', render: (b: Book) => (
      <div>
        <p className="font-medium">{b.title}</p>
        <p className="text-xs text-muted-foreground">{b.bookId} · {b.isbn || 'No ISBN'}</p>
        {(b as any).shelfLocation && <p className="text-xs text-muted-foreground">Shelf: {(b as any).shelfLocation}</p>}
      </div>
    )},
    { key: 'author', header: 'Author / Publisher', render: (b: Book) => (
      <div>
        <p className="text-sm font-medium">{b.author}</p>
        <p className="text-xs text-muted-foreground">{b.publisher || '—'}</p>
      </div>
    )},
    { key: 'category', header: 'Category', render: (b: Book) => <Badge variant="info">{b.category}</Badge> },
    { key: 'copies', header: 'Copies', render: (b: Book) => (
      <div className="text-sm">
        <span className="font-semibold text-emerald-600">{b.availableCopies}</span>
        <span className="text-muted-foreground"> / {b.totalCopies}</span>
        <p className="text-xs text-muted-foreground">available</p>
      </div>
    )},
    { key: 'status', header: 'Status', render: (b: Book) => <Badge variant={b.status === 'Available' ? 'success' : 'danger'}>{b.status}</Badge> },
    ...(canManage ? [{
      key: 'actions', header: 'Actions', render: (b: Book) => (
        <div className="flex gap-1">
          <button onClick={() => { setEditingBook(b); setBookForm({ ...emptyBook, ...b }); setBookOpen(true) }} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={16} /></button>
          <button onClick={() => { setConfirmId(b.id); setConfirmType('book') }} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={16} /></button>
        </div>
      ),
    }] : []),
  ]

  const recordColumns = [
    { key: 'borrowId', header: 'Borrow ID', render: (r: BorrowRecord) => (
      <div><p className="font-medium">{r.borrowId}</p><p className="text-xs text-muted-foreground">{formatDate(r.borrowDate)}</p></div>
    )},
    ...(!isStudent ? [{ key: 'student', header: 'Student', render: (r: BorrowRecord) => (
      <div><p className="font-medium">{getStudent(r.studentId)}</p><p className="text-xs text-muted-foreground">{getStudentCode(r.studentId)}</p></div>
    )}] : []),
    { key: 'book', header: 'Book', render: (r: BorrowRecord) => (
      <div>
        <p className="font-medium">{getBook(r.bookId)?.title || '—'}</p>
        <p className="text-xs text-muted-foreground">{getBook(r.bookId)?.author || ''}</p>
      </div>
    )},
    { key: 'dueDate', header: 'Due Date', render: (r: BorrowRecord) => (
      <span className={new Date(r.dueDate) < new Date() && r.status !== 'Returned' ? 'text-red-600 font-medium' : ''}>{formatDate(r.dueDate)}</span>
    )},
    { key: 'returnDate', header: 'Returned', render: (r: BorrowRecord) => r.returnDate ? formatDate(r.returnDate) : <span className="text-muted-foreground">—</span> },
    { key: 'fine', header: 'Fine (ETB)', render: (r: BorrowRecord) => (
      <span className={r.fine > 0 ? 'font-medium text-red-600' : 'text-muted-foreground'}>{r.fine > 0 ? `ETB ${r.fine}` : '—'}</span>
    )},
    { key: 'status', header: 'Status', render: (r: BorrowRecord) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge> },
    ...(!isStudent ? [{
      key: 'actions', header: 'Actions', render: (r: BorrowRecord) => (r.status === 'Borrowed' || r.status === 'Overdue') ? (
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={() => returnBook(r)}>Return</Button>
          <button onClick={() => { setIncidentForm({ ...incidentForm, borrowRecordId: r.id }); setIncidentOpen(true) }} className="p-1.5 rounded-md hover:bg-amber-50 text-muted-foreground hover:text-amber-600" title="Report incident"><AlertTriangle size={16} /></button>
        </div>
      ) : <span className="text-xs text-muted-foreground capitalize">{r.status}</span>
    }] : []),
  ]

  const incidentColumns = [
    { key: 'borrowId', header: 'Borrow ID', render: (r: BorrowRecord) => <div><p className="font-medium">{r.borrowId}</p><p className="text-xs text-muted-foreground">{formatDate(r.borrowDate)}</p></div> },
    { key: 'student', header: 'Student', render: (r: BorrowRecord) => <div><p className="font-medium">{getStudent(r.studentId)}</p><p className="text-xs text-muted-foreground">{getStudentCode(r.studentId)}</p></div> },
    { key: 'book', header: 'Book', render: (r: BorrowRecord) => <div><p className="font-medium">{getBook(r.bookId)?.title || '—'}</p><p className="text-xs text-muted-foreground">{getBook(r.bookId)?.author || ''}</p></div> },
    { key: 'date', header: 'Reported Date', render: (r: BorrowRecord) => formatDate(r.returnDate) },
    { key: 'fine', header: 'Fine (ETB)', render: (r: BorrowRecord) => <span className="font-medium text-red-600">ETB {r.fine}</span> },
    { key: 'status', header: 'Type', render: (r: BorrowRecord) => <Badge variant={r.status === 'Lost' ? 'danger' : 'warning'}>{r.status}</Badge> },
  ]

  const libTabs = [
    { key: 'catalog', label: 'Book Catalog' },
    ...(!isStudent ? [{ key: 'issue', label: 'Issue / Return' }] : []),
    { key: 'records', label: isStudent ? 'My Borrows' : 'Borrow Records' },
    ...(!isStudent ? [
      { key: 'authors', label: 'Authors & Publishers' },
      { key: 'categories', label: 'Categories' },
      { key: 'incidents', label: 'Lost & Damaged' },
      { key: 'reports', label: 'Reports' },
      { key: 'settings', label: 'Library Settings' },
    ] : []),
  ] as { key: string; label: string }[]

  const incidentBadge = (totalLost + totalDamaged) - ((settings as any).libraryIncidentsSeen ?? 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library Management"
        description={isStudent ? 'Browse books and view your borrowing history.' : 'Manage books, authors, categories, issue/return, incidents, and reports.'}
        breadcrumbs={[{ label: 'Home' }, { label: 'Library' }]}
        action={
          tab === 'catalog' && canManage ? (
            <div className="flex gap-2">
              {exportButtons('zion-library-catalog', 'Library Catalog', catalogExportRows)}
              <Button onClick={() => { setEditingBook(null); setBookForm({ ...emptyBook, category: categories[0] || 'Other' }); setBookOpen(true) }}><Plus size={16} />Add Book</Button>
            </div>
          ) : tab === 'records' && canManage ? (
            <div className="flex gap-2">{exportButtons('zion-borrow-records', 'Borrow Records', borrowExportRows)}</div>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Titles" value={books.length} icon={Library} tone="blue" />
        <StatCard title="Available Copies" value={totalAvailable} icon={BookCheck} tone="green" />
        {isStudent ? (
          <>
            <StatCard title="My Borrowed" value={myRecords.filter(r => r.status === 'Borrowed' || r.status === 'Overdue').length} icon={BookOpen} tone="amber" />
            <StatCard title="My Overdue" value={myRecords.filter(r => r.status === 'Overdue').length} icon={AlertCircle} tone="rose" />
          </>
        ) : (
          <>
            <StatCard title="Currently Borrowed" value={totalBorrowed} icon={BookOpen} tone="amber" />
            <StatCard title="Overdue" value={totalOverdue} icon={AlertCircle} tone="rose" />
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {libTabs.map(t => (
          <button key={t.key} onClick={() => { setTab(t.key as any); if (t.key === 'incidents') updateSettings({ libraryIncidentsSeen: totalLost + totalDamaged } as any) }}
            className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === t.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
            {t.label}
            {t.key === 'incidents' && incidentBadge > 0 && <span className="ml-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">{incidentBadge}</span>}
          </button>
        ))}
      </div>

      {tab === 'catalog' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search title, author, ISBN, publisher…" value={catalogSearch} onChange={e => setCatalogSearch(e.target.value)} />
            </div>
            <Select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="w-48">
              <option value="">All Categories</option>
              {categories.map(c => <option key={c}>{c}</option>)}
            </Select>
          </div>
          <DataTable data={filteredCatalog} columns={bookColumns} searchPlaceholder="" searchKeys={[]} />
        </div>
      )}

      {tab === 'issue' && canManage && (
        <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
          <Card>
            <CardHeader><CardTitle>Issue a Book</CardTitle><CardDescription>Select a student and an available book. Due date sets the borrowing deadline.</CardDescription></CardHeader>
            <CardContent>
              <form onSubmit={issueBook} className="space-y-4">
                <div><Label>Student *</Label><Select value={issueForm.studentId} onChange={e => setIssueForm({ ...issueForm, studentId: e.target.value })} required><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
                <div><Label>Book *</Label><Select value={issueForm.bookId} onChange={e => setIssueForm({ ...issueForm, bookId: e.target.value })} required><option value="">Select book</option>{books.map(b => <option key={b.id} value={b.id} disabled={b.availableCopies === 0}>{b.title} — {b.availableCopies} available</option>)}</Select></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><Label>Borrow Date *</Label><Input type="date" value={issueForm.borrowDate} onChange={e => setIssueForm({ ...issueForm, borrowDate: e.target.value })} required /></div>
                  <div><Label>Due Date *</Label><Input type="date" value={issueForm.dueDate} min={issueForm.borrowDate} onChange={e => setIssueForm({ ...issueForm, dueDate: e.target.value })} required /></div>
                </div>
                <div><Label>Notes</Label><Input value={issueForm.notes} onChange={e => setIssueForm({ ...issueForm, notes: e.target.value })} placeholder="Optional note" /></div>
                <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                  Overdue fine: <strong className="text-foreground">ETB {finePerDay}/day</strong> · Damaged: <strong className="text-foreground">ETB {DAMAGE_FINE}</strong> · Lost: <strong className="text-foreground">ETB {LOST_FINE}</strong>
                </div>
                <Button type="submit" className="w-full">Issue Book</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Currently Borrowed</CardTitle><CardDescription>All unreturned books with their deadlines.</CardDescription></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Student</th><th className="py-2 pr-4">Book</th><th className="py-2 pr-4">Due Date</th><th className="py-2">Status</th></tr></thead>
                  <tbody>
                    {activeRecords.map(r => (
                      <tr key={r.id} className="border-b border-border/60">
                        <td className="py-3 pr-4"><p className="font-medium">{getStudent(r.studentId)}</p><p className="text-xs text-muted-foreground">{getStudentCode(r.studentId)}</p></td>
                        <td className="py-3 pr-4">{getBook(r.bookId)?.title || '—'}</td>
                        <td className={`py-3 pr-4 ${r.status === 'Overdue' ? 'text-red-600 font-medium' : ''}`}>{formatDate(r.dueDate)}</td>
                        <td className="py-3"><Badge variant={statusVariant(r.status)}>{r.status}</Badge></td>
                      </tr>
                    ))}
                    {activeRecords.length === 0 && <tr><td colSpan={4} className="py-10 text-center text-muted-foreground">No books currently borrowed.</td></tr>}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'records' && (
        <DataTable
          data={filteredRecords} columns={recordColumns}
          searchPlaceholder="Search by borrow ID or student…" searchKeys={['borrowId', 'status']}
          filters={[{ key: 'status', label: 'All Statuses', value: statusFilter, onChange: setStatusFilter, options: ['Borrowed', 'Returned', 'Overdue', 'Lost', 'Damaged'].map(s => ({ label: s, value: s })) }]}
        />
      )}

      {tab === 'authors' && canManage && (
        <div className="space-y-4">
          <div className="flex gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search authors…" value={authorSearch} onChange={e => setAuthorSearch(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Authors</CardTitle><CardDescription>{authorList.length} authors in the catalog.</CardDescription></CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Author</th><th className="py-2 pr-4">Titles</th><th className="py-2">Total Copies</th></tr></thead>
                    <tbody>
                      {authorList.map(a => (
                        <tr key={a.author} className="border-b border-border/60">
                          <td className="py-2.5 pr-4 font-medium">{a.author}</td>
                          <td className="py-2.5 pr-4">{a.bookCount}</td>
                          <td className="py-2.5 text-muted-foreground">{a.copyCount}</td>
                        </tr>
                      ))}
                      {authorList.length === 0 && <tr><td colSpan={3} className="py-6 text-center text-muted-foreground">No authors found.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Publishers</CardTitle><CardDescription>{publisherList.length} publishers in the catalog.</CardDescription></CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Publisher</th><th className="py-2">Titles</th></tr></thead>
                    <tbody>
                      {publisherList.map(p => (
                        <tr key={p.publisher} className="border-b border-border/60">
                          <td className="py-2.5 pr-4 font-medium">{p.publisher}</td>
                          <td className="py-2.5 text-muted-foreground">{p.count}</td>
                        </tr>
                      ))}
                      {publisherList.length === 0 && <tr><td colSpan={2} className="py-6 text-center text-muted-foreground">No publishers found.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === 'categories' && canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Book Categories</CardTitle>
            <CardDescription>Add, rename, or remove categories used to classify books in the catalog.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input placeholder="New category name…" value={newCategory} onChange={e => setNewCategory(e.target.value)} className="max-w-xs" />
              <Button onClick={() => {
                const name = newCategory.trim()
                if (!name) { toast.error('Enter a category name.'); return }
                if (categories.includes(name)) { toast.error('Category already exists.'); return }
                saveCategories([...categories, name])
                setNewCategory('')
                toast.success(`Category "${name}" added.`)
              }}><Plus size={16} />Add</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Category</th><th className="py-2 pr-4">Books</th><th className="py-2 pr-4">Copies</th><th className="py-2">Actions</th></tr></thead>
                <tbody>
                  {categories.map(cat => {
                    const catBooks = books.filter(b => b.category === cat)
                    return (
                      <tr key={cat} className="border-b border-border/60">
                        <td className="py-2.5 pr-4">
                          {editingCategory?.old === cat ? (
                            <div className="flex gap-2">
                              <Input value={editingCategory.val} onChange={e => setEditingCategory({ ...editingCategory, val: e.target.value })} className="h-8 w-40" />
                              <Button size="sm" onClick={() => {
                                const newName = editingCategory.val.trim()
                                if (!newName) return
                                catBooks.forEach(b => update('books', b.id, { category: newName }))
                                saveCategories(categories.map(c => c === cat ? newName : c))
                                setEditingCategory(null)
                                toast.success('Category renamed.')
                              }}>Save</Button>
                              <Button size="sm" variant="outline" onClick={() => setEditingCategory(null)}>Cancel</Button>
                            </div>
                          ) : <span className="font-medium">{cat}</span>}
                        </td>
                        <td className="py-2.5 pr-4">{catBooks.length}</td>
                        <td className="py-2.5 pr-4">{catBooks.reduce((s, b) => s + b.totalCopies, 0)}</td>
                        <td className="py-2.5">
                          <div className="flex gap-1">
                            <button onClick={() => setEditingCategory({ old: cat, val: cat })} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><Pencil size={15} /></button>
                            <button onClick={() => {
                              if (catBooks.length > 0) { toast.error(`Cannot delete "${cat}" — ${catBooks.length} book(s) use it. Reassign them first.`); return }
                              saveCategories(categories.filter(c => c !== cat))
                              toast.success(`Category "${cat}" deleted.`)
                            }} className="p-1.5 rounded-md hover:bg-red-50 text-muted-foreground hover:text-red-600"><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'incidents' && canManage && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div><CardTitle>Lost &amp; Damaged Books</CardTitle><CardDescription>Books reported lost or damaged. Fines are applied automatically.</CardDescription></div>
              <Button onClick={() => setIncidentOpen(true)}><AlertTriangle size={16} />Report Incident</Button>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3 mb-4">
                <div className="rounded-lg bg-red-50 dark:bg-red-950/20 p-4"><p className="text-sm text-muted-foreground">Lost Books</p><p className="mt-1 text-2xl font-semibold text-red-600">{totalLost}</p><p className="text-xs text-muted-foreground">Fine: ETB {LOST_FINE} each</p></div>
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 p-4"><p className="text-sm text-muted-foreground">Damaged Books</p><p className="mt-1 text-2xl font-semibold text-amber-600">{totalDamaged}</p><p className="text-xs text-muted-foreground">Fine: ETB {DAMAGE_FINE} each</p></div>
                <div className="rounded-lg bg-muted/40 p-4"><p className="text-sm text-muted-foreground">Total Incident Fines</p><p className="mt-1 text-2xl font-semibold">ETB {(totalLost * LOST_FINE) + (totalDamaged * DAMAGE_FINE)}</p></div>
              </div>
            </CardContent>
          </Card>
          <DataTable
            data={incidentRecords} columns={incidentColumns}
            searchPlaceholder="Search incidents…" searchKeys={['borrowId', 'status']}
            filters={[{ key: 'type', label: 'All Types', value: incidentTypeFilter, onChange: setIncidentTypeFilter, options: [{ label: 'Lost', value: 'Lost' }, { label: 'Damaged', value: 'Damaged' }] }]}
          />
        </div>
      )}

      {tab === 'reports' && canManage && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Titles</p><p className="mt-2 text-2xl font-semibold">{books.length}</p></CardContent></Card>
            <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Borrow Records</p><p className="mt-2 text-2xl font-semibold">{borrowRecords.length}</p></CardContent></Card>
            <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total Fines (ETB)</p><p className="mt-2 text-2xl font-semibold text-emerald-600">ETB {totalFines}</p></CardContent></Card>
            <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Lost / Damaged</p><p className="mt-2 text-2xl font-semibold text-red-600">{totalLost + totalDamaged}</p></CardContent></Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div><CardTitle>Catalog Report</CardTitle><CardDescription>All books with availability.</CardDescription></div>
              {exportButtons('zion-library-catalog-report', 'Library Catalog Report', catalogExportRows)}
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{books.length} titles · {totalBooks} total copies · {totalAvailable} available.</CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div><CardTitle>Borrow Records Report</CardTitle><CardDescription>All borrow, return, and incident records.</CardDescription></div>
              {exportButtons('zion-borrow-records-report', 'Borrow Records Report', borrowExportRows)}
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-sm">
                {[['Borrowed', syncedRecords.filter(r => r.status === 'Borrowed').length, 'text-blue-600'],
                  ['Overdue', totalOverdue, 'text-amber-600'],
                  ['Returned', syncedRecords.filter(r => r.status === 'Returned').length, 'text-emerald-600'],
                  ['Lost', totalLost, 'text-red-600'],
                  ['Damaged', totalDamaged, 'text-orange-600']].map(([label, count, color]) => (
                  <div key={label as string} className="rounded-lg bg-muted/40 p-3">
                    <p className="text-muted-foreground">{label}</p>
                    <p className={`text-xl font-semibold ${color}`}>{count}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div><CardTitle>Books by Category</CardTitle><CardDescription>Inventory breakdown per category.</CardDescription></div>
              {exportButtons('zion-library-category-report', 'Library Category Report',
                categories.map(cat => ({
                  Category: cat,
                  Titles: books.filter(b => b.category === cat).length,
                  Total_Copies: books.filter(b => b.category === cat).reduce((s, b) => s + b.totalCopies, 0),
                  Available: books.filter(b => b.category === cat).reduce((s, b) => s + b.availableCopies, 0),
                  Borrowed: syncedRecords.filter(r => (r.status === 'Borrowed' || r.status === 'Overdue') && getBook(r.bookId)?.category === cat).length,
                })).filter(r => r.Titles > 0)
              )}
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Category</th><th className="py-2 pr-4">Titles</th><th className="py-2 pr-4">Total Copies</th><th className="py-2 pr-4">Available</th><th className="py-2 pr-4">Borrowed</th><th className="py-2">Rate</th></tr></thead>
                  <tbody>
                    {categories.filter(cat => books.some(b => b.category === cat)).map(cat => {
                      const catBooks = books.filter(b => b.category === cat)
                      const total = catBooks.reduce((s, b) => s + b.totalCopies, 0)
                      const available = catBooks.reduce((s, b) => s + b.availableCopies, 0)
                      const borrowed = syncedRecords.filter(r => (r.status === 'Borrowed' || r.status === 'Overdue') && getBook(r.bookId)?.category === cat).length
                      const rate = total > 0 ? Math.round((available / total) * 100) : 0
                      return (
                        <tr key={cat} className="border-b border-border/60">
                          <td className="py-2.5 pr-4 font-medium">{cat}</td>
                          <td className="py-2.5 pr-4">{catBooks.length}</td>
                          <td className="py-2.5 pr-4">{total}</td>
                          <td className="py-2.5 pr-4 text-emerald-600 font-medium">{available}</td>
                          <td className="py-2.5 pr-4 text-amber-600 font-medium">{borrowed}</td>
                          <td className="py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-20 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${rate}%` }} /></div>
                              <span className="text-xs text-muted-foreground">{rate}%</span>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div><CardTitle>Fine Summary</CardTitle><CardDescription>All fines accumulated across borrow records.</CardDescription></div>
              {exportButtons('zion-library-fine-report', 'Library Fine Report', [
                { Type: 'Overdue Fines', Amount_ETB: syncedRecords.filter(r => r.status === 'Returned' || r.status === 'Overdue').reduce((s, r) => s + (r.fine || 0), 0) },
                { Type: 'Lost Book Fines', Amount_ETB: totalLost * LOST_FINE },
                { Type: 'Damaged Book Fines', Amount_ETB: totalDamaged * DAMAGE_FINE },
                { Type: 'Total Fines', Amount_ETB: totalFines },
              ])}
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {[
                ['Overdue Fines', syncedRecords.filter(r => r.status === 'Returned' || r.status === 'Overdue').reduce((s, r) => s + (r.fine || 0), 0)],
                ['Lost Book Fines', totalLost * LOST_FINE],
                ['Damaged Book Fines', totalDamaged * DAMAGE_FINE],
                ['Total Fines', totalFines],
              ].map(([label, amount]) => (
                <div key={label as string} className="flex justify-between border-b border-border/60 pb-2 last:border-0">
                  <span className={label === 'Total Fines' ? 'font-semibold' : ''}>{label}</span>
                  <span className={label === 'Total Fines' ? 'font-bold' : 'text-muted-foreground'}>ETB {amount}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'settings' && canManage && (
        <Card>
          <CardHeader><CardTitle>Library Settings</CardTitle><CardDescription>Configure fine rates and default borrowing rules.</CardDescription></CardHeader>
          <CardContent className="max-w-sm space-y-4">
            <div>
              <Label>Overdue Fine per Day (ETB)</Label>
              <Input
                type="number" min={0}
                defaultValue={finePerDay}
                onBlur={e => {
                  const val = Number(e.target.value)
                  if (!Number.isFinite(val) || val < 0) return
                  updateSettings({ libraryFinePerDay: val } as any)
                  toast.success(`Overdue fine updated to ETB ${val}/day.`)
                }}
              />
              <p className="mt-1 text-xs text-muted-foreground">Applied automatically when a book is returned late.</p>
            </div>
            <div>
              <Label>Damaged Book Fine (ETB)</Label>
              <Input type="number" disabled value={DAMAGE_FINE} />
              <p className="mt-1 text-xs text-muted-foreground">Fixed fine — applied when a book is reported damaged.</p>
            </div>
            <div>
              <Label>Lost Book Fine (ETB)</Label>
              <Input type="number" disabled value={LOST_FINE} />
              <p className="mt-1 text-xs text-muted-foreground">Fixed fine — applied when a book is reported lost.</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={bookOpen} onOpenChange={setBookOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div><DialogTitle>{editingBook ? 'Edit Book' : 'Add New Book'}</DialogTitle><DialogDescription>Fill in the book details to add it to the library catalog.</DialogDescription></div>
            <DialogClose onClose={() => setBookOpen(false)} />
          </DialogHeader>
          <form onSubmit={submitBook} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label>Title *</Label><Input value={bookForm.title} onChange={e => setBookForm({ ...bookForm, title: e.target.value })} required /></div>
              <div><Label>Author *</Label><Input value={bookForm.author} onChange={e => setBookForm({ ...bookForm, author: e.target.value })} required /></div>
              <div><Label>Publisher</Label><Input value={bookForm.publisher} onChange={e => setBookForm({ ...bookForm, publisher: e.target.value })} /></div>
              <div><Label>ISBN</Label><Input value={bookForm.isbn} onChange={e => setBookForm({ ...bookForm, isbn: e.target.value })} placeholder="e.g. 978-3-16-148410-0" /></div>
              <div><Label>Category</Label><Select value={bookForm.category} onChange={e => setBookForm({ ...bookForm, category: e.target.value })}>{categories.map(c => <option key={c}>{c}</option>)}</Select></div>
              <div><Label>Edition</Label><Input value={bookForm.edition || ''} onChange={e => setBookForm({ ...bookForm, edition: e.target.value })} placeholder="e.g. 3rd Edition" /></div>
              <div><Label>Language</Label><Input value={bookForm.language || 'English'} onChange={e => setBookForm({ ...bookForm, language: e.target.value })} /></div>
              <div><Label>Shelf Location</Label><Input value={bookForm.shelfLocation || ''} onChange={e => setBookForm({ ...bookForm, shelfLocation: e.target.value })} placeholder="e.g. A2-S3" /></div>
              <div><Label>Total Copies</Label><Input type="number" min={1} value={bookForm.totalCopies} onChange={e => setBookForm({ ...bookForm, totalCopies: e.target.value })} /></div>
              <div><Label>Available Copies</Label><Input type="number" min={0} value={bookForm.availableCopies} onChange={e => setBookForm({ ...bookForm, availableCopies: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Description</Label><Textarea value={bookForm.description || ''} onChange={e => setBookForm({ ...bookForm, description: e.target.value })} className="min-h-[72px]" /></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setBookOpen(false)}>Cancel</Button>
              <Button type="submit">{editingBook ? 'Save Changes' : 'Add Book'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={incidentOpen} onOpenChange={v => { if (!v) { setIncidentOpen(false); setIncidentForm({ borrowRecordId: '', type: 'Damaged', note: '' }) } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div><DialogTitle>Report Lost or Damaged Book</DialogTitle><DialogDescription>A fine is applied automatically based on the incident type.</DialogDescription></div>
            <DialogClose onClose={() => setIncidentOpen(false)} />
          </DialogHeader>
          <form onSubmit={reportIncident} className="space-y-4">
            <div><Label>Borrow Record *</Label><Select value={incidentForm.borrowRecordId} onChange={e => setIncidentForm({ ...incidentForm, borrowRecordId: e.target.value })} required><option value="">Select active borrow record</option>{activeRecords.map(r => <option key={r.id} value={r.id}>{getStudent(r.studentId)} — {getBook(r.bookId)?.title || '—'} (due {r.dueDate})</option>)}</Select></div>
            <div><Label>Incident Type *</Label><Select value={incidentForm.type} onChange={e => setIncidentForm({ ...incidentForm, type: e.target.value })}><option value="Damaged">Damaged — ETB {DAMAGE_FINE} fine</option><option value="Lost">Lost — ETB {LOST_FINE} fine</option></Select></div>
            <div><Label>Notes</Label><Textarea value={incidentForm.note} onChange={e => setIncidentForm({ ...incidentForm, note: e.target.value })} placeholder="Describe the condition or circumstances…" className="min-h-[80px]" /></div>
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 p-3 text-sm">
              Fine to apply: <strong className="text-amber-700 dark:text-amber-300">ETB {incidentForm.type === 'Lost' ? LOST_FINE : DAMAGE_FINE}</strong>
              {incidentForm.type === 'Lost' && <p className="text-xs text-muted-foreground mt-1">The book's total copy count will be reduced by 1.</p>}
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => setIncidentOpen(false)}>Cancel</Button>
              <Button type="submit" variant="destructive">Record Incident</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmId} onOpenChange={v => !v && setConfirmId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Delete Book</DialogTitle><DialogDescription>This book will be permanently removed from the catalog.</DialogDescription></div><DialogClose onClose={() => setConfirmId(null)} /></DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => {
              if (!confirmId) return
              const borrowed = borrowRecords.some(r => r.bookId === confirmId && r.status !== 'Returned')
              if (borrowed) { toast.error('Cannot delete a book with unreturned copies.'); setConfirmId(null); return }
              remove('books', confirmId)
              toast.success('Book removed from catalog.')
              setConfirmId(null)
            }}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
