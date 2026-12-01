import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import AuthProvider from '../../context/AuthProvider'
import { usePageTitle } from '../../hooks/usePageTitle'

export default function AdminLayout() {
  usePageTitle('Admin \u2014 Alferid Meded')

  // Keep search engines out of the admin area.
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}
