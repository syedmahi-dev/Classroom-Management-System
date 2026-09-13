import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import Credentials from 'next-auth/providers/credentials'
import { prisma } from './prisma'
import { Role } from '@prisma/client'
import bcrypt from 'bcryptjs'

const TEST_ACCOUNT_EMAILS = new Set(
  (process.env.TEST_ACCOUNT_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean)
)

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
  providers: [
    // Google OAuth (Students & Technical Admin)
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'openid email profile',
          prompt: 'select_account',
        },
      },
    }),
    // Secure Credentials provider (Admins & CRs)
    Credentials({
      id: 'credentials',
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        otp: { label: '2FA Code', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const email = (credentials.email as string).toLowerCase().trim()
        const password = credentials.password as string
        const otp = credentials.otp as string | undefined

        try {
          const user = await prisma.user.findUnique({ where: { email } })
          if (!user || !user.passwordHash) {
            return null
          }

          const isTestAccount = TEST_ACCOUNT_EMAILS.has(email)
          if (user.role === 'student' && !isTestAccount && process.env.NODE_ENV === 'production') {
            throw new Error('Please login with Google')
          }

          const isValid = await bcrypt.compare(password, user.passwordHash)
          if (!isValid) {
            return null
          }

          // Verify 2FA if enabled
          if (user.twoFactorEnabled && user.twoFactorSecret) {
            if (!otp) {
              throw new Error('2FA_REQUIRED')
            }

            const otplibModule = await import('otplib')
            const auth2fa = otplibModule.authenticator || (otplibModule as any).default?.authenticator
            const isOtpValid = auth2fa.verify({
              token: otp,
              secret: user.twoFactorSecret,
            })

            if (!isOtpValid) {
              throw new Error('INVALID_OTP')
            }
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            studentId: user.studentId,
          } as any
        } catch (error: any) {
          throw error
        }
      },
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  callbacks: {
    async signIn({ profile, account, user }) {
      if (account?.provider === 'credentials') {
        return true
      }

      const email = (profile?.email ?? user?.email ?? '').toLowerCase().trim()
      if (!email) return false

      const adminEmail = (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase().trim()
      const isSuperAdmin = adminEmail.length > 0 && email === adminEmail

      // Check institutional domain restriction if configured
      const allowedDomain = (process.env.ALLOWED_DOMAIN || '').toLowerCase().trim()
      if (allowedDomain && !isSuperAdmin) {
        const allowedDomainsList = allowedDomain.split(',').map(d => d.trim().replace(/^@/, ''))
        const domainMatches = allowedDomainsList.some(d => email.endsWith(`@${d}`))
        if (!domainMatches) {
          return `/auth/error?reason=domain`
        }
      }

      // Pre-configured Student Enrollment Roster Check (Gatekeeper)
      let enrollment = null
      if (!isSuperAdmin) {
        const existingUser = await prisma.user.findUnique({
          where: { email },
          select: { id: true, role: true },
        })
        const isPrivileged =
          existingUser?.role === Role.super_admin ||
          existingUser?.role === Role.admin

        if (!isPrivileged) {
          enrollment = await prisma.studentEnrollment.findUnique({
            where: { email },
          })

          // Unless open registration is explicitly enabled, reject unenrolled users
          const allowOpenReg = process.env.ALLOW_OPEN_REGISTRATION === 'true'
          if (!enrollment && !allowOpenReg) {
            return `/auth/error?reason=not_enrolled`
          }
        }
      }

      // Sync user data in database
      await prisma.user.upsert({
        where: { email },
        create: {
          email,
          name: enrollment?.name || profile?.name || 'Student',
          avatarUrl: (profile as any)?.picture ?? null,
          studentId: enrollment?.studentId || null,
          role: isSuperAdmin ? Role.super_admin : Role.student,
        },
        update: {
          name: enrollment?.name || profile?.name || undefined,
          avatarUrl: (profile as any)?.picture ?? undefined,
          studentId: enrollment?.studentId || undefined,
          lastLogin: new Date(),
          ...(isSuperAdmin ? { role: Role.super_admin } : {}),
        },
      })

      return true
    },

    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as any).role
        token.studentId = (user as any).studentId
      }

      if (token.id && token.role) {
        return token
      }

      if (token.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: (token.email as string).toLowerCase() },
          select: { id: true, role: true, studentId: true },
        })
        if (dbUser) {
          token.id = dbUser.id
          token.role = dbUser.role as any
          token.studentId = dbUser.studentId
        }
      }

      return token
    },

    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = (token.id ?? token.sub) as string
        session.user.role = token.role as any
        session.user.studentId = token.studentId as string
      }
      return session
    },
  },

  pages: {
    signIn: '/login',
    error: '/auth/error',
  },

  debug: process.env.NODE_ENV === 'development',
})
