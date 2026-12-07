import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'

export interface Column<T> { key: string; header: string; render?: (row: T) => React.ReactNode; sortable?: boolean; className?: string }

export function DataTable<T extends { id: string }>({
  data, columns, searchPlaceholder = 'Search...', searchKeys = [], filters = [], actions, pageSize = 10,
}: {
  data: T[]; columns: Column<T>[]; searchPlaceholder?: string; searchKeys?: (keyof T | string)[]; 
  filters?: { key: string; label: string; options: { label: string; value: string }[]; value: string; onChange: (v: string) => void }[];
  actions?: React.ReactNode; pageSize?: number;
}) {
  const [q, setQ] = useState('')
  const [sortKey, setSortKey] = useState<string>('')
  const [sortDir, setSortDir] = useState<'asc'|'desc'>('asc')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    let rows = [...data]
    const term = q.trim().toLowerCase()
    if (term && searchKeys.length) {
      rows = rows.filter(r => searchKeys.some(k => String((r as any)[k] ?? '').toLowerCase().includes(term)))
    }
    if (sortKey) {
      rows.sort((a:any,b:any) => {
        const av = a[sortKey] ?? ''; const bv = b[sortKey] ?? ''
        const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true })
        return sortDir === 'asc' ? cmp : -cmp
      })
    }
    return rows
  }, [data, q, searchKeys, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice((page-1)*pageSize, page*pageSize)
  useMemo(()=>{ if(page>totalPages) setPage(1) }, [totalPages, page])

  const toggleSort = (key: string) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={e => { setQ(e.target.value); setPage(1) }} placeholder={searchPlaceholder} className="pl-9" />
          </div>
          {filters.map(f => (
            <Select key={f.key} value={f.value} onChange={e => { f.onChange(e.target.value); setPage(1) }} className="w-full sm:w-44">
              <option value="">{f.label}</option>
              {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          ))}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {columns.map(col => (
                <th key={col.key} className={`px-4 py-3 text-left font-medium text-muted-foreground ${col.sortable ? 'cursor-pointer select-none hover:text-foreground' : ''} ${col.className||''}`} onClick={() => col.sortable && toggleSort(col.key)}>
                  <span className="inline-flex items-center gap-1">{col.header}{sortKey===col.key && <span className="text-[10px]">{sortDir==='asc'?'▲':'▼'}</span>}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map(row => (
              <tr key={row.id} className="border-b border-border/70 last:border-0 hover:bg-muted/20">
                {columns.map(col => <td key={col.key} className={`px-4 py-3 text-foreground ${col.className||''}`}>{col.render ? col.render(row) : String((row as any)[col.key] ?? '—')}</td>)}
              </tr>
            ))}
            {pageRows.length === 0 && (
              <tr><td colSpan={columns.length} className="px-4 py-14 text-center"><div className="text-sm font-medium text-foreground">No records found</div><div className="mt-1 text-xs text-muted-foreground">Try adjusting your search or filters.</div></td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-muted-foreground">Showing {filtered.length === 0 ? 0 : (page-1)*pageSize+1} to {Math.min(page*pageSize, filtered.length)} of {filtered.length} records</div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1}><ChevronLeft size={16} /></Button>
          <span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page===totalPages}><ChevronRight size={16} /></Button>
        </div>
      </div>
    </div>
  )
}
