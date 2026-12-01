import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Button from '../../components/ui/Button'
import PasswordInput from '../../components/admin/PasswordInput'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'

const inputClasses =
  'w-full border border-line bg-surface-raised/40 px-4 py-3 text-sm text-foreground placeholder:text-muted/60 focus:border-highlight/60'

export default function Login() {
  const { status, login } = useAuth()
  const location = useLocation()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (status === 'loading') return null
  if (status === 'signedIn') return <Navigate to={location.state?.from ?? '/admin'} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const form = new FormData(event.currentTarget)
    setSubmitting(true)
    setError('')

    try {
      await login(String(form.get('email')).trim(), String(form.get('password')))
    } catch (err) {
      const known = err instanceof ApiError && err.status < 500
      setError(known ? err.message : 'Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6 py-16">
      <div className="w-full max-w-md">
        <p className="text-[10px] uppercase tracking-[0.18em] text-label">Admin</p>
        <h1 className="mt-2 font-serif text-4xl tracking-[-0.02em]">Sign in</h1>

        <form
          onSubmit={handleSubmit}
          aria-busy={submitting}
          className="mt-8 space-y-6 border border-line bg-surface/60 p-6 sm:p-8"
        >
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[10px] uppercase tracking-[0.14em] text-foreground/80"
            >
              Email address
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className={`${inputClasses} mt-2`}
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-[10px] uppercase tracking-[0.14em] text-foreground/80"
            >
              Password
            </label>
            <div className="mt-2">
              <PasswordInput
                id="admin-password"
                name="password"
                autoComplete="current-password"
                required
                className={inputClasses}
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="border border-red-400/60 bg-red-400/10 p-3 text-sm text-foreground">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="solid"
            disabled={submitting}
            className="w-full py-4 disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? <>Signing in&hellip;</> : 'Sign in'}
          </Button>
        </form>
      </div>
    </main>
  )
}
