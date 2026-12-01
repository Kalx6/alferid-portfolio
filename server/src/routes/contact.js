import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { prisma } from '../db.js'
import { sendContactEmail } from '../email.js'

const router = Router()

// 5 messages per hour per visitor. Kept in memory, so it resets when the server restarts.
const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages. Please try again in a while.' },
})

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const schema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(100, 'Please keep your name under 100 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .max(254, 'That email address is too long.')
    .regex(emailPattern, 'Please enter a valid email address.'),
  discipline: z.string().trim().max(100).default(''),
  delivery: z.string().trim().max(100).default(''),
  scope: z.string().trim().min(1, 'Please describe your project.').max(5000, 'Please keep this under 5000 characters.'),
  website: z.string().default(''), // hidden spam-trap field
})

router.post('/', limiter, async (req, res) => {
  const parsed = schema.safeParse({ name: '', email: '', scope: '', ...(req.body ?? {}) })

  if (!parsed.success) {
    const fields = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (key && !fields[key]) fields[key] = issue.message
    }
    return res.status(400).json({ error: 'Please check the highlighted fields.', fields })
  }

  const { website, ...data } = parsed.data

  // Real visitors never see this field. If it is filled in, it is a bot: pretend success, store nothing.
  if (website) return res.status(201).json({ ok: true })

  const saved = await prisma.message.create({
    data: {
      name: data.name,
      email: data.email,
      discipline: data.discipline || null,
      delivery: data.delivery || null,
      scope: data.scope,
    },
  })

  const outcome = await sendContactEmail(saved)
  await prisma.message.update({
    where: { id: saved.id },
    data: { emailSent: outcome.sent, emailError: outcome.error ?? null },
  })
  if (!outcome.sent) console.error('Contact email failed:', outcome.error)

  // The message is safely stored either way, so the visitor's message was received.
  res.status(201).json({ ok: true })
})

export default router
