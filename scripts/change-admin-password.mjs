// Change the admin panel password on any database.
// Usage (PowerShell):
//   $env:DATABASE_URL="postgresql://..."; $env:NEW_ADMIN_PASSWORD="your-new-password"; node scripts/change-admin-password.mjs
// The Prisma client works against Postgres as long as DATABASE_URL points to it.
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const email = 'admin@lolofashion.com'
const password = process.env.NEW_ADMIN_PASSWORD

if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL first (the Postgres connection string).')
  process.exit(1)
}
if (!password || password.length < 8) {
  console.error('Set NEW_ADMIN_PASSWORD (min 8 characters).')
  process.exit(1)
}

const prisma = new PrismaClient()

try {
  const admin = await prisma.adminUser.findUnique({ where: { email } })
  if (!admin) {
    console.error(`Admin user ${email} not found — run the seed first.`)
    process.exit(1)
  }
  await prisma.adminUser.update({
    where: { email },
    data: { password: await bcrypt.hash(password, 10) },
  })
  console.log(`Password updated for ${email}`)
} finally {
  await prisma.$disconnect()
}
