import { Link } from 'react-router-dom'
import Container from '../../components/ui/Container'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'

export default function Dashboard() {
  const { admin, logout } = useAuth()

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <Container className="flex h-16 items-center justify-between gap-4">
          <p className="font-serif text-xl">Admin</p>
          <div className="flex items-center gap-5">
            <Link
              to="/"
              className="text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-foreground"
            >
              View site
            </Link>
            <Button onClick={logout}>Sign out</Button>
          </div>
        </Container>
      </header>

      <main className="py-16 lg:py-24">
        <Container>
          <p className="text-[10px] uppercase tracking-[0.18em] text-label">Signed in</p>
          <h1 className="mt-2 font-serif text-4xl tracking-[-0.02em] lg:text-5xl">Welcome back</h1>
          <p className="mt-4 text-muted">{admin.email}</p>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <section className="border border-line bg-surface/40 p-8">
              <h2 className="font-serif text-2xl">Projects</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Add, edit, and reorder your work. Coming next.
              </p>
            </section>
            <section className="border border-line bg-surface/40 p-8">
              <h2 className="font-serif text-2xl">Messages</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Read what visitors send you. Coming soon.
              </p>
            </section>
          </div>
        </Container>
      </main>
    </div>
  )
}
