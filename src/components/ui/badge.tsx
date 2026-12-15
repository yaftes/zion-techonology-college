import { cn } from '@/lib/utils'

const styles: Record<string,string> = {
  default: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  warning: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  danger: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900',
  info: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900',
  muted: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
}

export function Badge({ children, variant='default', className }: { children: React.ReactNode; variant?: keyof typeof styles; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-full border border-transparent px-2.5 py-0.5 text-xs font-medium', styles[variant], className)}>{children}</span>
}

export function statusVariant(status: string): keyof typeof styles {
  const s = status.toLowerCase()
  if (['active','paid','present','completed','available','scheduled','accepted','verified','returned'].includes(s)) return 'success'
  if (['pending','late','partial','on leave','maintenance','under review','missing','borrowed'].includes(s)) return 'warning'
  if (['inactive','absent','withdrawn','cancelled','danger','overdue','rejected','suspended','lost','damaged','unpaid'].includes(s)) return 'danger'
  if (['excused','info','graduated','live'].includes(s)) return 'info'
  return 'muted'
}
