import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import Credentials from 'next-auth/providers/credentials'
import { prisma } from './prisma'
import { Role } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { getAppSettings } from './app-settings'

const TEST_ACCOUNT_EMAILS = new Set(
  (process.env.TEST_ACCOUNT_EMAILS || '').split(',').map(e => e.trim()).filter(Boolean)
)



export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
  providers: [
    // Google OAuth (Students & Backup Admin)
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

        const email = (credentials.email as string).toLowerCase()
        const password = credentials.password as string
        const otp = credentials.otp as string | undefined

        try {
          // Find user in DB
          const user = await prisma.user.findUnique({ where: { email } })
          
          if (!user || !user.passwordHash) {
            console.log(`[Auth] User not found or no password set for: ${email}`)
            return null
          }

          // Check if user is Admin/CR or a whitelisted test account
          const isTestAccount = TEST_ACCOUNT_EMAILS.has(email)
          if (user.role === 'student' && !isTestAccount && process.env.NODE_ENV === 'production') {
            console.warn(`[Auth] Student attempted credential login: ${email}`)
            throw new Error('Please login with Google')
          }

          // Verify password
          const isValid = await bcrypt.compare(password, user.passwordHash)
          if (!isValid) {
            console.log(`[Auth] Invalid password for: ${email}`)
            return null
          }

          // Verify 2FA if enabled
          if (user.twoFactorEnabled && user.twoFactorSecret) {
            if (!otp) {
              // Special marker for client to show OTP input
              throw new Error('2FA_REQUIRED')
            }

            // Dynamic import to avoid webpack CJS/ESM interop issues
            const otplibModule = await import('otplib')
            const auth2fa = otplibModule.authenticator || (otplibModule as any).default?.authenticator
            const isOtpValid = auth2fa.verify({
              token: otp,
              secret: user.twoFactorSecret,
            })

            if (!isOtpValid) {
              console.log(`[Auth] Invalid OTP for: ${email}`)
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
          console.error('[Auth] Error in authorize:', error.message)
          throw error // Propagate specific errors
        }
      },
    }),
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  callbacks: {
    async signIn({ profile, account, user, credentials }) {
      // For Credentials provider, authorize() already did the heavy lifting
      if (account?.provider === 'credentials') {
        return true
      }

      // For Google OAuth
      const email = (profile?.email ?? user?.email ?? '').toLowerCase()
      const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase().trim()
      const isSuperAdmin = !!superAdminEmail && email === superAdminEmail

      // Access rules from Platform Setup (the super admin can always sign in)
      if (!isSuperAdmin) {
        const { allowedDomain, rosterOnly } = await getAppSettings()

        // Domain restriction (Student restriction)
        if (!email || (allowedDomain && !email.endsWith(`@${allowedDomain}`))) {
          return `/auth/error?reason=domain`
        }

        // Roster mode: only users already added on the Users page may sign in
        if (rosterOnly && !(await prisma.user.findUnique({ where: { email }, select: { id: true } }))) {
          return `/auth/error?reason=roster`
        }
      }

      // Sync user data
      if (profile?.email) {
        const isDefaultSuperAdmin = isSuperAdmin
        
        await prisma.user.upsert({
          where: { email: profile.email.toLowerCase() },
          create: {
            email: profile.email.toLowerCase(),
            name: profile?.name ?? 'Anonymous',
            avatarUrl: (profile as any)?.picture ?? null,
            role: isDefaultSuperAdmin ? Role.super_admin : Role.student,
          },
          update: {
            name: profile?.name ?? undefined,
            avatarUrl: (profile as any)?.picture ?? undefined,
            lastLogin: new Date(),
            ...(isDefaultSuperAdmin ? { role: Role.super_admin } : {})
          },
        })
      }

      return true
    },

    async jwt({ token, user, account, profile }) {
      // 1. On initial sign-in, populate the token with data from DB/Provider
      if (user) {
        token.id = user.id
        token.role = (user as any).role
        token.studentId = (user as any).studentId
      }

      // 2. If token already has what we need, return it immediately (NO DB HIT)
      if (token.id && token.role) {
        return token
      }

      // 3. Fallback: Only if data is missing, fetch from DB once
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
