import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Container from '../ui/Container'
import Button from '../ui/Button'
import { contact } from '../../data/contact'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const controlClasses =
  'w-full border bg-surface-raised/40 px-4 py-3 text-sm text-foreground transition-colors placeholder:text-muted/60 focus:border-highlight/60'

function Field({ id, label, required, error, className = '', children }) {
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="block text-[10px] uppercase tracking-[0.14em] text-foreground/80"
      >
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <div className="mt-2">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  )
}

export default function Contact() {
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [errorMessage, setErrorMessage] = useState('')

  const disciplines = contact.disciplines ?? []
  const details = [
    ['Location', contact.studio],
    ['Timezone', contact.timezone],
  ].filter(([, value]) => value)

  const control = (name) => ({
    id: `contact-${name}`,
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `contact-${name}-error` : undefined,
    className: `${controlClasses} ${errors[name] ? 'border-red-400/70' : 'border-line'}`,
  })

  const focusField = (name) => document.getElementById(`contact-${name}`)?.focus()

  function handleChange(event) {
    const { name } = event.target
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[name]
        return next
      })
    }
    setStatus((current) => (current === 'sending' ? current : 'idle'))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (status === 'sending') return

    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    const next = {}

    if (!data.name.trim()) next.name = 'Please enter your name.'
    if (!data.email.trim()) next.email = 'Please enter your email address.'
    else if (!emailPattern.test(data.email.trim())) next.email = 'Please enter a valid email address.'
    if (!data.scope.trim()) next.scope = 'Please describe your project.'

    setErrors(next)
    const firstInvalid = Object.keys(next)[0]
    if (firstInvalid) {
      setStatus('idle')
      focusField(firstInvalid)
      return
    }

    setStatus('sending')
    setErrorMessage('')

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const payload = await res.json().catch(() => ({}))

      if (res.ok) {
        form.reset()
        setErrors({})
        setStatus('sent')
        return
      }

      if (res.status === 400 && payload.fields) {
        setErrors(payload.fields)
        setStatus('idle')
        focusField(Object.keys(payload.fields)[0])
        return
      }

      setErrorMessage(res.status === 429 ? payload.error ?? '' : '')
      setStatus('error')
    } catch {
      setErrorMessage('')
      setStatus('error')
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-heading" className="py-24 lg:py-40">
      <Container className="grid gap-16 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="text-[10px] uppercase tracking-[0.18em] text-label">{contact.label}</p>
          <h2
            id="contact-heading"
            className="mt-2 max-w-sm font-serif text-5xl leading-[1.05] tracking-[-0.02em] lg:text-6xl"
          >
            {contact.title}
          </h2>
          <p className="mt-8 max-w-md leading-relaxed text-muted">{contact.intro}</p>

          {(contact.email || details.length > 0) && (
            <div className="mt-10 border-t border-line pt-6">
              {contact.email && (
                <>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Email</p>
                  <a
                    href={`mailto:${contact.email}`}
                    className="mt-1 inline-block font-serif text-2xl underline decoration-foreground/40 underline-offset-4 transition-colors hover:decoration-foreground"
                  >
                    {contact.email}
                  </a>
                </>
              )}

              {details.length > 0 && (
                <dl className="mt-8 grid grid-cols-2 gap-6">
                  {details.map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">{label}</dt>
                      <dd className="mt-1 text-sm">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}

          {contact.response && (
            <div className="mt-10 border border-line bg-surface/60 p-5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-label">
                {contact.response.title}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{contact.response.text}</p>
            </div>
          )}
        </div>

        <form
          noValidate
          onSubmit={handleSubmit}
          onChange={handleChange}
          aria-label="Contact form"
          aria-busy={status === 'sending'}
          className="relative border border-line bg-surface/60 p-6 sm:p-8 lg:col-span-7 lg:p-10"
        >
          {/* Spam trap: hidden from people and screen readers. Bots tend to fill it in. */}
          <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="contact-name" label="Your name" required error={errors.name}>
              <input
                type="text"
                autoComplete="name"
                placeholder="e.g. Kalid Abdulkerim"
                aria-required="true"
                {...control('name')}
              />
            </Field>
            <Field id="contact-email" label="Email address" required error={errors.email}>
              <input
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                aria-required="true"
                {...control('email')}
              />
            </Field>

            <Field id="contact-discipline" label="What do you need?">
              <div className="relative">
                <select
                  defaultValue={disciplines[0]}
                  {...control('discipline')}
                  className={`${control('discipline').className} appearance-none pr-10`}
                >
                  {disciplines.map((option) => (
                    <option key={option} value={option} className="bg-surface">
                      {option}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
                />
              </div>
            </Field>
            <Field id="contact-delivery" label="When do you need it?">
              <input type="text" placeholder="e.g. End of March" {...control('delivery')} />
            </Field>

            <Field
              id="contact-scope"
              label="About your project"
              required
              error={errors.scope}
              className="sm:col-span-2"
            >
              <textarea
                rows={5}
                placeholder="Tell me about your project: what you need, who it's for, and any ideas you have."
                aria-required="true"
                {...control('scope')}
                className={`${control('scope').className} resize-y`}
              />
            </Field>
          </div>

          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[16rem] text-[10px] uppercase leading-relaxed tracking-[0.1em] text-muted">
              {contact.confidentiality}
            </p>
            <Button
              type="submit"
              variant="solid"
              disabled={status === 'sending'}
              className="px-8 py-4 disabled:cursor-wait disabled:opacity-60"
            >
              {status === 'sending' ? <>Sending&hellip;</> : 'Send message'}
            </Button>
          </div>

          {status === 'sent' && (
            <p
              role="status"
              className="mt-8 border border-accent/60 bg-accent/10 p-4 text-sm leading-relaxed text-foreground"
            >
              Thank you. Your message was received.
            </p>
          )}

          {status === 'error' && (
            <p
              role="alert"
              className="mt-8 border border-red-400/60 bg-red-400/10 p-4 text-sm leading-relaxed text-foreground"
            >
              {errorMessage || 'Something went wrong and your message wasn\u2019t sent. Please try again'}
              {contact.email && (
                <>
                  {errorMessage ? ' or email ' : ', or email '}
                  <a href={`mailto:${contact.email}`} className="underline underline-offset-4">
                    {contact.email}
                  </a>
                </>
              )}
              .
            </p>
          )}
        </form>
      </Container>
    </section>
  )
}
