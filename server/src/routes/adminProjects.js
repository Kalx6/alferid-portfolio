import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { fieldErrors, parseId } from '../http.js'
import { createSchema, updateSchema } from '../projectSchema.js'
import { slugify, uniqueSlug } from '../slug.js'
import { deleteImages, imagePublicIds } from '../images.js'

const router = Router()

const invalid = (res, zodError) =>
  res.status(400).json({ error: 'Please check the highlighted fields.', fields: fieldErrors(zodError) })

const slugTaken = (res) =>
  res
    .status(409)
    .json({ error: 'That URL name is already used.', fields: { slug: 'That URL name is already used.' } })

// All projects, drafts included, in display order.
router.get('/', async (_req, res) => {
  const projects = await prisma.project.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] })
  res.json({ projects })
})

const reorderSchema = z.object({ ids: z.array(z.number().int().positive()).min(1).max(200) })

router.post('/reorder', async (req, res) => {
  const parsed = reorderSchema.safeParse(req.body ?? {})
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request.' })

  const { ids } = parsed.data
  const existing = await prisma.project.findMany({ select: { id: true } })
  const matches =
    ids.length === existing.length &&
    new Set(ids).size === ids.length &&
    existing.every((project) => ids.includes(project.id))

  if (!matches) {
    return res.status(400).json({ error: 'The list is out of date. Reload and try again.' })
  }

  await prisma.$transaction(
    ids.map((id, index) => prisma.project.update({ where: { id }, data: { sortOrder: index } })),
  )
  res.json({ ok: true })
})

router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body ?? {})
  if (!parsed.success) return invalid(res, parsed.error)

  const { slug: requested, ...data } = parsed.data

  let slug
  if (requested) {
    const taken = await prisma.project.findUnique({ where: { slug: requested }, select: { id: true } })
    if (taken) return slugTaken(res)
    slug = requested
  } else {
    slug = await uniqueSlug(slugify(data.title))
  }

  const { _max } = await prisma.project.aggregate({ _max: { sortOrder: true } })
  const project = await prisma.project.create({
    data: { ...data, slug, sortOrder: (_max.sortOrder ?? -1) + 1 },
  })
  res.status(201).json({ project })
})

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const project = id && (await prisma.project.findUnique({ where: { id } }))
  if (!project) return res.status(404).json({ error: 'Not found' })
  res.json({ project })
})

router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const existing = id && (await prisma.project.findUnique({ where: { id } }))
  if (!existing) return res.status(404).json({ error: 'Not found' })

  const parsed = updateSchema.safeParse(req.body ?? {})
  if (!parsed.success) return invalid(res, parsed.error)

  const data = parsed.data
  if (data.slug && data.slug !== existing.slug) {
    const taken = await prisma.project.findUnique({ where: { slug: data.slug }, select: { id: true } })
    if (taken) return slugTaken(res)
  }

  const project = await prisma.project.update({ where: { id }, data })

  // Remove images that are no longer used by this project.
  const stillUsed = new Set(imagePublicIds(project))
  await deleteImages(imagePublicIds(existing).filter((publicId) => !stillUsed.has(publicId)))

  res.json({ project })
})

router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const existing = id && (await prisma.project.findUnique({ where: { id } }))
  if (!existing) return res.status(404).json({ error: 'Not found' })

  await prisma.project.delete({ where: { id } })
  await deleteImages(imagePublicIds(existing))
  res.json({ ok: true })
})

export default router
