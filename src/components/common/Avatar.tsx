import { getInitials, cn } from '@/lib/utils'

export function Avatar({ name, src, size = 36, className }: { name: string; src?: string; size?: number; className?: string }) {
  const colors = ['bg-blue-100 text-blue-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700', 'bg-violet-100 text-violet-700', 'bg-rose-100 text-rose-700', 'bg-cyan-100 text-cyan-700']
  const idx = name.split('').reduce((a,c)=>a+c.charCodeAt(0),0) % colors.length
  return (
    <div className={cn('inline-flex shrink-0 items-center justify-center rounded-full overflow-hidden font-semibold', src ? '' : colors[idx], className)} style={{ width: size, height: size, fontSize: Math.max(11, size*0.34) }}>
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" /> : getInitials(name)}
    </div>
  )
}
