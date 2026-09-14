import { PrismaClient, Role, FileCategory } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // 1. Seed CR (Super Admin) — use the same email as SUPER_ADMIN_EMAIL
  const adminEmail = (process.env.SUPER_ADMIN_EMAIL || 'admin@example.com').toLowerCase()
  const superAdmin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: 'Class Representative',
      role: Role.super_admin,
    },
  })
  console.log(`  ✓ CR Created: ${superAdmin.email}`)

  // 2. Seed sample courses (edit or delete these from Admin → Courses)
  const courses = [
    { code: 'CSE-101', name: 'Introduction to Programming', creditHours: 3, semester: 1 },
    { code: 'MATH-101', name: 'Calculus I', creditHours: 3, semester: 1 },
    { code: 'PHY-101', name: 'Physics I', creditHours: 3, semester: 1 },
  ]

  const courseRecords = []
  for (const course of courses) {
    const record = await prisma.course.upsert({
      where: { code: course.code },
      update: course,
      create: course,
    })
    courseRecords.push(record)
    console.log(`  ✓ Course: ${course.code}`)
  }

  // 3. (Optional) Any other one-time setup code goes here.

  console.log('\n✅ Database Seeding Complete!')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
