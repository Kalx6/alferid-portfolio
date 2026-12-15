import { Router } from 'express'
import { rateLimit, ipKeyGenerator } from '../rateLimit.js'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { prisma } from '../db.js'
import { requireAuth, startSession, endSession } from '../auth.js'
import { signUpload } from '../images.js'
import { fieldErrors } from '../http.js'
import { checkCode, decryptSecret, encryptSecret, newEnrollment, readChallenge, signChallenge } from '../totp.js'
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

const FIFTEEN_MINUTES = 15 * 60 * 1000
const TOO_MANY = { error: 'Too many attempts. Please try again in a few minutes.' }
const WRONG_CODE = 'That code is not right. Check your app and try again.'

const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  // Counted per visitor AND email, so a stranger failing logins cannot lock the owner out.
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase().slice(0, 254)}`,
  message: TOO_MANY,
})

// A wider net per visitor: slows down someone trying many different emails or passwords.
const loginIpLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 30,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: TOO_MANY,
})

const codeLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const challenge = readChallenge(req.body?.challenge)
    return challenge ? `2fa-${challenge.sub}` : 'invalid-challenge'
  },
  message: TOO_MANY,
})

const perAdminLimiter = (limit) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `admin-${req.admin.id}`,
    message: TOO_MANY,
  })

// Compared against when the email is unknown, so the response time does not reveal
// whether an account exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12)

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(200),
})

// Each code works once: this only succeeds if the time step is newer than the last one used.
async function claimStep(adminId, step) {
  const { count } = await prisma.adminUser.updateMany({
    where: { id: adminId, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] },
    data: { totpLastStep: step },
  })
  return count === 1
}

router.post('/login', loginIpLimiter, loginLimiter, async (req, res) => {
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

  // Password is right. With two-factor on, no session yet: the code comes first.
  if (admin.totpEnabled) {
    return res.json({ twoFactorRequired: true, challenge: signChallenge(admin) })
  }

  startSession(res, admin)
  res.json({ admin: { email: admin.email, twoFactorEnabled: false } })
})

router.post('/login/2fa', codeLimiter, async (req, res) => {
  const challenge = readChallenge(req.body?.challenge)
  const expired = () =>
    res.status(401).json({ error: 'Your sign-in expired. Please start again.', restart: true })

  if (!challenge) return expired()

  const admin = await prisma.adminUser.findUnique({ where: { id: Number(challenge.sub) } })
  if (!admin || admin.tokenVersion !== challenge.tv || !admin.totpEnabled || !admin.totpSecret) {
    return expired()
  }

  const step = checkCode(decryptSecret(admin.totpSecret), req.body?.code)
  if (step === null || !(await claimStep(admin.id, step))) {
    return res.status(401).json({ error: WRONG_CODE })
  }

  startSession(res, admin)
  res.json({ admin: { email: admin.email, twoFactorEnabled: true } })
})

router.post('/logout', (_req, res) => {
  endSession(res)
  res.json({ ok: true })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ admin: { email: req.admin.email, twoFactorEnabled: req.admin.twoFactorEnabled } })
})

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Please enter your current password.').max(200),
  newPassword: z
    .string()
    .min(12, 'Use at least 12 characters.')
    .max(200, 'Please keep it under 200 characters.'),
})

// Wrong passwords and codes here answer 400, never 401, so the admin app does not mistake them for an ended session.
router.post('/password', requireAuth, perAdminLimiter(10), async (req, res) => {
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

router.post('/2fa/setup', requireAuth, async (req, res) => {
  if (req.admin.twoFactorEnabled) {
    return res.status(409).json({ error: 'Two-factor login is already on.' })
  }

  const { secret, qr } = await newEnrollment(req.admin.email)
  await prisma.adminUser.update({
    where: { id: req.admin.id },
    data: { totpSecret: encryptSecret(secret), totpEnabled: false, totpLastStep: null },
  })
  res.json({ secret, qr })
})

router.post('/2fa/enable', requireAuth, perAdminLimiter(10), async (req, res) => {
  const admin = await prisma.adminUser.findUnique({ where: { id: req.admin.id } })
  if (!admin?.totpSecret || admin.totpEnabled) {
    return res.status(409).json({ error: 'Please start the setup again.' })
  }

  const step = checkCode(decryptSecret(admin.totpSecret), req.body?.code)
  if (step === null) {
    return res.status(400).json({ error: 'Please check the highlighted fields.', fields: { code: WRONG_CODE } })
  }

  const updated = await prisma.adminUser.update({
    where: { id: admin.id },
    data: { totpEnabled: true, totpLastStep: step, tokenVersion: { increment: 1 } },
  })
  startSession(res, updated)
  res.json({ ok: true })
})

router.post('/2fa/disable', requireAuth, perAdminLimiter(10), async (req, res) => {
  const admin = await prisma.adminUser.findUnique({ where: { id: req.admin.id } })
  if (!admin?.totpEnabled || !admin.totpSecret) {
    return res.status(409).json({ error: 'Two-factor login is already off.' })
  }

  const password = String(req.body?.password ?? '').slice(0, 200)
  if (!(await bcrypt.compare(password, admin.passwordHash))) {
    return res.status(400).json({
      error: 'Please check the highlighted fields.',
      fields: { password: 'That is not your password.' },
    })
  }

  const step = checkCode(decryptSecret(admin.totpSecret), req.body?.code)
  if (step === null || !(await claimStep(admin.id, step))) {
    return res.status(400).json({ error: 'Please check the highlighted fields.', fields: { code: WRONG_CODE } })
  }

  const updated = await prisma.adminUser.update({
    where: { id: admin.id },
    data: { totpEnabled: false, totpSecret: null, totpLastStep: null, tokenVersion: { increment: 1 } },
  })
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



