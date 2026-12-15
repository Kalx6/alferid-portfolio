import jwt from 'jsonwebtoken'
import { prisma } from './db.js'

export const COOKIE_NAME = 'portfolio_session'
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

function secret() {
  const value = process.env.JWT_SECRET
  if (!value || value.length < 32) {
    throw new Error('JWT_SECRET is missing or too short (use at least 32 characters).')
  }
  return value
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  }
}

export function startSession(res, admin) {
  const token = jwt.sign({ sub: String(admin.id), tv: admin.tokenVersion }, secret(), {
    algorithm: 'HS256',
    expiresIn: '7d',
  })
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(), maxAge: SEVEN_DAYS_MS })
}

export function endSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions())
}

// Protects a route: the request must carry a valid session for an existing admin.
export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME]
  if (!token) return res.status(401).json({ error: 'Not signed in' })

  const key = secret()
  try {
    const payload = jwt.verify(token, key, { algorithms: ['HS256'] })
    const admin = await prisma.adminUser.findUnique({ where: { id: Number(payload.sub) } })
    if (!admin || admin.tokenVersion !== payload.tv) {
      return res.status(401).json({ error: 'Not signed in' })
    }
    req.admin = { id: admin.id, email: admin.email, twoFactorEnabled: admin.totpEnabled }
    next()
  } catch {
    res.status(401).json({ error: 'Not signed in' })
  }
}

