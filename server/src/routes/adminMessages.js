import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { parseId } from '../http.js'

const router = Router()

// Newest first. Shows the latest 200, which is far more than a portfolio receives.
router.get('/', async (_req, res) => {
  const [messages, unreadCount] = await Promise.all([
    prisma.message.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
    prisma.message.count({ where: { read: false } }),
  ])
  res.json({ messages, unreadCount })
})

router.get('/unread-count', async (_req, res) => {
  res.json({ unreadCount: await prisma.message.count({ where: { read: false } }) })
})

router.post('/mark-all-read', async (_req, res) => {
  await prisma.message.updateMany({ where: { read: false }, data: { read: true } })
  res.json({ ok: true })
})

const readSchema = z.object({ read: z.boolean() })

router.patch('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const parsed = readSchema.safeParse(req.body ?? {})
  if (!id || !parsed.success) return res.status(400).json({ error: 'Invalid request.' })

  const existing = await prisma.message.findUnique({ where: { id }, select: { id: true } })
  if (!existing) return res.status(404).json({ error: 'Not found' })

  const message = await prisma.message.update({ where: { id }, data: { read: parsed.data.read } })
  res.json({ message })
})

router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id)
  const existing = id && (await prisma.message.findUnique({ where: { id }, select: { id: true } }))
  if (!existing) return res.status(404).json({ error: 'Not found' })

  await prisma.message.delete({ where: { id } })
  res.json({ ok: true })
})

export default router
