import { PrismaClient, Role, CourseType } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding Classroom Management System database...')

  const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL || 'admin@university.edu').toLowerCase()

  // 1. Seed Initial Super Admin
  const superAdmin = await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: { role: Role.super_admin },
    create: {
      email: superAdminEmail,
      name: 'Class Administrator',
      role: Role.super_admin,
      studentId: 'ADMIN-001',
    },
  })
  console.log(`✓ Super Admin initialized: ${superAdmin.email}`)

  // 2. Seed Default System Branding Configurations
  const defaultConfigs = [
    { key: 'INSTITUTION_NAME', value: 'University Department Portal' },
    { key: 'DEPARTMENT_NAME', value: 'Class Representative Management' },
    { key: 'PORTAL_TITLE', value: 'Classroom Portal' },
    { key: 'CURRENT_SEMESTER', value: '1-1' },
    { key: 'ALLOWED_EMAIL_DOMAINS', value: process.env.ALLOWED_DOMAIN || '' },
    { key: 'INSTITUTION_LOGO_URL', value: '' },
    { key: 'DEPARTMENT_LOGO_URL', value: '' },
  ]

  for (const config of defaultConfigs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: {},
      create: config,
    })
  }
  console.log('✓ System branding configurations seeded')

  // 3. Seed Sample Courses
  const sampleCourses = [
    { code: 'CS-101', name: 'Introduction to Computer Science', creditHours: 3.0, semester: 1, courseType: CourseType.THEORY, teacherName: 'Dr. Alan Turing' },
    { code: 'CS-102', name: 'Computer Programming Laboratory', creditHours: 1.5, semester: 1, courseType: CourseType.LAB, teacherName: 'Prof. Ada Lovelace' },
    { code: 'MATH-101', name: 'Differential and Integral Calculus', creditHours: 3.0, semester: 1, courseType: CourseType.THEORY, teacherName: 'Dr. Isaac Newton' },
    { code: 'PHY-101', name: 'Applied Physics & Mechanics', creditHours: 3.0, semester: 1, courseType: CourseType.THEORY, teacherName: 'Dr. Richard Feynman' },
    { code: 'ENG-101', name: 'Professional English & Communication', creditHours: 2.0, semester: 1, courseType: CourseType.SESSIONAL, teacherName: 'Prof. William Shakespeare' },
  ]

  for (const course of sampleCourses) {
    await prisma.course.upsert({
      where: { code: course.code },
      update: course,
      create: course,
    })
    console.log(`✓ Course: ${course.code} - ${course.name}`)
  }

  // 4. Seed Sample Student Enrollment Roster (Access Gatekeeper)
  const sampleEnrollments = [
    { studentId: '2026001', email: 'john.doe@university.edu', name: 'John Doe', section: 'A' },
    { studentId: '2026002', email: 'jane.smith@university.edu', name: 'Jane Smith', section: 'A' },
    { studentId: '2026003', email: 'alex.taylor@university.edu', name: 'Alex Taylor', section: 'B' },
  ]

  for (const enrollment of sampleEnrollments) {
    await prisma.studentEnrollment.upsert({
      where: { email: enrollment.email },
      update: enrollment,
      create: enrollment,
    })
  }
  console.log('✓ Sample student enrollment roster entries seeded')

  console.log('\nDatabase seeding completed successfully.')
}

main()
  .catch((e) => {
    console.error('Seed failed:', e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
