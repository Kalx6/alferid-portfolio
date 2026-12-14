import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

// Safety: only ever run against a database on this computer.
const url = process.env.DATABASE_URL ?? ''
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error('Refusing to run: DATABASE_URL is not a local database.')
  process.exit(1)
}

const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD ?? ''
if (!email.includes('@') || password.length < 12) {
  console.error('Set ADMIN_EMAIL and a password of 12+ characters first.')
  process.exit(1)
}

const prisma = new PrismaClient()
const old = await prisma.adminUser.findMany({ select: { email: true } })
console.log('Local admin accounts replaced:', old.map((admin) => admin.email).join(', ') || '(none)')

await prisma.adminUser.deleteMany()
await prisma.adminUser.create({ data: { email, passwordHash: await bcrypt.hash(password, 12) } })
console.log(`Local admin ready for ${email}.`)
await prisma.$disconnect()
