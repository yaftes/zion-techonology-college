import { useParams, Link } from 'react-router-dom'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Avatar } from '@/components/common/Avatar'
import { formatDate } from '@/lib/utils'

export function TeacherProfilePage() {
  const { id } = useParams()
  const { teachers, departments, courses, timetables, classrooms } = useAppStore()
  const t = teachers.find(x => x.id === id)
  const dept = departments.find(d => d.id === t?.departmentId)
  const myCourses = courses.filter(c => c.teacherId === id)
  const mySchedule = timetables.filter(tt => tt.teacherId === id)
  const room = (rid: string) => classrooms.find(c=>c.id===rid)?.name || '—'

  if (!t) return <div className="space-y-4"><PageHeader title="Teacher Not Found" /><Card><CardContent className="p-8 text-center text-muted-foreground">Teacher not found. <Link to="/teachers" className="text-blue-600 underline">Back</Link></CardContent></Card></div>

  return (
    <div className="space-y-6">
      <PageHeader title={`${t.firstName} ${t.lastName}`} description={`${t.teacherId} · ${dept?.name || ''}`} breadcrumbs={[{label:'Home'},{label:'Teachers'},{label:t.teacherId}]} />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card><CardContent className="p-6">
          <div className="flex flex-col items-center text-center"><Avatar name={`${t.firstName} ${t.lastName}`} size={72} className="mb-4" /><h2 className="text-lg font-semibold">{t.firstName} {t.middleName} {t.lastName}</h2><p className="text-sm text-muted-foreground">{t.teacherId}</p><div className="mt-2"><Badge variant={statusVariant(t.status)}>{t.status}</Badge></div></div>
          <div className="mt-6 space-y-3 text-sm">
            {[['Email',t.email],['Phone',t.phone],['Gender',t.gender],['Date of Birth',formatDate(t.dateOfBirth)],['Department',dept?.name||'—'],['Specialization',t.specialization],['Qualification',t.qualification],['Employment Date',formatDate(t.employmentDate)],['Address',t.address]].map(([k,v])=>(<div key={k as string} className="flex justify-between gap-4 border-b border-border/60 pb-2 last:border-0"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v}</span></div>))}
          </div>
        </CardContent></Card>
        <div className="space-y-4">
          <Card><CardHeader><CardTitle>Assigned Courses</CardTitle></CardHeader><CardContent><div className="space-y-3">{myCourses.map(c=>(<div key={c.id} className="flex items-center justify-between border-b border-border/60 pb-3 last:border-0 last:pb-0"><div><p className="font-medium text-sm">{c.name}</p><p className="text-xs text-muted-foreground">{c.code} · {c.semester} · {c.creditHours} Cr</p></div><Badge variant={statusVariant(c.status)}>{c.status}</Badge></div>))}{myCourses.length===0&&<p className="text-sm text-muted-foreground">No assigned courses.</p>}</div></CardContent></Card>
          <Card><CardHeader><CardTitle>Teaching Schedule</CardTitle></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2 pr-4">Day</th><th className="py-2 pr-4">Time</th><th className="py-2 pr-4">Course</th><th className="py-2">Room</th></tr></thead><tbody>{mySchedule.map(s=>{const c=courses.find(x=>x.id===s.courseId); return <tr key={s.id} className="border-b border-border/60"><td className="py-3 pr-4">{s.day}</td><td className="py-3 pr-4">{s.startTime} - {s.endTime}</td><td className="py-3 pr-4">{c?.code} {c?.name}</td><td className="py-3">{room(s.classroomId)}</td></tr>})}{mySchedule.length===0&&<tr><td colSpan={4} className="py-8 text-center text-muted-foreground">No schedule assigned.</td></tr>}</tbody></table></div></CardContent></Card>
        </div>
      </div>
    </div>
  )
}
