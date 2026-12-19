import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/app.store'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Eye, EyeOff } from 'lucide-react'
import type { CurrentSession } from '@/types'

export function LoginPage() {
  const { admins, teachers, students, parents, settings, login, resetDemo } = useAppStore()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loginFailed, setLoginFailed] = useState(false)

  if (settings.currentSession) {
    return <Navigate to="/" replace />
  }

  const handleResetDemo = () => {
    if (confirm('This will reset all data to demo values. Continue?')) {
      resetDemo()
      toast.success('Demo data has been reset. You can now login.')
      window.location.reload()
    }
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const trimEmail = email.trim().toLowerCase()
    const trimPassword = password.trim()

    if (!trimEmail || !trimPassword) {
      toast.error('Please enter your email and password.')
      setLoading(false)
      return
    }

    const admin = admins.find(a => a.email.toLowerCase() === trimEmail && a.password === trimPassword)
    if (admin) {
      const session: CurrentSession = {
        userId: admin.id,
        role: admin.role,
        name: admin.fullName,
        email: admin.email,
      }
      login(session)
      toast.success(`Welcome back, ${admin.fullName.split(' ')[1] || admin.fullName}!`)
      
      if (admin.role === 'Platform Admin') {
        navigate('/platform')
      } else {
        navigate('/')
      }
      
      setLoading(false)
      return
    }

const teacher = teachers.find(t => t.email.toLowerCase() === trimEmail && t.password === trimPassword)
    if (teacher) {
      const session: CurrentSession = {
        userId: teacher.id,
        role: 'Teacher',
        name: `${teacher.firstName} ${teacher.lastName}`,
        email: teacher.email,
      }
      login(session)
      toast.success(`Welcome, ${teacher.firstName}!`)
      navigate('/')
      setLoading(false)
      return
    }

const student = students.find(s => s.email.toLowerCase() === trimEmail && s.password === trimPassword)
    if (student) {
      const session: CurrentSession = {
        userId: student.id,
        role: 'Student',
        name: `${student.firstName} ${student.lastName}`,
        email: student.email,
      }
      login(session)
      toast.success(`Welcome, ${student.firstName}!`)
      navigate('/')
      setLoading(false)
      return
    }

const parent = parents.find(p => p.email.toLowerCase() === trimEmail && p.password === trimPassword)
    if (parent) {
      const session: CurrentSession = {
        userId: parent.id,
        role: 'Parent',
        name: parent.fullName,
        email: parent.email,
      }
      login(session)
      toast.success(`Welcome, ${parent.fullName.split(' ')[1] || parent.fullName}!`)
      navigate('/')
      setLoading(false)
      return
    }

    toast.error('Invalid email or password.')
    setLoginFailed(true)
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-primary-foreground text-xl font-bold">
            {settings.logoText}
          </div>
          <h1 className="text-2xl font-semibold text-foreground">{settings.collegeName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to your account to continue</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <Label>Email Address</Label>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                autoFocus
              />
            </div>

            <div>
              <Label>Password</Label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-4">
            <Button 
              type="button"
              variant="outline" 
              className="w-full border-amber-500 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950"
              onClick={handleResetDemo}
            >
              🔄 Reset to Fresh Demo Data
            </Button>
          </div>

          <div className="mt-6 rounded-lg bg-muted/40 p-4 text-xs text-muted-foreground space-y-2">
            <p className="font-medium text-foreground">Demo Credentials</p>
            <div className="space-y-1">
              <p><span className="font-medium text-blue-600">Platform Admin:</span> platform@admin.com / platform123</p>
              <p><span className="font-medium">Super Admin:</span> girma.wolde@ziontech.edu.et / admin123</p>
              <p><span className="font-medium">Academic Dean:</span> almaz.bekele@ziontech.edu.et / admin123</p>
              <p><span className="font-medium">Finance Admin:</span> tigist.hailu@ziontech.edu.et / admin123</p>
              <p><span className="font-medium">Registrar:</span> mulugeta.assefa@ziontech.edu.et / admin123</p>
              <p><span className="font-medium">Institution / HR Admin:</span> aster.tesfaye@ziontech.edu.et / admin123</p>
              <p><span className="font-medium">Department Head:</span> kirubel.tadesse@ziontech.edu.et / admin123</p>
              <p><span className="font-medium">Logistics Manager:</span> dawit.negash@ziontech.edu.et / admin123</p>
              <p><span className="font-medium">Librarian:</span> yohannes.kebede@ziontech.edu.et / admin123</p>
              <p><span className="font-medium">Parent:</span> ayalew.bekele@parent.ziontech.edu.et / parent123</p>
              <p><span className="font-medium">Teacher:</span> solomon.haile@ziontech.edu.et / teacher123</p>
              <p><span className="font-medium">Student:</span> abel.ayalew0@student.ziontech.edu.et / student123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
