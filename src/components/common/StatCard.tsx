import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown } from 'lucide-react'

export function StatCard({ title, value, icon: Icon, trend, trendLabel, tone = 'blue', onClick }: { title: string; value: string | number; icon: LucideIcon; trend?: number; trendLabel?: string; tone?: 'blue'|'green'|'amber'|'rose'|'violet'; onClick?: () => void }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300',
  }
  return (
    <Card 
      className={cn(
        "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
        onClick && "cursor-pointer hover:border-primary/50"
      )}
      onClick={onClick}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">{value}</p>
            {trend !== undefined && (
              <div className="mt-2 flex items-center gap-1.5 text-xs">
                {trend >= 0 ? <TrendingUp size={14} className="text-emerald-600" /> : <TrendingDown size={14} className="text-rose-600" />}
                <span className={trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{Math.abs(trend)}%</span>
                <span className="text-muted-foreground">{trendLabel || 'vs last month'}</span>
              </div>
            )}
          </div>
          <div className={cn('rounded-lg p-2.5', tones[tone])}>
            <Icon size={20} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
