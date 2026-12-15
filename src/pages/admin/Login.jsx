import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Button from '../../components/ui/Button'
import PasswordInput from '../../components/admin/PasswordInput'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'

const inputClasses =
  'w-full border border-line bg-surface-raised/40 px-4 py-3 text-sm text-foreground placeholder:text-muted/60 focus:border-highlight/60'

const labelClasses = 'block text-[10px] uppercase tracking-[0.14em] text-foreground/80'

export default function Login() {
  const { status, login, verifyTwoFactor } = useAuth()
  const location = useLocation()
  const [challenge, setChallenge] = useState(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (status === 'loading') return null
  if (status === 'signedIn') return <Navigate to={location.state?.from ?? '/admin'} replace />

  function fail(err) {
    const known = err instanceof ApiError && err.status < 500
    setError(known ? err.message : 'Something went wrong. Please try again.')
    if (err instanceof ApiError && err.body?.restart) setChallenge(null)
    setSubmitting(false)
  }

  async function handleCredentials(event) {
    event.preventDefault()
    if (submitting) return

    const form = new FormData(event.currentTarget)
    setSubmitting(true)
    setError('')

    try {
      const next = await login(String(form.get('email')).trim(), String(form.get('password')))
      if (next) {
        setChallenge(next.challenge)
        setSubmitting(false)
      }
    } catch (err) {
      fail(err)
    }
  }

  async function handleCode(event) {
    event.preventDefault()
    if (submitting) return

    const code = String(new FormData(event.currentTarget).get('code')).replace(/\s+/g, '')
    setSubmitting(true)
    setError('')

    try {
      await verifyTwoFactor(challenge, code)
    } catch (err) {
      fail(err)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-6 py-16">
      <div className="w-full max-w-md">
        <p className="text-[10px] uppercase tracking-[0.18em] text-label">Admin</p>
        <h1 className="mt-2 font-serif text-4xl tracking-[-0.02em]">
          {challenge ? 'Enter your code' : 'Sign in'}
        </h1>

        {!challenge ? (
          <form
            onSubmit={handleCredentials}
            aria-busy={submitting}
            className="mt-8 space-y-6 border border-line bg-surface/60 p-6 sm:p-8"
          >
            <div>
              <label htmlFor="admin-email" className={labelClasses}>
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
              <label htmlFor="admin-password" className={labelClasses}>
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
        ) : (
          <form
            onSubmit={handleCode}
            aria-busy={submitting}
            className="mt-8 space-y-6 border border-line bg-surface/60 p-6 sm:p-8"
          >
            <div>
              <label htmlFor="admin-code" className={labelClasses}>
                6-digit code from your authenticator app
              </label>
              <input
                id="admin-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9 ]*"
                maxLength={7}
                required
                autoFocus
                className={`${inputClasses} mt-2 text-lg tracking-[0.3em]`}
              />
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
              {submitting ? <>Checking&hellip;</> : 'Verify and sign in'}
            </Button>

            <button
              type="button"
              onClick={() => {
                setChallenge(null)
                setError('')
              }}
              className="text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-foreground"
            >
              Back
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
