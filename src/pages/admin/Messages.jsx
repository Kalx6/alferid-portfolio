import { useCallback, useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import AdminShell from '../../components/admin/AdminShell'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { usePageTitle } from '../../hooks/usePageTitle'
import { ApiError } from '../../lib/api'

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

const preview = (text) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > 110 ? `${flat.slice(0, 110)}\u2026` : flat
}

const actionButton =
  'inline-flex items-center gap-1.5 border border-line px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:border-foreground/40 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40'

export default function Messages() {
  const { request } = useAuth()
  const [status, setStatus] = useState('loading')
  const [messages, setMessages] = useState([])
  const [openId, setOpenId] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  usePageTitle('Messages \u2014 Admin')

  const load = useCallback(() => {
    setStatus('loading')
    request('/admin/messages')
      .then((data) => {
        setMessages(data.messages)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [request])

  useEffect(() => {
    load()
  }, [load])

  const unread = messages.filter((message) => !message.read).length

  async function attempt(action, failMessage) {
    setError('')
    try {
      await action()
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) setError(failMessage)
    }
  }

  const setRead = (message, read) =>
    attempt(async () => {
      const data = await request(`/admin/messages/${message.id}`, { method: 'PATCH', body: { read } })
      setMessages((list) => list.map((item) => (item.id === message.id ? data.message : item)))
    }, 'Could not update the message. Please try again.')

  function toggle(message) {
    const opening = openId !== message.id
    setOpenId(opening ? message.id : null)
    setConfirmId(null)
    if (opening && !message.read) setRead(message, true)
  }

  async function markAllRead() {
    setBusy(true)
    await attempt(async () => {
      await request('/admin/messages/mark-all-read', { method: 'POST' })
      setMessages((list) => list.map((item) => ({ ...item, read: true })))
    }, 'Could not update the messages. Please try again.')
    setBusy(false)
  }

  async function remove(message) {
    setBusy(true)
    await attempt(async () => {
      await request(`/admin/messages/${message.id}`, { method: 'DELETE' })
      setMessages((list) => list.filter((item) => item.id !== message.id))
      setOpenId(null)
      setConfirmId(null)
    }, 'Could not delete the message. Please try again.')
    setBusy(false)
  }

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-[-0.02em] lg:text-5xl">Messages</h1>
          <p className="mt-3 text-sm text-muted">
            {status === 'ready' && (unread > 0 ? `${unread} unread` : 'All caught up')}
          </p>
        </div>
        {unread > 0 && (
          <Button onClick={markAllRead} disabled={busy}>
            Mark all as read
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-8 border border-red-400/60 bg-red-400/10 p-4 text-sm">
          {error}
        </p>
      )}

      {status === 'loading' && (
        <p role="status" className="mt-10 text-muted">
          Loading messages&hellip;
        </p>
      )}

      {status === 'error' && (
        <div role="alert" className="mt-10 border border-line bg-surface/40 p-8">
          <p className="text-muted">The messages couldn&rsquo;t be loaded.</p>
          <Button onClick={load} className="mt-5">
            Try again
          </Button>
        </div>
      )}

      {status === 'ready' && messages.length === 0 && (
        <p className="mt-10 text-muted">No messages yet. They&rsquo;ll appear here when someone writes to you.</p>
      )}

      {status === 'ready' && messages.length > 0 && (
        <ul className="mt-10 divide-y divide-line border-y border-line">
          {messages.map((message) => {
            const open = openId === message.id
            const panelId = `message-${message.id}`

            return (
              <li key={message.id}>
                <h2 className="m-0 font-sans text-base font-normal">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => toggle(message)}
                    className="flex w-full items-start gap-4 py-5 text-left transition-colors hover:bg-surface/40"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-2 size-2 shrink-0 rounded-full ${message.read ? 'bg-transparent' : 'bg-label'}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <span className={message.read ? 'text-foreground/80' : 'font-medium text-foreground'}>
                          {!message.read && <span className="sr-only">Unread. </span>}
                          {message.name}
                        </span>
                        <time dateTime={message.createdAt} className="text-xs text-muted">
                          {dateFormat.format(new Date(message.createdAt))}
                        </time>
                      </span>
                      <span className="mt-1 block truncate text-sm text-muted">{preview(message.scope)}</span>
                    </span>
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className={`mt-1.5 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                </h2>

                {open && (
                  <div id={panelId} className="space-y-6 pb-8 pl-6 pr-2 sm:pl-10">
                    <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Email</dt>
                        <dd className="mt-1 break-all">
                          <a href={`mailto:${message.email}`} className="underline underline-offset-4">
                            {message.email}
                          </a>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Received</dt>
                        <dd className="mt-1">{dateFormat.format(new Date(message.createdAt))}</dd>
                      </div>
                      {message.discipline && (
                        <div>
                          <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">Needs</dt>
                          <dd className="mt-1">{message.discipline}</dd>
                        </div>
                      )}
                      {message.delivery && (
                        <div>
                          <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">When</dt>
                          <dd className="mt-1">{message.delivery}</dd>
                        </div>
                      )}
                    </dl>

                    <div>
                      <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Message</p>
                      <p className="mt-2 max-w-2xl whitespace-pre-wrap break-words leading-relaxed">
                        {message.scope}
                      </p>
                    </div>

                    {!message.emailSent && (
                      <p className="max-w-2xl border border-line bg-surface/40 p-3 text-xs leading-relaxed text-muted">
                        The email notification for this message didn&rsquo;t go out, so this page is the only place
                        it appears.
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`mailto:${message.email}?subject=${encodeURIComponent('Re: your message')}`}
                        className={actionButton}
                      >
                        Reply by email
                      </a>
                      <button type="button" disabled={busy} onClick={() => setRead(message, false)} className={actionButton}>
                        Mark as unread
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmId(message.id)}
                        className={`${actionButton} hover:border-red-400/60 hover:text-red-300`}
                      >
                        Delete
                      </button>
                    </div>

                    {confirmId === message.id && (
                      <div
                        role="alertdialog"
                        aria-label="Delete this message?"
                        className="flex flex-wrap items-center gap-4 border border-red-400/40 bg-red-400/5 p-4"
                      >
                        <p className="text-sm">Delete this message? This can&rsquo;t be undone.</p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => remove(message)}
                            className={`${actionButton} border-red-400/60 text-red-300`}
                          >
                            Yes, delete
                          </button>
                          <button type="button" onClick={() => setConfirmId(null)} className={actionButton}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </AdminShell>
  )
}
