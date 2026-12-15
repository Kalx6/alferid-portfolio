import { useState } from 'react'
import FormField, { fieldProps } from './FormField'
import PasswordInput from './PasswordInput'
import Button from '../ui/Button'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'

const spaced = (secret) => secret.match(/.{1,4}/g)?.join(' ') ?? secret

const codeInput = {
  type: 'text',
  inputMode: 'numeric',
  autoComplete: 'one-time-code',
  pattern: '[0-9 ]*',
  maxLength: 7,
}

export default function TwoFactorSection() {
  const { admin, request, refresh } = useAuth()
  const [setup, setSetup] = useState(null) // { qr, secret } while the owner is setting it up
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')

  async function run(action) {
    if (busy) return
    setBusy(true)
    setErrors({})
    setMessage('')
    try {
      await action()
    } catch (err) {
      if (err instanceof ApiError && err.body?.fields) {
        setErrors(err.body.fields)
      } else if (!(err instanceof ApiError && err.status === 401)) {
        setMessage(err instanceof ApiError && err.status < 500 ? err.message : 'Something went wrong. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  const startSetup = () =>
    run(async () => {
      setNotice('')
      setSetup(await request('/admin/2fa/setup', { method: 'POST' }))
    })

  function enable(event) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code'))
    return run(async () => {
      await request('/admin/2fa/enable', { method: 'POST', body: { code } })
      setSetup(null)
      setNotice('Two-factor login is on. From now on, signing in needs your password and a code from your app.')
      await refresh()
    })
  }

  function disable(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    return run(async () => {
      await request('/admin/2fa/disable', { method: 'POST', body: { password: data.password, code: data.code } })
      form.reset()
      setNotice('Two-factor login is off.')
      await refresh()
    })
  }

  return (
    <section aria-labelledby="two-factor-heading" className="mt-16 max-w-md space-y-6">
      <h2 id="two-factor-heading" className="text-[10px] font-normal uppercase tracking-[0.18em] text-label">
        Two-factor login
      </h2>

      {notice && (
        <p role="status" className="border border-accent/60 bg-accent/10 p-4 text-sm leading-relaxed">
          {notice}
        </p>
      )}
      {message && (
        <p role="alert" className="border border-red-400/60 bg-red-400/10 p-4 text-sm">
          {message}
        </p>
      )}

      {admin.twoFactorEnabled ? (
        <form noValidate onSubmit={disable} aria-busy={busy} className="space-y-6">
          <p className="text-sm leading-relaxed text-muted">
            It&rsquo;s <span className="text-foreground">on</span>. Signing in needs your password and a 6-digit
            code. To turn it off, enter your password and a current code.
          </p>

          <FormField id="field-password" label="Password" required error={errors.password}>
            <PasswordInput
              name="password"
              autoComplete="current-password"
              {...fieldProps('field-password', errors.password)}
            />
          </FormField>

          <FormField id="field-code" label="Code from your app" required error={errors.code}>
            <input name="code" {...codeInput} {...fieldProps('field-code', errors.code)} />
          </FormField>

          <Button type="submit" disabled={busy} className="disabled:cursor-wait disabled:opacity-60">
            Turn off two-factor login
          </Button>
        </form>
      ) : setup ? (
        <form noValidate onSubmit={enable} aria-busy={busy} className="space-y-6">
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted">
            <li>Install an authenticator app (Google Authenticator or Microsoft Authenticator).</li>
            <li>In the app, add an account and scan this picture.</li>
            <li>Type the 6-digit code the app shows.</li>
          </ol>

          <img
            src={setup.qr}
            alt="QR code to scan with your authenticator app"
            width="240"
            height="240"
            className="bg-white p-2"
          />

          <div>
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Can&rsquo;t scan? Type this key instead</p>
            <p className="mt-1 select-all break-all font-mono text-sm">{spaced(setup.secret)}</p>
          </div>

          <FormField id="field-setupCode" label="Code from your app" required error={errors.code}>
            <input name="code" {...codeInput} {...fieldProps('field-setupCode', errors.code)} />
          </FormField>

          <div className="flex flex-wrap gap-4">
            <Button type="submit" variant="solid" disabled={busy} className="disabled:cursor-wait disabled:opacity-60">
              Turn on
            </Button>
            <Button
              onClick={() => {
                setSetup(null)
                setErrors({})
              }}
              variant="link"
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          <p className="text-sm leading-relaxed text-muted">
            It&rsquo;s <span className="text-foreground">off</span>. Turn it on so that a stolen or guessed password
            alone can&rsquo;t open your admin. It takes about a minute and needs your phone.
          </p>
          <Button onClick={startSetup} variant="solid" disabled={busy} className="disabled:cursor-wait disabled:opacity-60">
            Set up two-factor login
          </Button>
        </div>
      )}
    </section>
  )
}
