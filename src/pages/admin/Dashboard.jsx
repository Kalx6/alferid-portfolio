import { Link } from 'react-router-dom'
import AdminShell from '../../components/admin/AdminShell'
import { useAuth } from '../../context/AuthContext'

export default function Dashboard() {
  const { admin } = useAuth()

  return (
    <AdminShell>
      <p className="text-[10px] uppercase tracking-[0.18em] text-label">Signed in</p>
      <h1 className="mt-2 font-serif text-4xl tracking-[-0.02em] lg:text-5xl">Welcome back</h1>
      <p className="mt-4 text-muted">{admin.email}</p>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <Link
          to="/admin/projects"
          className="group border border-line bg-surface/40 p-8 transition-colors hover:border-highlight/40"
        >
          <h2 className="font-serif text-2xl">Projects</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Add, edit, reorder, and hide your work.
          </p>
          <span className="mt-6 inline-block text-[11px] uppercase tracking-[0.18em] text-foreground">
            Manage projects &rarr;
          </span>
        </Link>

        <section className="border border-line bg-surface/40 p-8">
          <h2 className="font-serif text-2xl">Messages</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Read what visitors send you. Coming soon.
          </p>
        </section>
      </div>
    </AdminShell>
  )
}
