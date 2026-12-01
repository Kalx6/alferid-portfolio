import { Link, NavLink } from 'react-router-dom'
import Container from '../ui/Container'
import Button from '../ui/Button'
import { useAuth } from '../../context/AuthContext'

const navClasses = ({ isActive }) =>
  `text-[11px] uppercase tracking-[0.18em] transition-colors ${
    isActive ? 'text-foreground' : 'text-muted hover:text-foreground'
  }`

export default function AdminShell({ children }) {
  const { logout } = useAuth()

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <Container className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
          <div className="flex items-center gap-6">
            <Link to="/admin" className="font-serif text-xl">
              Admin
            </Link>
            <nav aria-label="Admin" className="flex items-center gap-5">
              <NavLink to="/admin/projects" className={navClasses}>
                Projects
              </NavLink>
              <NavLink to="/admin/messages" className={navClasses}>
                Messages
              </NavLink>
            </nav>
          </div>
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

      <main className="py-12 lg:py-16">
        <Container>{children}</Container>
      </main>
    </div>
  )
}
