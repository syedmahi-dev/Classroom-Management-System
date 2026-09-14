import { PrismaClient, Role } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const email = (process.env.SUPER_ADMIN_EMAIL || 'admin@classroom.local').toLowerCase().trim()
  const defaultPassword = process.env.SUPER_ADMIN_PASSWORD || 'Admin@123456'
  const salt = await bcrypt.genSalt(10)
  const passwordHash = await bcrypt.hash(defaultPassword, salt)

  console.log(`🔐 Creating/Updating Super Admin account...`)
  console.log(`   Email: ${email}`)

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      role: Role.super_admin,
      passwordHash,
      twoFactorEnabled: false,
      twoFactorSecret: null,
      name: 'Super Administrator',
    },
    create: {
      email,
      name: 'Super Administrator',
      role: Role.super_admin,
      passwordHash,
      twoFactorEnabled: false,
      twoFactorSecret: null,
    },
  })

  // Also ensure any existing admin@university.edu has the same password if present
  const universityAdmin = await prisma.user.findUnique({ where: { email: 'admin@university.edu' } })
  if (universityAdmin && universityAdmin.email !== email) {
    await prisma.user.update({
      where: { email: 'admin@university.edu' },
      data: {
        passwordHash,
        role: Role.super_admin,
        twoFactorEnabled: false,
      },
    })
    console.log(`   Also updated secondary admin: admin@university.edu`)
  }

  console.log(`✅ Super Admin ready!`)
  console.log(`-----------------------------------------------`)
  console.log(`Email:    ${email}`)
  console.log(`Password: ${defaultPassword}`)
  console.log(`Role:     super_admin`)
  console.log(`2FA:      Disabled (direct password login)`)
  console.log(`-----------------------------------------------`)
}

main()
  .catch((e) => {
    console.error('❌ Failed to create super admin:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
