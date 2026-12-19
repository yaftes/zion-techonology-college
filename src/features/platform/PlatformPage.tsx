import { useState } from 'react'
import { useAppStore } from '@/stores/app.store'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Building2, Settings, Users, CheckCircle, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { uid } from '@/lib/utils'
import type { Tenant, InstitutionType, Status } from '@/types'

export function PlatformPage() {
  const { tenants = [], add, update, remove } = useAppStore()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null)
  
  const [form, setForm] = useState({
    name: '',
    type: 'college' as InstitutionType,
    features: {
      parentPortal: false,
      messaging: false,
      transport: false,
      hostel: true,
      research: true,
      library: true
    },
    logoText: '',
    address: '',
    email: '',
    phone: '',
    website: '',
    status: 'Active' as Status
  })

  const openDialog = (tenant?: Tenant) => {
    if (tenant) {
      setEditingTenant(tenant)
      setForm({
        name: tenant.name,
        type: tenant.type,
        features: tenant.features,
        logoText: tenant.logoText,
        address: tenant.address,
        email: tenant.email,
        phone: tenant.phone,
        website: tenant.website,
        status: tenant.status
      })
    } else {
      setEditingTenant(null)
      setForm({
        name: '',
        type: 'college',
        features: {
          parentPortal: false,
          messaging: false,
          transport: false,
          hostel: true,
          research: true,
          library: true
        },
        logoText: '',
        address: '',
        email: '',
        phone: '',
        website: '',
        status: 'Active'
      })
    }
    setDialogOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!form.name || !form.email) {
      toast.error('Institution name and email are required')
      return
    }

    const now = new Date().toISOString()
    
    if (editingTenant) {
      update('tenants', editingTenant.id, {
        ...form,
        updatedAt: now
      })
      toast.success('Institution updated successfully')
    } else {
      const newTenant: Tenant = {
        id: uid('ten'),
        ...form,
        createdAt: now,
        updatedAt: now
      }
      add('tenants', newTenant)
      toast.success('Institution created successfully')
    }
    
    setDialogOpen(false)
  }

  const toggleFeature = (tenantId: string, feature: keyof Tenant['features']) => {
    const tenant = tenants.find(t => t.id === tenantId)
    if (!tenant) return
    
    update('tenants', tenantId, {
      features: {
        ...tenant.features,
        [feature]: !tenant.features[feature]
      }
    })
    toast.success(`${feature} ${!tenant.features[feature] ? 'enabled' : 'disabled'}`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Administration"
        description="Manage institutions, configure features, and control multi-tenant access."
        breadcrumbs={[{ label: 'Platform Admin' }]}
        action={
          <Button onClick={() => openDialog()}>
            <Plus size={16} />
            Add Institution
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-blue-100 dark:bg-blue-900">
                <Building2 className="text-blue-600 dark:text-blue-300" size={24} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Institutions</p>
                <p className="text-2xl font-bold">{tenants.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900">
                <CheckCircle className="text-green-600 dark:text-green-300" size={24} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="text-2xl font-bold">{tenants.filter(t => t.status === 'Active').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-purple-100 dark:bg-purple-900">
                <Users className="text-purple-600 dark:text-purple-300" size={24} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">High Schools</p>
                <p className="text-2xl font-bold">{tenants.filter(t => t.type === 'high_school').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-amber-100 dark:bg-amber-900">
                <Settings className="text-amber-600 dark:text-amber-300" size={24} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Colleges</p>
                <p className="text-2xl font-bold">{tenants.filter(t => t.type === 'college').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6">
        {tenants.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Building2 size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-4">No institutions yet</p>
              <Button onClick={() => openDialog()}>
                <Plus size={16} />
                Create First Institution
              </Button>
            </CardContent>
          </Card>
        ) : (
          tenants.map(tenant => (
            <Card key={tenant.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold">
                        {tenant.logoText}
                      </span>
                      {tenant.name}
                      <Badge variant={tenant.status === 'Active' ? 'default' : 'secondary'}>
                        {tenant.status}
                      </Badge>
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Type: <strong className="capitalize">{tenant.type.replace('_', ' ')}</strong> • {tenant.email} • {tenant.phone}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openDialog(tenant)}>
                      Edit
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => {
                        if (confirm(`Delete ${tenant.name}? This cannot be undone.`)) {
                          remove('tenants', tenant.id)
                          toast.success('Institution deleted')
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div>
                  <p className="text-sm font-medium mb-3">Feature Configuration</p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                    <div 
                      className="flex items-center justify-between p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition"
                      onClick={() => toggleFeature(tenant.id, 'parentPortal')}
                    >
                      <span className="text-sm">Parent Portal</span>
                      {tenant.features.parentPortal ? (
                        <CheckCircle size={18} className="text-green-600" />
                      ) : (
                        <XCircle size={18} className="text-gray-400" />
                      )}
                    </div>
                    
                    <div 
                      className="flex items-center justify-between p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition"
                      onClick={() => toggleFeature(tenant.id, 'messaging')}
                    >
                      <span className="text-sm">Messaging</span>
                      {tenant.features.messaging ? (
                        <CheckCircle size={18} className="text-green-600" />
                      ) : (
                        <XCircle size={18} className="text-gray-400" />
                      )}
                    </div>

                    <div 
                      className="flex items-center justify-between p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition"
                      onClick={() => toggleFeature(tenant.id, 'transport')}
                    >
                      <span className="text-sm">Transport</span>
                      {tenant.features.transport ? (
                        <CheckCircle size={18} className="text-green-600" />
                      ) : (
                        <XCircle size={18} className="text-gray-400" />
                      )}
                    </div>

                    <div 
                      className="flex items-center justify-between p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition"
                      onClick={() => toggleFeature(tenant.id, 'hostel')}
                    >
                      <span className="text-sm">Hostel</span>
                      {tenant.features.hostel ? (
                        <CheckCircle size={18} className="text-green-600" />
                      ) : (
                        <XCircle size={18} className="text-gray-400" />
                      )}
                    </div>

                    <div 
                      className="flex items-center justify-between p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition"
                      onClick={() => toggleFeature(tenant.id, 'research')}
                    >
                      <span className="text-sm">Research</span>
                      {tenant.features.research ? (
                        <CheckCircle size={18} className="text-green-600" />
                      ) : (
                        <XCircle size={18} className="text-gray-400" />
                      )}
                    </div>

                    <div 
                      className="flex items-center justify-between p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50 transition"
                      onClick={() => toggleFeature(tenant.id, 'library')}
                      >
                      <span className="text-sm">Library</span>
                      {tenant.features.library ? (
                        <CheckCircle size={18} className="text-green-600" />
                      ) : (
                        <XCircle size={18} className="text-gray-400" />
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Click any feature to toggle on/off</p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTenant ? 'Edit Institution' : 'Create New Institution'}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Institution Name *</Label>
                <Input 
                  value={form.name} 
                  onChange={e => setForm({...form, name: e.target.value})}
                  placeholder="e.g., ABC High School"
                  required
                />
              </div>

              <div>
                <Label>Institution Type *</Label>
                <Select value={form.type} onChange={e => setForm({...form, type: e.target.value as InstitutionType})}>
                  <option value="high_school">High School</option>
                  <option value="college">College</option>
                  <option value="university">University</option>
                  <option value="training_center">Training Center</option>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Logo Text *</Label>
                <Input 
                  value={form.logoText} 
                  onChange={e => setForm({...form, logoText: e.target.value})}
                  placeholder="e.g., ABC"
                  maxLength={5}
                />
              </div>

              <div>
                <Label>Status</Label>
                <Select value={form.status} onChange={e => setForm({...form, status: e.target.value as Status})}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </Select>
              </div>
            </div>

            <div>
              <Label>Address</Label>
              <Input 
                value={form.address} 
                onChange={e => setForm({...form, address: e.target.value})}
                placeholder="Full address"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label>Email *</Label>
                <Input 
                  type="email"
                  value={form.email} 
                  onChange={e => setForm({...form, email: e.target.value})}
                  placeholder="info@institution.edu"
                  required
                />
              </div>

              <div>
                <Label>Phone</Label>
                <Input 
                  value={form.phone} 
                  onChange={e => setForm({...form, phone: e.target.value})}
                  placeholder="+251-11-XXX-XXXX"
                />
              </div>

              <div>
                <Label>Website</Label>
                <Input 
                  value={form.website} 
                  onChange={e => setForm({...form, website: e.target.value})}
                  placeholder="www.institution.edu"
                />
              </div>
            </div>

            <div>
              <Label className="mb-3 block">Enabled Features</Label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50">
                  <input 
                    type="checkbox" 
                    checked={form.features.parentPortal}
                    onChange={e => setForm({...form, features: {...form.features, parentPortal: e.target.checked}})}
                    className="rounded"
                  />
                  <div>
                    <p className="text-sm font-medium">Parent Portal</p>
                    <p className="text-xs text-muted-foreground">Enable for K-12 schools</p>
                  </div>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50">
                  <input 
                    type="checkbox" 
                    checked={form.features.transport}
                    onChange={e => setForm({...form, features: {...form.features, transport: e.target.checked}})}
                    className="rounded"
                  />
                  <div>
                    <p className="text-sm font-medium">Transport Management</p>
                    <p className="text-xs text-muted-foreground">Buses, routes, assignments</p>
                  </div>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50">
                  <input 
                    type="checkbox" 
                    checked={form.features.messaging}
                    onChange={e => setForm({...form, features: {...form.features, messaging: e.target.checked}})}
                    className="rounded"
                  />
                  <div>
                    <p className="text-sm font-medium">Messaging System</p>
                    <p className="text-xs text-muted-foreground">Internal communication</p>
                  </div>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50">
                  <input 
                    type="checkbox" 
                    checked={form.features.hostel}
                    onChange={e => setForm({...form, features: {...form.features, hostel: e.target.checked}})}
                    className="rounded"
                  />
                  <div>
                    <p className="text-sm font-medium">Hostel Management</p>
                    <p className="text-xs text-muted-foreground">Dormitory, rooms, assignments</p>
                  </div>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50">
                  <input 
                    type="checkbox" 
                    checked={form.features.research}
                    onChange={e => setForm({...form, features: {...form.features, research: e.target.checked}})}
                    className="rounded"
                  />
                  <div>
                    <p className="text-sm font-medium">Research Module</p>
                    <p className="text-xs text-muted-foreground">Projects, publications, grants</p>
                  </div>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-lg border border-border cursor-pointer hover:bg-muted/50">
                  <input 
                    type="checkbox" 
                    checked={form.features.library}
                    onChange={e => setForm({...form, features: {...form.features, library: e.target.checked}})}
                    className="rounded"
                  />
                  <div>
                    <p className="text-sm font-medium">Library System</p>
                    <p className="text-xs text-muted-foreground">Books, borrowing, fines</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingTenant ? 'Update Institution' : 'Create Institution'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
