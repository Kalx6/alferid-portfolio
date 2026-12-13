import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowUp, Plus } from 'lucide-react'
import AdminShell from '../../components/admin/AdminShell'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { usePageTitle } from '../../hooks/usePageTitle'
import { clearProjectsCache } from '../../hooks/useProjects'
import { ApiError } from '../../lib/api'
import { imageUrl } from '../../lib/images'

const rowButton =
  'inline-flex items-center gap-1.5 border border-line px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:border-foreground/40 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40'

export default function ProjectsList() {
  const { request } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [status, setStatus] = useState('loading')
  const [projects, setProjects] = useState([])
  const [busy, setBusy] = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.notice ?? '')

  usePageTitle('Projects \u2014 Admin')

  // Show the "saved" message once, not again after a refresh.
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  const load = useCallback(() => {
    setStatus('loading')
    request('/admin/projects')
      .then((data) => {
        setProjects(data.projects)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [request])

  useEffect(() => {
    load()
  }, [load])

  async function run(action, failMessage) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) setError(failMessage)
    } finally {
      setBusy(false)
    }
  }

  const togglePublished = (project) =>
    run(async () => {
      const data = await request(`/admin/projects/${project.id}`, {
        method: 'PATCH',
        body: { published: !project.published },
      })
      setProjects((list) => list.map((item) => (item.id === data.project.id ? data.project : item)))
      clearProjectsCache()
    }, 'Could not change the status. Please try again.')

  const move = (index, delta) =>
    run(async () => {
      const target = index + delta
      if (target < 0 || target >= projects.length) return

      const previous = projects
      const next = [...projects]
      ;[next[index], next[target]] = [next[target], next[index]]
      setProjects(next)

      try {
        await request('/admin/projects/reorder', {
          method: 'POST',
          body: { ids: next.map((item) => item.id) },
        })
        clearProjectsCache()
      } catch (err) {
        setProjects(previous)
        throw err
      }
    }, 'Could not save the new order. Please try again.')

  const remove = (project) =>
    run(async () => {
      await request(`/admin/projects/${project.id}`, { method: 'DELETE' })
      setProjects((list) => list.filter((item) => item.id !== project.id))
      setConfirmId(null)
      setNotice('Project deleted.')
      clearProjectsCache()
    }, 'Could not delete the project. Please try again.')

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-[-0.02em] lg:text-5xl">Projects</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            The order here is the order on your website, and the first project is the featured one on the home page. New projects are added at the top. Drafts are only visible to you.
          </p>
        </div>
        <Button to="/admin/projects/new" variant="solid">
          <Plus size={14} aria-hidden="true" /> Add project
        </Button>
      </div>

      {notice && (
        <p role="status" className="mt-8 border border-accent/60 bg-accent/10 p-4 text-sm">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-8 border border-red-400/60 bg-red-400/10 p-4 text-sm">
          {error}
        </p>
      )}

      {status === 'loading' && (
        <p role="status" className="mt-10 text-muted">
          Loading projects&hellip;
        </p>
      )}

      {status === 'error' && (
        <div role="alert" className="mt-10 border border-line bg-surface/40 p-8">
          <p className="text-muted">The projects couldn&rsquo;t be loaded.</p>
          <Button onClick={load} className="mt-5">
            Try again
          </Button>
        </div>
      )}

      {status === 'ready' && projects.length === 0 && (
        <p className="mt-10 text-muted">No projects yet. Add your first one.</p>
      )}

      {status === 'ready' && projects.length > 0 && (
        <ol className="mt-10 divide-y divide-line border-y border-line">
          {projects.map((project, index) => (
            <li key={project.id} className="py-5">
              <div className="flex flex-wrap items-center gap-4 sm:flex-nowrap">
                <div
                  className={`size-16 shrink-0 overflow-hidden ${
                    project.cover.tone === 'light' ? 'bg-white' : 'bg-surface-raised'
                  }`}
                >
                  <img
                    src={imageUrl(project.cover.src, 160)}
                    alt=""
                    loading="lazy"
                    className="size-full object-contain"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-serif text-xl">{project.title}</h2>
                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${
                        project.published
                          ? 'border border-accent/60 text-highlight'
                          : 'border border-line text-muted'
                      }`}
                    >
                      {project.published ? 'Live' : 'Draft'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">{project.category}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                    aria-label={`Move ${project.title} up`}
                    className={rowButton}
                  >
                    <ArrowUp size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={busy || index === projects.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={`Move ${project.title} down`}
                    className={rowButton}
                  >
                    <ArrowDown size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => togglePublished(project)}
                    className={rowButton}
                  >
                    {project.published ? 'Hide' : 'Publish'}
                  </button>
                  <Link to={`/admin/projects/${project.id}`} className={rowButton}>
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmId(project.id)}
                    className={`${rowButton} hover:border-red-400/60 hover:text-red-300`}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {confirmId === project.id && (
                <div
                  role="alertdialog"
                  aria-label={`Delete ${project.title}?`}
                  className="mt-4 flex flex-wrap items-center gap-4 border border-red-400/40 bg-red-400/5 p-4"
                >
                  <p className="text-sm">Delete &ldquo;{project.title}&rdquo;? This can&rsquo;t be undone.</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => remove(project)}
                      className={`${rowButton} border-red-400/60 text-red-300`}
                    >
                      Yes, delete
                    </button>
                    <button type="button" onClick={() => setConfirmId(null)} className={rowButton}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </AdminShell>
  )
}

