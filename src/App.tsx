import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './app/router'
import { useAppStore } from './stores/app.store'
import { Toaster } from 'sonner'

export default function App() {
  const init = useAppStore(s => s.init)
  const theme = useAppStore(s => s.settings.appearance.theme)

  useEffect(() => { init() }, [init])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </>
  )
}
