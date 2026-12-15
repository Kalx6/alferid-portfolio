import { Router } from 'express'
import { prisma } from '../db.js'

const router = Router()

// Public: published projects, in display order.
router.get('/', async (_req, res) => {
  const rows = await prisma.project.findMany({
    where: { published: true },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  })

  const projects = rows.map((row, index) => ({
    id: String(index + 1).padStart(3, '0'), // display number, follows the current order
    slug: row.slug,
    title: row.title,
    category: row.category,
    filter: row.filter,
    shortDescription: row.shortDescription,
    description: row.description,
    deliverables: row.deliverables,
    cover: row.cover,
    gallery: row.gallery,
    year: row.year ?? undefined,
    client: row.client ?? undefined,
    role: row.role ?? undefined,
  }))

  res.set('Cache-Control', 'no-cache')
  res.json({ projects })
})

export default router

