import { useState, useMemo } from 'react'
import { Plus, Pencil, Trash2, Bus, User, MapPin, Calendar, Download } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge, statusVariant } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { DataTable } from '@/components/common/DataTable'
import { StatCard } from '@/components/common/StatCard'
import { uid, formatDate, downloadCSV } from '@/lib/utils'
import type { Vehicle, Driver, TransportRoute, TransportSchedule, TransportAssignment } from '@/types'

const emptyVehicle = { vehicleNumber: '', type: 'Bus', capacity: 40, registrationNumber: '', model: '', year: new Date().getFullYear(), status: 'Active' as const, driverId: '' }
const emptyDriver = { fullName: '', email: '', phone: '', licenseNumber: '', licenseExpiry: '', dateOfBirth: '', address: '', status: 'Active' as const, employmentDate: new Date().toISOString().slice(0, 10) }
const emptyRoute = { routeCode: '', name: '', description: '', startLocation: '', endLocation: '', stops: [''], distance: 0, estimatedDuration: 0, status: 'Active' as const }
const emptySchedule = { routeId: '', vehicleId: '', driverId: '', departureTime: '07:00', arrivalTime: '08:00', days: ['Monday'], academicYear: '2026/2027', semester: 'Semester I', status: 'Active' as const }
const emptyAssignment = { studentId: '', routeId: '', pickupStop: '', dropoffStop: '', startDate: '', endDate: '', academicYear: '2026/2027', semester: 'Semester I', monthlyFee: 0, status: 'Active' as const }

export function TransportPage() {
  const { vehicles, drivers, transportRoutes, transportSchedules, transportAssignments, students, settings, add, update, remove } = useAppStore()
  const session = settings.currentSession
  const isAdmin = session?.role === 'Super Administrator' || session?.role === 'Institution Administrator'
  const isStudent = session?.role === 'Student'
  const isParent = session?.role === 'Parent'
  const isViewOnly = isStudent || isParent
  
  const [tab, setTab] = useState<'overview' | 'vehicles' | 'drivers' | 'routes' | 'schedules' | 'assignments' | 'reports'>(isViewOnly ? 'overview' : 'overview')
  
  const [vehicleOpen, setVehicleOpen] = useState(false)
  const [vehicleForm, setVehicleForm] = useState<any>(emptyVehicle)
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null)
  
  const [driverOpen, setDriverOpen] = useState(false)
  const [driverForm, setDriverForm] = useState<any>(emptyDriver)
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null)
  
  const [routeOpen, setRouteOpen] = useState(false)
  const [routeForm, setRouteForm] = useState<any>(emptyRoute)
  const [editingRoute, setEditingRoute] = useState<TransportRoute | null>(null)
  
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduleForm, setScheduleForm] = useState<any>(emptySchedule)
  const [editingSchedule, setEditingSchedule] = useState<TransportSchedule | null>(null)
  
  const [assignmentOpen, setAssignmentOpen] = useState(false)
  const [assignmentForm, setAssignmentForm] = useState<any>(emptyAssignment)
  const [editingAssignment, setEditingAssignment] = useState<TransportAssignment | null>(null)
  
  const [confirmDelete, setConfirmDelete] = useState<{ collection: string; id: string; name: string } | null>(null)

  const activeVehicles = useMemo(() => vehicles.filter(v => v.status === 'Active'), [vehicles])
  const activeDrivers = useMemo(() => drivers.filter(d => d.status === 'Active'), [drivers])
  const activeRoutes = useMemo(() => transportRoutes.filter(r => r.status === 'Active'), [transportRoutes])
  const activeAssignments = useMemo(() => transportAssignments.filter(a => a.status === 'Active'), [transportAssignments])

  const myAssignments = useMemo(() => {
    if (isStudent && session) {
      return transportAssignments.filter(a => a.studentId === session.userId)
    }
    if (isParent && session) {
      const myChildren = students.filter(s => s.guardianEmail === session.email)
      const childIds = myChildren.map(c => c.id)
      return transportAssignments.filter(a => childIds.includes(a.studentId))
    }
    return transportAssignments
  }, [transportAssignments, isStudent, isParent, session, students])

  const driverName = (id: string) => drivers.find(d => d.id === id)?.fullName || '—'
  const vehicleName = (id: string) => vehicles.find(v => v.id === id)?.vehicleNumber || '—'
  const routeName = (id: string) => transportRoutes.find(r => r.id === id)?.name || '—'
  const studentName = (id: string) => { const s = students.find(x => x.id === id); return s ? `${s.firstName} ${s.lastName}` : '—' }
  const studentCode = (id: string) => students.find(x => x.id === id)?.studentId || '—'

  const submitVehicle = (e: React.FormEvent) => {
    e.preventDefault()
    if (!vehicleForm.vehicleNumber || !vehicleForm.registrationNumber) { toast.error('Vehicle number and registration are required.'); return }
    if (editingVehicle) {
      update('vehicles', editingVehicle.id, vehicleForm)
      toast.success('Vehicle updated.')
    } else {
      add('vehicles', { ...vehicleForm, id: uid('veh'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      toast.success('Vehicle registered.')
    }
    setVehicleOpen(false)
  }

  const submitDriver = (e: React.FormEvent) => {
    e.preventDefault()
    if (!driverForm.fullName || !driverForm.licenseNumber) { toast.error('Name and license number are required.'); return }
    if (editingDriver) {
      update('drivers', editingDriver.id, driverForm)
      toast.success('Driver updated.')
    } else {
      add('drivers', { ...driverForm, driverId: `ZTC-DRV-${1000 + drivers.length}`, id: uid('drv'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      toast.success('Driver registered.')
    }
    setDriverOpen(false)
  }

  const submitRoute = (e: React.FormEvent) => {
    e.preventDefault()
    if (!routeForm.routeCode || !routeForm.name || !routeForm.startLocation || !routeForm.endLocation) { toast.error('Route code, name, and locations are required.'); return }
    const payload = { ...routeForm, stops: routeForm.stops.filter((s: string) => s.trim()) }
    if (editingRoute) {
      update('transportRoutes', editingRoute.id, payload)
      toast.success('Route updated.')
    } else {
      add('transportRoutes', { ...payload, id: uid('rte'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      toast.success('Route created.')
    }
    setRouteOpen(false)
  }

  const submitSchedule = (e: React.FormEvent) => {
    e.preventDefault()
    if (!scheduleForm.routeId || !scheduleForm.vehicleId || !scheduleForm.driverId) { toast.error('Route, vehicle, and driver are required.'); return }
    if (editingSchedule) {
      update('transportSchedules', editingSchedule.id, scheduleForm)
      toast.success('Schedule updated.')
    } else {
      add('transportSchedules', { ...scheduleForm, id: uid('sch'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      toast.success('Schedule created.')
    }
    setScheduleOpen(false)
  }

  const submitAssignment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignmentForm.studentId || !assignmentForm.routeId || !assignmentForm.pickupStop) { toast.error('Student, route, and pickup stop are required.'); return }
    if (editingAssignment) {
      update('transportAssignments', editingAssignment.id, assignmentForm)
      toast.success('Assignment updated.')
    } else {
      add('transportAssignments', { ...assignmentForm, id: uid('asg'), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      toast.success('Student assigned to transport.')
    }
    setAssignmentOpen(false)
  }

  const vehicleColumns = [
    { key: 'vehicleNumber', header: 'Vehicle', render: (v: Vehicle) => <div><p className="font-medium">{v.vehicleNumber}</p><p className="text-xs text-muted-foreground">{v.registrationNumber}</p></div> },
    { key: 'type', header: 'Type' },
    { key: 'model', header: 'Model', render: (v: Vehicle) => `${v.model || '—'} ${v.year || ''}`.trim() || '—' },
    { key: 'capacity', header: 'Capacity', render: (v: Vehicle) => `${v.capacity} seats` },
    { key: 'driver', header: 'Assigned Driver', render: (v: Vehicle) => driverName(v.driverId || '') },
    { key: 'status', header: 'Status', render: (v: Vehicle) => <Badge variant={statusVariant(v.status)}>{v.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (v: Vehicle) => (
      <div className="flex gap-1">
        <button onClick={() => { setEditingVehicle(v); setVehicleForm({ ...v }); setVehicleOpen(true) }} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"><Pencil size={16} /></button>
        <button onClick={() => setConfirmDelete({ collection: 'vehicles', id: v.id, name: v.vehicleNumber })} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
      </div>
    )}
  ]

  const driverColumns = [
    { key: 'name', header: 'Driver', render: (d: Driver) => <div><p className="font-medium">{d.fullName}</p><p className="text-xs text-muted-foreground">{d.driverId}</p></div> },
    { key: 'license', header: 'License', render: (d: Driver) => <div><p className="font-medium">{d.licenseNumber}</p><p className="text-xs text-muted-foreground">Exp: {formatDate(d.licenseExpiry)}</p></div> },
    { key: 'contact', header: 'Contact', render: (d: Driver) => <div><p>{d.phone}</p><p className="text-xs text-muted-foreground">{d.email}</p></div> },
    { key: 'employmentDate', header: 'Hired', render: (d: Driver) => formatDate(d.employmentDate) },
    { key: 'status', header: 'Status', render: (d: Driver) => <Badge variant={statusVariant(d.status)}>{d.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (d: Driver) => (
      <div className="flex gap-1">
        <button onClick={() => { setEditingDriver(d); setDriverForm({ ...d }); setDriverOpen(true) }} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"><Pencil size={16} /></button>
        <button onClick={() => setConfirmDelete({ collection: 'drivers', id: d.id, name: d.fullName })} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
      </div>
    )}
  ]

  const routeColumns = [
    { key: 'route', header: 'Route', render: (r: TransportRoute) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{r.routeCode}</p></div> },
    { key: 'journey', header: 'Journey', render: (r: TransportRoute) => <div><p>{r.startLocation} → {r.endLocation}</p><p className="text-xs text-muted-foreground">{r.stops.length} stops · {r.distance || 0} km · {r.estimatedDuration || 0} min</p></div> },
    { key: 'status', header: 'Status', render: (r: TransportRoute) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (r: TransportRoute) => (
      <div className="flex gap-1">
        <button onClick={() => { setEditingRoute(r); setRouteForm({ ...r }); setRouteOpen(true) }} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"><Pencil size={16} /></button>
        <button onClick={() => setConfirmDelete({ collection: 'transportRoutes', id: r.id, name: r.name })} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
      </div>
    )}
  ]

  const scheduleColumns = [
    { key: 'route', header: 'Route', render: (s: TransportSchedule) => routeName(s.routeId) },
    { key: 'vehicle', header: 'Vehicle', render: (s: TransportSchedule) => vehicleName(s.vehicleId) },
    { key: 'driver', header: 'Driver', render: (s: TransportSchedule) => driverName(s.driverId) },
    { key: 'timing', header: 'Timing', render: (s: TransportSchedule) => `${s.departureTime} - ${s.arrivalTime}` },
    { key: 'days', header: 'Days', render: (s: TransportSchedule) => <span className="text-xs">{s.days.join(', ')}</span> },
    { key: 'status', header: 'Status', render: (s: TransportSchedule) => <Badge variant={statusVariant(s.status)}>{s.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (s: TransportSchedule) => (
      <div className="flex gap-1">
        <button onClick={() => { setEditingSchedule(s); setScheduleForm({ ...s }); setScheduleOpen(true) }} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"><Pencil size={16} /></button>
        <button onClick={() => setConfirmDelete({ collection: 'transportSchedules', id: s.id, name: `Schedule ${routeName(s.routeId)}` })} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
      </div>
    )}
  ]

  const assignmentColumns = [
    { key: 'student', header: 'Student', render: (a: TransportAssignment) => <div><p className="font-medium">{studentName(a.studentId)}</p><p className="text-xs text-muted-foreground">{studentCode(a.studentId)}</p></div> },
    { key: 'route', header: 'Route', render: (a: TransportAssignment) => routeName(a.routeId) },
    { key: 'stops', header: 'Stops', render: (a: TransportAssignment) => <div className="text-xs"><p>Pickup: {a.pickupStop}</p><p className="text-muted-foreground">Dropoff: {a.dropoffStop || 'Same'}</p></div> },
    { key: 'period', header: 'Period', render: (a: TransportAssignment) => <div className="text-xs"><p>{formatDate(a.startDate)} - {a.endDate ? formatDate(a.endDate) : 'Ongoing'}</p><p className="text-muted-foreground">{a.semester} · {a.academicYear}</p></div> },
    { key: 'fee', header: 'Monthly Fee', render: (a: TransportAssignment) => a.monthlyFee ? `${a.monthlyFee} ETB` : '—' },
    { key: 'status', header: 'Status', render: (a: TransportAssignment) => <Badge variant={statusVariant(a.status)}>{a.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (a: TransportAssignment) => (
      <div className="flex gap-1">
        <button onClick={() => { setEditingAssignment(a); setAssignmentForm({ ...a }); setAssignmentOpen(true) }} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"><Pencil size={16} /></button>
        <button onClick={() => setConfirmDelete({ collection: 'transportAssignments', id: a.id, name: `${studentName(a.studentId)} assignment` })} className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
      </div>
    )}
  ]

  const tabs = ['overview', 'vehicles', 'drivers', 'routes', 'schedules', 'assignments', 'reports'] as const
  const tabLabels: Record<string, string> = { overview: 'Overview', vehicles: 'Vehicles', drivers: 'Drivers', routes: 'Routes', schedules: 'Schedules', assignments: 'Student Assignments', reports: 'Transport Reports' }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transport Management"
        description={isViewOnly ? "View your transport assignments and schedule." : "Manage vehicles, drivers, routes, schedules, and student transport assignments."}
        breadcrumbs={[{ label: 'Home' }, { label: 'Transport' }]}
        action={
          !isViewOnly ? (
            tab === 'vehicles' ? <Button onClick={() => { setEditingVehicle(null); setVehicleForm(emptyVehicle); setVehicleOpen(true) }}><Plus size={16} />Register Vehicle</Button> :
            tab === 'drivers' ? <Button onClick={() => { setEditingDriver(null); setDriverForm(emptyDriver); setDriverOpen(true) }}><Plus size={16} />Register Driver</Button> :
            tab === 'routes' ? <Button onClick={() => { setEditingRoute(null); setRouteForm(emptyRoute); setRouteOpen(true) }}><Plus size={16} />Create Route</Button> :
            tab === 'schedules' ? <Button onClick={() => { setEditingSchedule(null); setScheduleForm({ ...emptySchedule, routeId: activeRoutes[0]?.id || '', vehicleId: activeVehicles[0]?.id || '', driverId: activeDrivers[0]?.id || '' }); setScheduleOpen(true) }}><Plus size={16} />Add Schedule</Button> :
            tab === 'assignments' ? <Button onClick={() => { setEditingAssignment(null); setAssignmentForm({ ...emptyAssignment, studentId: students[0]?.id || '', routeId: activeRoutes[0]?.id || '', startDate: new Date().toISOString().slice(0, 10) }); setAssignmentOpen(true) }}><Plus size={16} />Assign Student</Button> :
            undefined
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-border pb-2">
        {!isViewOnly && tabs.map(key => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${tab === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
            {tabLabels[key]}
          </button>
        ))}
        {isViewOnly && (
          <div className="text-sm text-muted-foreground px-3 py-2">
            View your transport schedule and payment details below.
          </div>
        )}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          {isViewOnly ? (
            
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle>My Transport Assignments</CardTitle><CardDescription>Your assigned transport routes and schedules.</CardDescription></CardHeader>
                <CardContent>
                  {myAssignments.length === 0 ? (
                    <p className="text-muted-foreground">No transport assignment found.</p>
                  ) : (
                    <div className="space-y-4">
                      {myAssignments.map(assignment => {
                        const route = transportRoutes.find(r => r.id === assignment.routeId)
                        const schedule = transportSchedules.find(s => s.routeId === assignment.routeId && s.status === 'Active')
                        const vehicle = schedule ? vehicles.find(v => v.id === schedule.vehicleId) : null
                        const driver = schedule ? drivers.find(d => d.id === schedule.driverId) : null
                        const student = students.find(s => s.id === assignment.studentId)
                        
                        return (
                          <div key={assignment.id} className="rounded-lg border border-border p-4 space-y-3">
                            {isParent && student && (
                              <div className="flex items-center gap-2 pb-2 border-b border-border">
                                <span className="font-semibold">Student:</span>
                                <span>{student.firstName} {student.lastName} ({student.studentId})</span>
                              </div>
                            )}
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <p className="text-sm text-muted-foreground">Route</p>
                                <p className="font-medium">{route?.name || '—'}</p>
                                <p className="text-xs text-muted-foreground">{route?.startLocation} → {route?.endLocation}</p>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground">Pickup Location</p>
                                <p className="font-medium">{assignment.pickupStop}</p>
                                {assignment.dropoffStop && <p className="text-xs text-muted-foreground">Dropoff: {assignment.dropoffStop}</p>}
                              </div>
                              {schedule && (
                                <>
                                  <div>
                                    <p className="text-sm text-muted-foreground">Schedule</p>
                                    <p className="font-medium">{schedule.departureTime} - {schedule.arrivalTime}</p>
                                    <p className="text-xs text-muted-foreground">{schedule.days.join(', ')}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-muted-foreground">Vehicle & Driver</p>
                                    <p className="font-medium">{vehicle?.vehicleNumber || '—'} ({vehicle?.type})</p>
                                    <p className="text-xs text-muted-foreground">Driver: {driver?.fullName || '—'}</p>
                                  </div>
                                </>
                              )}
                              <div>
                                <p className="text-sm text-muted-foreground">Monthly Fee</p>
                                <p className="font-medium text-lg">{assignment.monthlyFee || 0} ETB</p>
                              </div>
                              <div>
                                <p className="text-sm text-muted-foreground">Period</p>
                                <p className="font-medium">{formatDate(assignment.startDate)} - {assignment.endDate ? formatDate(assignment.endDate) : 'Ongoing'}</p>
                                <Badge variant={statusVariant(assignment.status)} className="mt-1">{assignment.status}</Badge>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <StatCard title="Active Vehicles" value={activeVehicles.length} icon={Bus} tone="blue" />
              <StatCard title="Active Drivers" value={activeDrivers.length} icon={User} tone="green" />
              <StatCard title="Active Routes" value={activeRoutes.length} icon={MapPin} tone="violet" />
              <StatCard title="Active Schedules" value={transportSchedules.filter(s => s.status === 'Active').length} icon={Calendar} tone="amber" />
              <StatCard title="Students Assigned" value={activeAssignments.length} icon={Bus} tone="rose" />
            </div>
          )}
        </div>
      )}

      {tab === 'vehicles' && (
        <Card>
          <CardHeader><CardTitle>Vehicles</CardTitle><CardDescription>Manage college transport vehicles and their details.</CardDescription></CardHeader>
          <CardContent>
            <DataTable data={vehicles} columns={vehicleColumns} searchPlaceholder="Search vehicles..." searchKeys={['vehicleNumber', 'registrationNumber', 'model']} />
          </CardContent>
        </Card>
      )}

      {tab === 'drivers' && (
        <Card>
          <CardHeader><CardTitle>Drivers</CardTitle><CardDescription>Manage driver information, licenses, and employment details.</CardDescription></CardHeader>
          <CardContent>
            <DataTable data={drivers} columns={driverColumns} searchPlaceholder="Search drivers..." searchKeys={['fullName', 'driverId', 'licenseNumber', 'phone']} />
          </CardContent>
        </Card>
      )}

      {tab === 'routes' && (
        <Card>
          <CardHeader><CardTitle>Transport Routes</CardTitle><CardDescription>Define routes with start/end locations and intermediate stops.</CardDescription></CardHeader>
          <CardContent>
            <DataTable data={transportRoutes} columns={routeColumns} searchPlaceholder="Search routes..." searchKeys={['routeCode', 'name', 'startLocation', 'endLocation']} />
          </CardContent>
        </Card>
      )}

      {tab === 'schedules' && (
        <Card>
          <CardHeader><CardTitle>Transport Schedules</CardTitle><CardDescription>Assign vehicles and drivers to routes with specific timings.</CardDescription></CardHeader>
          <CardContent>
            <DataTable data={transportSchedules} columns={scheduleColumns} searchPlaceholder="Search schedules..." searchKeys={[]} />
          </CardContent>
        </Card>
      )}

      {tab === 'assignments' && (
        <Card>
          <CardHeader><CardTitle>Student Transport Assignments</CardTitle><CardDescription>Assign students to routes and define their pickup/dropoff locations.</CardDescription></CardHeader>
          <CardContent>
            <DataTable data={transportAssignments} columns={assignmentColumns} searchPlaceholder="Search assignments..." searchKeys={[]} />
          </CardContent>
        </Card>
      )}

      {tab === 'reports' && (
        <Card>
          <CardHeader><CardTitle>Transport Reports</CardTitle><CardDescription>Export transport data for analysis and record-keeping.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" onClick={() => { downloadCSV('vehicles.csv', vehicles.map(v => ({ Vehicle: v.vehicleNumber, Type: v.type, Capacity: v.capacity, Registration: v.registrationNumber, Model: v.model, Year: v.year, Driver: driverName(v.driverId || ''), Status: v.status }))); toast.success('Vehicles exported.') }}><Download size={16} />Export Vehicles CSV</Button>
            <Button variant="outline" onClick={() => { downloadCSV('drivers.csv', drivers.map(d => ({ Driver_ID: d.driverId, Name: d.fullName, License: d.licenseNumber, License_Expiry: d.licenseExpiry, Phone: d.phone, Email: d.email, Employment_Date: d.employmentDate, Status: d.status }))); toast.success('Drivers exported.') }}><Download size={16} />Export Drivers CSV</Button>
            <Button variant="outline" onClick={() => { downloadCSV('routes.csv', transportRoutes.map(r => ({ Route_Code: r.routeCode, Name: r.name, Start: r.startLocation, End: r.endLocation, Stops: r.stops.length, Distance_km: r.distance, Duration_min: r.estimatedDuration, Status: r.status }))); toast.success('Routes exported.') }}><Download size={16} />Export Routes CSV</Button>
            <Button variant="outline" onClick={() => { downloadCSV('transport-assignments.csv', transportAssignments.map(a => ({ Student_ID: studentCode(a.studentId), Student_Name: studentName(a.studentId), Route: routeName(a.routeId), Pickup: a.pickupStop, Dropoff: a.dropoffStop, Start_Date: a.startDate, Monthly_Fee: a.monthlyFee, Status: a.status }))); toast.success('Assignments exported.') }}><Download size={16} />Export Student Assignments CSV</Button>
          </CardContent>
        </Card>
      )}

      {}
      <Dialog open={vehicleOpen} onOpenChange={setVehicleOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><div><DialogTitle>{editingVehicle ? 'Edit Vehicle' : 'Register Vehicle'}</DialogTitle><DialogDescription>Vehicle registration and information.</DialogDescription></div><DialogClose onClose={() => setVehicleOpen(false)} /></DialogHeader>
          <form onSubmit={submitVehicle} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Vehicle Number *</Label><Input value={vehicleForm.vehicleNumber} onChange={e => setVehicleForm({ ...vehicleForm, vehicleNumber: e.target.value })} required /></div>
              <div><Label>Registration Number *</Label><Input value={vehicleForm.registrationNumber} onChange={e => setVehicleForm({ ...vehicleForm, registrationNumber: e.target.value })} required /></div>
              <div><Label>Type</Label><Select value={vehicleForm.type} onChange={e => setVehicleForm({ ...vehicleForm, type: e.target.value })}><option>Bus</option><option>Van</option><option>Minibus</option><option>Coaster</option></Select></div>
              <div><Label>Capacity (seats)</Label><Input type="number" value={vehicleForm.capacity} onChange={e => setVehicleForm({ ...vehicleForm, capacity: Number(e.target.value) })} /></div>
              <div><Label>Model</Label><Input value={vehicleForm.model} onChange={e => setVehicleForm({ ...vehicleForm, model: e.target.value })} /></div>
              <div><Label>Year</Label><Input type="number" value={vehicleForm.year} onChange={e => setVehicleForm({ ...vehicleForm, year: Number(e.target.value) })} /></div>
              <div><Label>Assigned Driver</Label><Select value={vehicleForm.driverId} onChange={e => setVehicleForm({ ...vehicleForm, driverId: e.target.value })}><option value="">No driver assigned</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.fullName}</option>)}</Select></div>
              <div><Label>Status</Label><Select value={vehicleForm.status} onChange={e => setVehicleForm({ ...vehicleForm, status: e.target.value })}><option>Active</option><option>Maintenance</option><option>Inactive</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setVehicleOpen(false)}>Cancel</Button><Button type="submit">{editingVehicle ? 'Save Changes' : 'Register Vehicle'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {}
      <Dialog open={driverOpen} onOpenChange={setDriverOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><div><DialogTitle>{editingDriver ? 'Edit Driver' : 'Register Driver'}</DialogTitle><DialogDescription>Driver employment and license information.</DialogDescription></div><DialogClose onClose={() => setDriverOpen(false)} /></DialogHeader>
          <form onSubmit={submitDriver} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><Label>Full Name *</Label><Input value={driverForm.fullName} onChange={e => setDriverForm({ ...driverForm, fullName: e.target.value })} required /></div>
              <div><Label>Email</Label><Input type="email" value={driverForm.email} onChange={e => setDriverForm({ ...driverForm, email: e.target.value })} /></div>
              <div><Label>Phone</Label><Input value={driverForm.phone} onChange={e => setDriverForm({ ...driverForm, phone: e.target.value })} /></div>
              <div><Label>License Number *</Label><Input value={driverForm.licenseNumber} onChange={e => setDriverForm({ ...driverForm, licenseNumber: e.target.value })} required /></div>
              <div><Label>License Expiry</Label><Input type="date" value={driverForm.licenseExpiry} onChange={e => setDriverForm({ ...driverForm, licenseExpiry: e.target.value })} /></div>
              <div><Label>Date of Birth</Label><Input type="date" value={driverForm.dateOfBirth} onChange={e => setDriverForm({ ...driverForm, dateOfBirth: e.target.value })} /></div>
              <div><Label>Employment Date</Label><Input type="date" value={driverForm.employmentDate} onChange={e => setDriverForm({ ...driverForm, employmentDate: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Address</Label><Input value={driverForm.address} onChange={e => setDriverForm({ ...driverForm, address: e.target.value })} /></div>
              <div><Label>Status</Label><Select value={driverForm.status} onChange={e => setDriverForm({ ...driverForm, status: e.target.value })}><option>Active</option><option>On Leave</option><option>Inactive</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setDriverOpen(false)}>Cancel</Button><Button type="submit">{editingDriver ? 'Save Changes' : 'Register Driver'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {}
      <Dialog open={routeOpen} onOpenChange={setRouteOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><div><DialogTitle>{editingRoute ? 'Edit Route' : 'Create Route'}</DialogTitle><DialogDescription>Define transport route and intermediate stops.</DialogDescription></div><DialogClose onClose={() => setRouteOpen(false)} /></DialogHeader>
          <form onSubmit={submitRoute} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Route Code *</Label><Input value={routeForm.routeCode} onChange={e => setRouteForm({ ...routeForm, routeCode: e.target.value })} required /></div>
              <div><Label>Route Name *</Label><Input value={routeForm.name} onChange={e => setRouteForm({ ...routeForm, name: e.target.value })} required /></div>
              <div><Label>Start Location *</Label><Input value={routeForm.startLocation} onChange={e => setRouteForm({ ...routeForm, startLocation: e.target.value })} required /></div>
              <div><Label>End Location *</Label><Input value={routeForm.endLocation} onChange={e => setRouteForm({ ...routeForm, endLocation: e.target.value })} required /></div>
              <div><Label>Distance (km)</Label><Input type="number" value={routeForm.distance} onChange={e => setRouteForm({ ...routeForm, distance: Number(e.target.value) })} /></div>
              <div><Label>Est. Duration (min)</Label><Input type="number" value={routeForm.estimatedDuration} onChange={e => setRouteForm({ ...routeForm, estimatedDuration: Number(e.target.value) })} /></div>
              <div className="sm:col-span-2"><Label>Description</Label><Input value={routeForm.description} onChange={e => setRouteForm({ ...routeForm, description: e.target.value })} /></div>
              <div className="sm:col-span-2">
                <Label>Intermediate Stops</Label>
                {routeForm.stops.map((stop: string, i: number) => (
                  <div key={i} className="flex gap-2 mt-2">
                    <Input value={stop} onChange={e => setRouteForm({ ...routeForm, stops: routeForm.stops.map((s: string, si: number) => si === i ? e.target.value : s) })} placeholder={`Stop ${i + 1}`} />
                    <Button type="button" size="sm" variant="outline" onClick={() => setRouteForm({ ...routeForm, stops: routeForm.stops.filter((_: any, si: number) => si !== i) })}>Remove</Button>
                  </div>
                ))}
                <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => setRouteForm({ ...routeForm, stops: [...routeForm.stops, ''] })}>Add Stop</Button>
              </div>
              <div><Label>Status</Label><Select value={routeForm.status} onChange={e => setRouteForm({ ...routeForm, status: e.target.value })}><option>Active</option><option>Inactive</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setRouteOpen(false)}>Cancel</Button><Button type="submit">{editingRoute ? 'Save Changes' : 'Create Route'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><div><DialogTitle>{editingSchedule ? 'Edit Schedule' : 'Create Schedule'}</DialogTitle><DialogDescription>Assign vehicle and driver to a route with specific timing.</DialogDescription></div><DialogClose onClose={() => setScheduleOpen(false)} /></DialogHeader>
          <form onSubmit={submitSchedule} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Route *</Label><Select value={scheduleForm.routeId} onChange={e => setScheduleForm({ ...scheduleForm, routeId: e.target.value })} required><option value="">Select route</option>{transportRoutes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></div>
              <div><Label>Vehicle *</Label><Select value={scheduleForm.vehicleId} onChange={e => setScheduleForm({ ...scheduleForm, vehicleId: e.target.value })} required><option value="">Select vehicle</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.vehicleNumber}</option>)}</Select></div>
              <div><Label>Driver *</Label><Select value={scheduleForm.driverId} onChange={e => setScheduleForm({ ...scheduleForm, driverId: e.target.value })} required><option value="">Select driver</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.fullName}</option>)}</Select></div>
              <div><Label>Departure Time</Label><Input type="time" value={scheduleForm.departureTime} onChange={e => setScheduleForm({ ...scheduleForm, departureTime: e.target.value })} /></div>
              <div><Label>Arrival Time</Label><Input type="time" value={scheduleForm.arrivalTime} onChange={e => setScheduleForm({ ...scheduleForm, arrivalTime: e.target.value })} /></div>
              <div><Label>Academic Year</Label><Input value={scheduleForm.academicYear} onChange={e => setScheduleForm({ ...scheduleForm, academicYear: e.target.value })} /></div>
              <div><Label>Semester</Label><Select value={scheduleForm.semester} onChange={e => setScheduleForm({ ...scheduleForm, semester: e.target.value })}><option>Semester I</option><option>Semester II</option><option>Summer</option></Select></div>
              <div><Label>Status</Label><Select value={scheduleForm.status} onChange={e => setScheduleForm({ ...scheduleForm, status: e.target.value })}><option>Active</option><option>Inactive</option></Select></div>
              <div className="sm:col-span-2">
                <Label>Operating Days</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                    <label key={day} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={scheduleForm.days.includes(day)} onChange={e => setScheduleForm({ ...scheduleForm, days: e.target.checked ? [...scheduleForm.days, day] : scheduleForm.days.filter((d: string) => d !== day) })} className="rounded" />
                      <span className="text-sm">{day}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setScheduleOpen(false)}>Cancel</Button><Button type="submit">{editingSchedule ? 'Save Changes' : 'Create Schedule'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {}
      <Dialog open={assignmentOpen} onOpenChange={setAssignmentOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><div><DialogTitle>{editingAssignment ? 'Edit Assignment' : 'Assign Student to Transport'}</DialogTitle><DialogDescription>Assign a student to a transport route with pickup/dropoff locations.</DialogDescription></div><DialogClose onClose={() => setAssignmentOpen(false)} /></DialogHeader>
          <form onSubmit={submitAssignment} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Student *</Label><Select value={assignmentForm.studentId} onChange={e => setAssignmentForm({ ...assignmentForm, studentId: e.target.value })} required><option value="">Select student</option>{students.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}</Select></div>
              <div><Label>Route *</Label><Select value={assignmentForm.routeId} onChange={e => setAssignmentForm({ ...assignmentForm, routeId: e.target.value })} required><option value="">Select route</option>{transportRoutes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</Select></div>
              <div><Label>Pickup Stop *</Label><Input value={assignmentForm.pickupStop} onChange={e => setAssignmentForm({ ...assignmentForm, pickupStop: e.target.value })} placeholder="Stop name or location" required /></div>
              <div><Label>Dropoff Stop</Label><Input value={assignmentForm.dropoffStop} onChange={e => setAssignmentForm({ ...assignmentForm, dropoffStop: e.target.value })} placeholder="Leave empty if same as pickup" /></div>
              <div><Label>Start Date *</Label><Input type="date" value={assignmentForm.startDate} onChange={e => setAssignmentForm({ ...assignmentForm, startDate: e.target.value })} required /></div>
              <div><Label>End Date</Label><Input type="date" value={assignmentForm.endDate} onChange={e => setAssignmentForm({ ...assignmentForm, endDate: e.target.value })} /></div>
              <div><Label>Monthly Fee (ETB)</Label><Input type="number" value={assignmentForm.monthlyFee} onChange={e => setAssignmentForm({ ...assignmentForm, monthlyFee: Number(e.target.value) })} /></div>
              <div><Label>Status</Label><Select value={assignmentForm.status} onChange={e => setAssignmentForm({ ...assignmentForm, status: e.target.value })}><option>Active</option><option>Inactive</option></Select></div>
              <div><Label>Academic Year</Label><Input value={assignmentForm.academicYear} onChange={e => setAssignmentForm({ ...assignmentForm, academicYear: e.target.value })} /></div>
              <div><Label>Semester</Label><Select value={assignmentForm.semester} onChange={e => setAssignmentForm({ ...assignmentForm, semester: e.target.value })}><option>Semester I</option><option>Semester II</option><option>Summer</option></Select></div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setAssignmentOpen(false)}>Cancel</Button><Button type="submit">{editingAssignment ? 'Save Changes' : 'Assign to Transport'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {}
      <Dialog open={!!confirmDelete} onOpenChange={v => !v && setConfirmDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><div><DialogTitle>Confirm Delete</DialogTitle><DialogDescription>Are you sure you want to delete {confirmDelete?.name}? This action cannot be undone.</DialogDescription></div><DialogClose onClose={() => setConfirmDelete(null)} /></DialogHeader>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button><Button variant="destructive" onClick={() => { if (confirmDelete) { remove(confirmDelete.collection as any, confirmDelete.id); toast.success('Deleted successfully.'); setConfirmDelete(null) } }}>Delete</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
