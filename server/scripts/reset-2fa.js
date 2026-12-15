import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()

// Turns two-factor login off for an account, for example after a lost phone.
// The owner can then sign in with his password and set it up again.
try {
  if (!email) throw new Error('Set ADMIN_EMAIL first.')
  const { count } = await prisma.adminUser.updateMany({
    where: { email },
    data: { totpEnabled: false, totpSecret: null, totpLastStep: null, tokenVersion: { increment: 1 } },
  })
  console.log(
    count === 1
      ? `Two-factor login turned off for ${email}. They can set it up again after signing in.`
      : `No admin account found for ${email}.`,
  )
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
