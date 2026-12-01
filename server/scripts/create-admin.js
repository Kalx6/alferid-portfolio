import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Creates the owner account, or changes its password (which also signs out all sessions).
// Reads ADMIN_EMAIL and ADMIN_PASSWORD from the environment.
async function main() {
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD ?? ''

  if (!email.includes('@')) throw new Error('Set ADMIN_EMAIL to a valid email address.')
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.')

  const other = await prisma.adminUser.count({ where: { email: { not: email } } })
  if (other > 0) {
    throw new Error(
      'A different admin account already exists. Delete it first (npm run db:studio, AdminUser table) to switch accounts.',
    )
  }

  const passwordHash = await bcrypt.hash(password, 12)

  await prisma.adminUser.upsert({
    where: { email },
    create: { email, passwordHash },
    update: { passwordHash, tokenVersion: { increment: 1 } },
  })

  console.log(`Admin account ready for ${email}.`)
}

main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
