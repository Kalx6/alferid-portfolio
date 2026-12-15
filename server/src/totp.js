import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import * as OTPAuth from 'otpauth'
import QRCode from 'qrcode'

const ISSUER = 'Alferid Meded Admin'
const PERIOD = 30

function baseSecret() {
  const value = process.env.JWT_SECRET
  if (!value || value.length < 32) {
    throw new Error('JWT_SECRET is missing or too short (use at least 32 characters).')
  }
  return value
}

// Separate keys for separate jobs, all derived from JWT_SECRET.
const deriveKey = (purpose) => Buffer.from(hkdfSync('sha256', baseSecret(), '', purpose, 32))

export function encryptSecret(plain) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', deriveKey('totp-secret'), iv)
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64')).join('.')
}

export function decryptSecret(stored) {
  const [iv, tag, data] = stored.split('.').map((part) => Buffer.from(part, 'base64'))
  const decipher = createDecipheriv('aes-256-gcm', deriveKey('totp-secret'), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}

const totpFor = (base32Secret, label) =>
  new OTPAuth.TOTP({
    issuer: ISSUER,
    label,
    algorithm: 'SHA1',
    digits: 6,
    period: PERIOD,
    secret: OTPAuth.Secret.fromBase32(base32Secret),
  })

export async function newEnrollment(email) {
  const secret = new OTPAuth.Secret({ size: 20 })
  const qr = await QRCode.toDataURL(totpFor(secret.base32, email).toString(), { margin: 1, width: 240 })
  return { secret: secret.base32, qr }
}

// Returns the 30-second time step the code belongs to, or null if the code is wrong.
export function checkCode(base32Secret, code) {
  const token = String(code ?? '').replace(/\s+/g, '')
  if (!/^\d{6}$/.test(token)) return null
  const delta = totpFor(base32Secret, 'admin').validate({ token, window: 1 })
  if (delta === null) return null
  return Math.floor(Date.now() / 1000 / PERIOD) + delta
}

// A short-lived note proving the password step passed. Signed with its own key, so it can never act as a session.
export function signChallenge(admin) {
  return jwt.sign({ sub: String(admin.id), tv: admin.tokenVersion, purpose: '2fa' }, deriveKey('mfa-challenge'), {
    algorithm: 'HS256',
    expiresIn: '5m',
  })
}

export function readChallenge(token) {
  if (typeof token !== 'string' || token.length > 2000) return null
  try {
    const payload = jwt.verify(token, deriveKey('mfa-challenge'), { algorithms: ['HS256'] })
    return payload.purpose === '2fa' ? payload : null
  } catch {
    return null
  }
}
