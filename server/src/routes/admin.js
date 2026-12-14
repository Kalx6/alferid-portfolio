import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, startSession, endSession } from '../auth.js'
import { signUpload } from '../images.js'
import { fieldErrors } from '../http.js'
import adminProjects from './adminProjects.js'
import adminMessages from './adminMessages.js'

const router = Router()

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

// Other websites cannot add custom headers to a request without a CORS preflight, so this
// blocks cross-site form posts against any write endpoint.
router.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  if (req.get('X-Requested-With') !== 'fetch') return res.status(403).json({ error: 'Forbidden' })
  next()
})

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
})

// Compared against when the email is unknown, so the response time does not reveal
// whether an account exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12)

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(200),
})

router.post('/login', loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body ?? {})
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter your email and password.' })
  }

  const { email, password } = parsed.data
  const admin = await prisma.adminUser.findUnique({ where: { email } })
  const valid = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH)

  if (!admin || !valid) {
    return res.status(401).json({ error: 'Incorrect email or password.' })
  }

  startSession(res, admin)
  res.json({ admin: { email: admin.email } })
})

router.post('/logout', (_req, res) => {
  endSession(res)
  res.json({ ok: true })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ admin: { email: req.admin.email } })
})

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `admin-${req.admin.id}`,
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
})

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Please enter your current password.').max(200),
  newPassword: z
    .string()
    .min(12, 'Use at least 12 characters.')
    .max(200, 'Please keep it under 200 characters.'),
})

// A wrong current password is a 400, never a 401, so the admin app does not treat it as a signed-out session.
router.post('/password', requireAuth, passwordLimiter, async (req, res) => {
  const parsed = passwordSchema.safeParse(req.body ?? {})
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please check the highlighted fields.', fields: fieldErrors(parsed.error) })
  }

  const { currentPassword, newPassword } = parsed.data
  const admin = await prisma.adminUser.findUnique({ where: { id: req.admin.id } })

  if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) {
    return res.status(400).json({
      error: 'Please check the highlighted fields.',
      fields: { currentPassword: 'That is not your current password.' },
    })
  }

  if (newPassword === currentPassword) {
    return res.status(400).json({
      error: 'Please check the highlighted fields.',
      fields: { newPassword: 'Choose a password you have not used before.' },
    })
  }

  const passwordHash = await bcrypt.hash(newPassword, 12)
  const updated = await prisma.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash, tokenVersion: { increment: 1 } },
  })

  // Every other session is now invalid. This device gets a fresh one so the owner stays signed in.
  startSession(res, updated)
  res.json({ ok: true })
})
router.post('/uploads/sign', requireAuth, (_req, res) => {
  const signed = signUpload()
  if (!signed) return res.status(503).json({ error: 'Image uploads are not set up yet.' })
  res.json(signed)
})

router.use('/projects', requireAuth, adminProjects)
router.use('/messages', requireAuth, adminMessages)

export default router


