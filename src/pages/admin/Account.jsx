import { useState } from 'react'
import AdminShell from '../../components/admin/AdminShell'
import FormField, { fieldProps } from '../../components/admin/FormField'
import PasswordInput from '../../components/admin/PasswordInput'
import TwoFactorSection from '../../components/admin/TwoFactorSection'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { usePageTitle } from '../../hooks/usePageTitle'
import { ApiError } from '../../lib/api'

export default function Account() {
  const { admin, request } = useAuth()
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | saving | saved | error
  const [message, setMessage] = useState('')

  usePageTitle('Account \u2014 Admin')

  const focusField = (name) => document.getElementById(`field-${name}`)?.focus()

  function clear(name) {
    setStatus((current) => (current === 'saved' ? 'idle' : current))
    if (errors[name]) {
      setErrors((previous) => {
        const next = { ...previous }
        delete next[name]
        return next
      })
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (status === 'saving') return

    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    const found = {}

    if (!data.currentPassword) found.currentPassword = 'Please enter your current password.'
    if (data.newPassword.length < 12) found.newPassword = 'Use at least 12 characters.'
    else if (data.newPassword === data.currentPassword) {
      found.newPassword = 'Choose a password you have not used before.'
    }
    if (data.confirmPassword !== data.newPassword) found.confirmPassword = 'The two passwords do not match.'

    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) {
      setStatus('idle')
      focusField(first)
      return
    }

    setStatus('saving')
    setMessage('')

    try {
      await request('/admin/password', {
        method: 'POST',
        body: { currentPassword: data.currentPassword, newPassword: data.newPassword },
      })
      form.reset()
      setErrors({})
      setStatus('saved')
    } catch (err) {
      if (err instanceof ApiError && err.body?.fields) {
        setErrors(err.body.fields)
        setStatus('idle')
        focusField(Object.keys(err.body.fields)[0])
      } else if (err instanceof ApiError && err.status === 429) {
        setMessage(err.message)
        setStatus('error')
      } else if (!(err instanceof ApiError && err.status === 401)) {
        setMessage('')
        setStatus('error')
      }
    }
  }

  return (
    <AdminShell>
      <h1 className="font-serif text-4xl tracking-[-0.02em] lg:text-5xl">Account</h1>
      <p className="mt-3 text-sm text-muted">Signed in as {admin.email}</p>

      <form noValidate onSubmit={handleSubmit} aria-busy={status === 'saving'} className="mt-10 max-w-md space-y-6">
        <h2 className="text-[10px] font-normal uppercase tracking-[0.18em] text-label">Change password</h2>

        <FormField id="field-currentPassword" label="Current password" required error={errors.currentPassword}>
          <PasswordInput
            name="currentPassword"
            autoComplete="current-password"
            onChange={() => clear('currentPassword')}
            {...fieldProps('field-currentPassword', errors.currentPassword)}
          />
        </FormField>

        <FormField
          id="field-newPassword"
          label="New password"
          required
          hint="At least 12 characters. A few random words work well."
          error={errors.newPassword}
        >
          <PasswordInput
            name="newPassword"
            autoComplete="new-password"
            onChange={() => clear('newPassword')}
            {...fieldProps('field-newPassword', errors.newPassword)}
          />
        </FormField>

        <FormField id="field-confirmPassword" label="Repeat the new password" required error={errors.confirmPassword}>
          <PasswordInput
            name="confirmPassword"
            autoComplete="new-password"
            onChange={() => clear('confirmPassword')}
            {...fieldProps('field-confirmPassword', errors.confirmPassword)}
          />
        </FormField>

        {status === 'saved' && (
          <p role="status" className="border border-accent/60 bg-accent/10 p-4 text-sm leading-relaxed">
            Password changed. Any other device that was signed in has been signed out.
          </p>
        )}

        {status === 'error' && (
          <p role="alert" className="border border-red-400/60 bg-red-400/10 p-4 text-sm">
            {message || 'Something went wrong and your password was not changed. Please try again.'}
          </p>
        )}

        <Button
          type="submit"
          variant="solid"
          disabled={status === 'saving'}
          className="px-8 py-4 disabled:cursor-wait disabled:opacity-60"
        >
          {status === 'saving' ? <>Saving&hellip;</> : 'Change password'}
        </Button>
      </form>

      <TwoFactorSection />
    </AdminShell>
  )
}

