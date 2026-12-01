import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import AdminShell from '../../components/admin/AdminShell'
import FormField, { fieldProps } from '../../components/admin/FormField'
import ImageEditor from '../../components/admin/ImageEditor'
import UploadButton from '../../components/admin/UploadButton'
import Button from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { usePageTitle } from '../../hooks/usePageTitle'
import { clearProjectsCache } from '../../hooks/useProjects'
import { ApiError } from '../../lib/api'
import { filters } from '../../data/projects'

const groups = filters.filter((filter) => filter.id !== 'all')

const emptyForm = {
  title: '',
  category: '',
  filter: groups[0].id,
  shortDescription: '',
  description: '',
  deliverablesText: '',
  year: '',
  client: '',
  role: '',
  published: false,
  cover: null,
  gallery: [],
}

const splitLines = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

function toForm(project) {
  return {
    title: project.title,
    category: project.category,
    filter: project.filter,
    shortDescription: project.shortDescription,
    description: project.description,
    deliverablesText: (project.deliverables ?? []).join('\n'),
    year: project.year ?? '',
    client: project.client ?? '',
    role: project.role ?? '',
    published: project.published,
    cover: project.cover,
    gallery: project.gallery ?? [],
  }
}

function validate(form) {
  const found = {}
  if (!form.title.trim()) found.title = 'Please enter a title.'
  if (!form.category.trim()) found.category = 'Please enter a category.'
  if (!form.shortDescription.trim()) found.shortDescription = 'Please enter a short description.'
  if (!form.description.trim()) found.description = 'Please enter a description.'
  if (splitLines(form.deliverablesText).length > 12) {
    found.deliverables = 'Please use 12 deliverables or fewer.'
  }
  if (!form.cover) found['cover.src'] = 'Please add a cover image.'
  else if (!form.cover.alt?.trim()) found['cover.alt'] = 'Please describe the cover image.'
  form.gallery.forEach((image, index) => {
    if (!image.alt?.trim()) found[`gallery.${index}.alt`] = 'Please describe this image.'
  })
  return found
}

export default function ProjectForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const { request } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState(emptyForm)
  const [slug, setSlug] = useState('')
  const [loadState, setLoadState] = useState(editing ? 'loading' : 'ready')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  usePageTitle(editing ? 'Edit project \u2014 Admin' : 'New project \u2014 Admin')

  useEffect(() => {
    if (!editing) return
    let cancelled = false
    request(`/admin/projects/${id}`)
      .then(({ project }) => {
        if (cancelled) return
        setForm(toForm(project))
        setSlug(project.slug)
        setLoadState('ready')
      })
      .catch((err) => {
        if (!cancelled) setLoadState(err instanceof ApiError && err.status === 404 ? 'missing' : 'error')
      })
    return () => {
      cancelled = true
    }
  }, [editing, id, request])

  const clearErrors = useCallback((prefix) => {
    setErrors((previous) => {
      const entries = Object.entries(previous).filter(
        ([key]) => key !== prefix && !key.startsWith(`${prefix}.`),
      )
      return entries.length === Object.keys(previous).length ? previous : Object.fromEntries(entries)
    })
  }, [])

  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
    clearErrors(name)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return

    const found = validate(form)
    setErrors(found)
    const firstKey = Object.keys(found)[0]
    if (firstKey) {
      setFormError('Please check the highlighted fields.')
      document.getElementById(`field-${firstKey.replace(/\./g, '-')}`)?.focus()
      return
    }

    setSaving(true)
    setFormError('')

    const body = {
      title: form.title,
      category: form.category,
      filter: form.filter,
      shortDescription: form.shortDescription,
      description: form.description,
      deliverables: splitLines(form.deliverablesText),
      year: form.year,
      client: form.client,
      role: form.role,
      published: form.published,
      cover: form.cover,
      gallery: form.gallery,
    }

    try {
      await request(editing ? `/admin/projects/${id}` : '/admin/projects', {
        method: editing ? 'PATCH' : 'POST',
        body,
      })
      clearProjectsCache()
      navigate('/admin/projects', {
        state: { notice: editing ? 'Changes saved.' : 'Project added.' },
      })
    } catch (err) {
      if (err instanceof ApiError && err.body?.fields) {
        setErrors(err.body.fields)
        setFormError('Please check the highlighted fields.')
      } else if (!(err instanceof ApiError && err.status === 401)) {
        setFormError('Something went wrong and nothing was saved. Please try again.')
      }
      setSaving(false)
    }
  }

  const back = (
    <Link
      to="/admin/projects"
      className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-foreground"
    >
      <ArrowLeft size={14} aria-hidden="true" /> All projects
    </Link>
  )

  if (loadState !== 'ready') {
    return (
      <AdminShell>
        {back}
        <p role={loadState === 'loading' ? 'status' : 'alert'} className="mt-10 text-muted">
          {loadState === 'loading' && 'Loading project\u2026'}
          {loadState === 'missing' && 'This project doesn\u2019t exist (it may have been deleted).'}
          {loadState === 'error' && 'The project couldn\u2019t be loaded. Please try again.'}
        </p>
      </AdminShell>
    )
  }

  const sectionHeading = 'text-[10px] font-normal uppercase tracking-[0.18em] text-label'

  return (
    <AdminShell>
      {back}
      <h1 className="mt-6 font-serif text-4xl tracking-[-0.02em] lg:text-5xl">
        {editing ? 'Edit project' : 'Add project'}
      </h1>
      {editing && (
        <p className="mt-3 text-sm text-muted">
          Page address: <span className="text-foreground/90">/work/{slug}</span>
        </p>
      )}

      <form noValidate onSubmit={handleSubmit} aria-busy={saving} className="mt-10 max-w-3xl space-y-12">
        <section aria-labelledby="basics-heading" className="space-y-6">
          <h2 id="basics-heading" className={sectionHeading}>
            Basics
          </h2>

          <FormField id="field-title" label="Title" required error={errors.title}>
            <input
              type="text"
              maxLength={120}
              value={form.title}
              onChange={(event) => update('title', event.target.value)}
              {...fieldProps('field-title', errors.title)}
            />
          </FormField>

          <FormField
            id="field-category"
            label="Category"
            required
            hint="Shown under the title. Example: Logo & Brand Identity Design"
            error={errors.category}
          >
            <input
              type="text"
              maxLength={100}
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
              {...fieldProps('field-category', errors.category)}
            />
          </FormField>

          <FormField
            id="field-filter"
            label="Group"
            hint="Decides which tab on the website this project appears under."
            error={errors.filter}
          >
            <select
              value={form.filter}
              onChange={(event) => update('filter', event.target.value)}
              {...fieldProps('field-filter', errors.filter)}
            >
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.label}
                </option>
              ))}
            </select>
          </FormField>
        </section>

        <section aria-labelledby="text-heading" className="space-y-6">
          <h2 id="text-heading" className={sectionHeading}>
            Description
          </h2>

          <FormField
            id="field-shortDescription"
            label="Short description"
            required
            hint={`Shown on the project card. ${form.shortDescription.length}/300`}
            error={errors.shortDescription}
          >
            <textarea
              rows={3}
              maxLength={300}
              value={form.shortDescription}
              onChange={(event) => update('shortDescription', event.target.value)}
              {...fieldProps('field-shortDescription', errors.shortDescription, 'resize-y')}
            />
          </FormField>

          <FormField
            id="field-description"
            label="Full description"
            required
            hint="Shown on the project page."
            error={errors.description}
          >
            <textarea
              rows={8}
              maxLength={5000}
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              {...fieldProps('field-description', errors.description, 'resize-y')}
            />
          </FormField>

          <FormField
            id="field-deliverables"
            label="Key deliverables"
            hint="One per line, up to 12. Example: Logo Design"
            error={errors.deliverables}
          >
            <textarea
              rows={5}
              value={form.deliverablesText}
              onChange={(event) => update('deliverablesText', event.target.value)}
              {...fieldProps('field-deliverables', errors.deliverables, 'resize-y')}
            />
          </FormField>
        </section>

        <section aria-labelledby="cover-heading" className="space-y-4">
          <h2 id="cover-heading" className={sectionHeading}>
            Cover image
          </h2>
          <p className="text-xs leading-relaxed text-muted">
            The main picture, shown on the card and at the top of the project page. JPG, PNG, WebP,
            GIF, or AVIF, up to 10 MB.
          </p>

          {form.cover ? (
            <ImageEditor
              idPrefix="cover"
              value={form.cover}
              onChange={(value) => update('cover', value)}
              errors={{ alt: errors['cover.alt'] }}
            />
          ) : (
            <div>
              <UploadButton
                id="field-cover-src"
                label="Choose cover image"
                onUploaded={(uploaded) => update('cover', { ...uploaded, alt: '', tone: 'dark' })}
              />
              {errors['cover.src'] && <p className="mt-2 text-xs text-red-300">{errors['cover.src']}</p>}
            </div>
          )}
        </section>

        <section aria-labelledby="gallery-heading" className="space-y-4">
          <h2 id="gallery-heading" className={sectionHeading}>
            More images (optional)
          </h2>
          <p className="text-xs leading-relaxed text-muted">
            Extra pictures shown below the description, up to 12.
          </p>

          {form.gallery.map((image, index) => (
            <ImageEditor
              key={image.src}
              idPrefix={`gallery-${index}`}
              value={image}
              errors={{ alt: errors[`gallery.${index}.alt`] }}
              onChange={(value) =>
                update(
                  'gallery',
                  form.gallery.map((item, position) => (position === index ? value : item)),
                )
              }
              onRemove={() =>
                update(
                  'gallery',
                  form.gallery.filter((_, position) => position !== index),
                )
              }
            />
          ))}

          {form.gallery.length < 12 && (
            <UploadButton
              label="Add an image"
              onUploaded={(uploaded) =>
                update('gallery', [...form.gallery, { ...uploaded, alt: '', tone: 'dark' }])
              }
            />
          )}
        </section>

        <section aria-labelledby="details-heading" className="space-y-6">
          <h2 id="details-heading" className={sectionHeading}>
            Details (optional)
          </h2>
          <p className="text-xs leading-relaxed text-muted">
            Only filled-in details appear on the project page.
          </p>
          <div className="grid gap-6 sm:grid-cols-3">
            <FormField id="field-year" label="Year" error={errors.year}>
              <input
                type="text"
                maxLength={100}
                value={form.year}
                onChange={(event) => update('year', event.target.value)}
                {...fieldProps('field-year', errors.year)}
              />
            </FormField>
            <FormField id="field-client" label="Client" error={errors.client}>
              <input
                type="text"
                maxLength={100}
                value={form.client}
                onChange={(event) => update('client', event.target.value)}
                {...fieldProps('field-client', errors.client)}
              />
            </FormField>
            <FormField id="field-role" label="Your role" error={errors.role}>
              <input
                type="text"
                maxLength={100}
                value={form.role}
                onChange={(event) => update('role', event.target.value)}
                {...fieldProps('field-role', errors.role)}
              />
            </FormField>
          </div>
        </section>

        <section aria-labelledby="visibility-heading" className="space-y-4">
          <h2 id="visibility-heading" className={sectionHeading}>
            Visibility
          </h2>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(event) => update('published', event.target.checked)}
              className="mt-1 size-4 accent-accent"
            />
            <span>
              <span className="block text-sm">Show this project on my website</span>
              <span className="mt-1 block text-xs text-muted">
                Leave this off to keep it as a draft that only you can see.
              </span>
            </span>
          </label>
        </section>

        {formError && (
          <p role="alert" className="border border-red-400/60 bg-red-400/10 p-4 text-sm">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <Button
            type="submit"
            variant="solid"
            disabled={saving}
            className="px-8 py-4 disabled:cursor-wait disabled:opacity-60"
          >
            {saving ? <>Saving&hellip;</> : editing ? 'Save changes' : 'Add project'}
          </Button>
          <Button to="/admin/projects" variant="link">
            Cancel
          </Button>
        </div>
      </form>
    </AdminShell>
  )
}
