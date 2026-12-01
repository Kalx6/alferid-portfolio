import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminShell from '../../components/admin/AdminShell'
import { useAuth } from '../../context/AuthContext'

export default function Dashboard() {
  const { admin, request } = useAuth()
  const [unread, setUnread] = useState(null)

  useEffect(() => {
    let cancelled = false
    request('/admin/messages/unread-count')
      .then((data) => {
        if (!cancelled) setUnread(data.unreadCount)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [request])

  return (
    <AdminShell>
      <p className="text-[10px] uppercase tracking-[0.18em] text-label">Signed in</p>
      <h1 className="mt-2 font-serif text-4xl tracking-[-0.02em] lg:text-5xl">Welcome back</h1>
      <p className="mt-4 text-muted">{admin.email}</p>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <Link
          to="/admin/projects"
          className="border border-line bg-surface/40 p-8 transition-colors hover:border-highlight/40"
        >
          <h2 className="font-serif text-2xl">Projects</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Add, edit, reorder, and hide your work.</p>
          <span className="mt-6 inline-block text-[11px] uppercase tracking-[0.18em] text-foreground">
            Manage projects &rarr;
          </span>
        </Link>

        <Link
          to="/admin/messages"
          className="border border-line bg-surface/40 p-8 transition-colors hover:border-highlight/40"
        >
          <h2 className="font-serif text-2xl">Messages</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {unread === null && 'Read what visitors send you.'}
            {unread === 0 && 'No new messages.'}
            {unread > 0 && `${unread} unread ${unread === 1 ? 'message' : 'messages'}.`}
          </p>
          <span className="mt-6 inline-block text-[11px] uppercase tracking-[0.18em] text-foreground">
            Open inbox &rarr;
          </span>
        </Link>
      </div>
    </AdminShell>
  )
}
