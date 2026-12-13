import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD ?? ''

const host = (process.env.DATABASE_URL ?? '').replace(/^[^@]*@([^/:?]+).*$/, '$1')
console.log('Database host:', host)

const admins = await prisma.adminUser.findMany({ select: { email: true } })
console.log('Admin accounts in this database:', admins.length)
for (const admin of admins) console.log('  -', admin.email)

console.log('Password length you typed:', password.length, '(a generated one is 16)')

const account = await prisma.adminUser.findUnique({ where: { email } })
console.log(`Email "${email}" found:`, account ? 'yes' : 'NO')
if (account) {
  console.log('Password matches:', (await bcrypt.compare(password, account.passwordHash)) ? 'YES' : 'NO')
}

await prisma.$disconnect()
