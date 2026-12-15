import { Link, NavLink } from 'react-router-dom'
import Container from '../ui/Container'
import Button from '../ui/Button'
import { useAuth } from '../../context/AuthContext'

const items = [
  { to: '/admin/projects', label: 'Projects' },
  { to: '/admin/messages', label: 'Messages' },
  { to: '/admin/account', label: 'Account' },
]

const desktopLink = ({ isActive }) =>
  `whitespace-nowrap text-[11px] uppercase tracking-[0.18em] transition-colors ${
    isActive ? 'text-foreground' : 'text-muted hover:text-foreground'
  }`

const mobileLink = ({ isActive }) =>
  `flex-1 whitespace-nowrap border-b-2 py-3.5 text-center text-[11px] uppercase tracking-[0.18em] transition-colors ${
    isActive ? 'border-highlight text-foreground' : 'border-transparent text-muted'
  }`

export default function AdminShell({ children }) {
  const { admin, logout } = useAuth()

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <Container className="flex flex-wrap items-center justify-between gap-x-6 py-3">
          <div className="flex items-center gap-8">
            <Link to="/admin" className="font-serif text-xl">
              Admin
            </Link>
            <nav aria-label="Admin" className="hidden items-center gap-6 sm:flex">
              {items.map(({ to, label }) => (
                <NavLink key={to} to={to} className={desktopLink}>
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4 sm:gap-5">
            <Link
              to="/"
              className="whitespace-nowrap text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-foreground"
            >
              View site
            </Link>
            <Button onClick={logout} className="px-4 py-2">
              Sign out
            </Button>
          </div>

          <nav aria-label="Admin pages" className="order-last mt-3 flex w-full border-t border-line sm:hidden">
            {items.map(({ to, label }) => (
              <NavLink key={to} to={to} className={mobileLink}>
                {label}
              </NavLink>
            ))}
          </nav>
        </Container>
      </header>

      {!admin.twoFactorEnabled && (
        <div className="border-b border-accent/40 bg-accent/10">
          <Container className="py-3 text-sm">
            Your login is protected by a password only.{' '}
            <Link to="/admin/account" className="underline underline-offset-4">
              Turn on two-factor login
            </Link>
          </Container>
        </div>
      )}

      <main className="py-12 lg:py-16">
        <Container>{children}</Container>
      </main>
    </div>
  )
}
