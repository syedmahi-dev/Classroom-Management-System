'use client'

import Image from 'next/image'
import { signIn } from 'next-auth/react'
import { useState, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Lock, FlaskConical, Loader2, Eye, EyeOff, ShieldAlert, Mail, KeyRound } from 'lucide-react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { useAppSettings } from '@/components/providers/AppSettingsProvider'
import { SyedSystemsFooter } from '@/components/layout/SyedSystemsFooter'

gsap.registerPlugin(useGSAP)

// Validation schemas
const credentialsSchema = z.object({
  email: z.string().email({ message: 'Valid email is required.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
  totp: z.string().optional(),
})

type CredentialsFormValues = z.infer<typeof credentialsSchema>

function LoginContent() {
  const [show2FA, setShow2FA] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isAdminLoading, setIsAdminLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('google')
  const [showPassword, setShowPassword] = useState(false)
  const loginRef = useRef<HTMLDivElement>(null)
  const { portalName, shortName, institutionName, logoUrl, allowedDomain } = useAppSettings()
  
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard'
  const errorCode = searchParams.get('error')

  const form = useForm<CredentialsFormValues>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { email: '', password: '', totp: '' },
  })

  // GSAP login card entrance animation
  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(
      {
        normal: '(prefers-reduced-motion: no-preference)',
        reduced: '(prefers-reduced-motion: reduce)',
      },
      (ctx) => {
        const { reduced } = ctx.conditions!
        if (reduced) return

        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        tl.from('.gsap-login-logo', { opacity: 0, scale: 0.85, y: -10, duration: 0.6 })
          .from('.gsap-login-title', { opacity: 0, y: 20, duration: 0.5 }, '-=0.25')
          .from('.gsap-login-card', { opacity: 0, y: 30, scale: 0.97, duration: 0.6 }, '-=0.2')
          .from('.gsap-login-footer', { opacity: 0, y: 12, duration: 0.35 }, '-=0.15')

        // Subtle glow pulse on the logo background
        gsap.to('.gsap-login-glow', {
          opacity: 0.75,
          scale: 1.1,
          duration: 2,
          ease: 'sine.inOut',
          yoyo: true,
          repeat: -1,
        })
      }
    )
  }, { scope: loginRef })

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true)
    try {
      await signIn('google', { callbackUrl })
    } catch (error) {
      toast.error('Failed to connect to Google.')
      setIsGoogleLoading(false)
    }
  }

  const onSubmitCredentials = async (data: CredentialsFormValues) => {
    setIsAdminLoading(true)
    try {
      const res = await signIn('credentials', {
        redirect: false,
        email: data.email,
        password: data.password,
        otp: data.totp,
      })

      if (res?.error) {
        if (res.error === '2FA_REQUIRED') {
          setShow2FA(true)
          toast.info('Two-factor authentication required.')
        } else if (res.error === 'INVALID_OTP') {
          toast.error('Invalid 2FA code. Please try again.')
        } else if (res.error === 'Please login with Google') {
          toast.error('This account requires Google login.')
          setActiveTab('google')
        } else {
          toast.error('Invalid email or password.')
        }
      } else {
        toast.success('Login successful.')
        window.location.href = callbackUrl
      }
    } catch (error) {
      toast.error('An unexpected error occurred.')
    } finally {
      setIsAdminLoading(false)
    }
  }

  return (
    <>
      <div className="w-full max-w-md relative z-10 px-4 md:px-0" ref={loginRef}>
        {/* Header Section - Enhanced Branding */}
        <div className="text-center space-y-3 md:space-y-4 mb-6 md:mb-10">
          {/* Logo with enhanced visual hierarchy */}
          <div className="gsap-login-logo flex justify-center">
            <div className="relative group">
              <div
                className="gsap-login-glow absolute inset-0 rounded-full blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-300"
                style={{ background: 'linear-gradient(135deg, #818cf8, #22d3ee)' }}
              />
              <div
                className="relative w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center shadow-2xl overflow-hidden"
                style={{ background: '#fff', boxShadow: '0 0 24px rgba(34,211,238,0.3)' }}
              >
                <Image
                  src={logoUrl}
                  alt={`${shortName} logo`}
                  width={56}
                  height={56}
                  className="object-contain transform group-hover:scale-110 transition-transform duration-300"
                  unoptimized
                />
              </div>
            </div>
          </div>

          {/* Typography */}
          <div className="gsap-login-title space-y-1.5">
            <h1
              className="text-3xl md:text-4xl font-bold leading-tight text-slate-900 dark:text-white"
              style={{ fontFamily: 'var(--font-sora, sans-serif)' }}
            >
              {portalName}
            </h1>
            {institutionName && (
              <p className="text-sm md:text-base" style={{ color: 'var(--text-secondary)' }}>
                {institutionName}
              </p>
            )}
          </div>
        </div>

        {/* Error Messages - Enhanced Accessibility */}
        {errorCode === 'domain' && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-6 p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl flex gap-3 items-start backdrop-blur-sm"
          >
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
              {allowedDomain
                ? <>Only valid accounts <strong>(@{allowedDomain})</strong> can access this portal.</>
                : 'Your Google account is not allowed to access this portal.'}
            </p>
          </div>
        )}

        {/* Main Card with improved styling */}
        <div
          className="gsap-login-card rounded-2xl shadow-2xl overflow-hidden"
          style={{
            background: 'var(--card-bg)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid var(--card-border)',
          }}
        >
          {/* Tab Navigation */}
          <div className="p-4" style={{ borderBottom: '1px solid var(--separator)' }}>
            <div className="flex gap-2 rounded-lg p-1" style={{ background: 'var(--empty-card-bg)' }}>
              <button
                onClick={() => setActiveTab('google')}
                className={`flex-1 px-4 py-2.5 rounded-md font-semibold text-sm transition-all duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:outline-none`}
                style={
                  activeTab === 'google'
                    ? { background: 'rgba(34,211,238,0.12)', color: '#22d3ee', border: '1px solid rgba(34,211,238,0.2)' }
                    : { color: 'var(--text-muted)', border: '1px solid transparent' }
                }
              >
                Student
              </button>
              <button
                onClick={() => setActiveTab('admin')}
                className={`flex-1 px-4 py-2.5 rounded-md font-semibold text-sm transition-all duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:outline-none`}
                style={
                  activeTab === 'admin'
                    ? { background: 'rgba(129,140,248,0.12)', color: '#818cf8', border: '1px solid rgba(129,140,248,0.2)' }
                    : { color: 'var(--text-muted)', border: '1px solid transparent' }
                }
              >
                Admin
              </button>
            </div>
          </div>

          <div className="p-5 md:p-8">
            {activeTab === 'google' ? (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-slate-50 mb-2">Student Login</h2>
                  <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                    Access your class routine, materials, and announcements via official email.
                  </p>
                </div>

                <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-4 flex gap-3">
                  <ShieldAlert className="w-5 h-5 text-indigo-400 shrink-0" />
                  <p className="text-xs text-indigo-300/80 leading-relaxed">
                    Authenticated via <strong>Google Identity Service</strong>. No sensitive data is stored on our servers.
                  </p>
                </div>

                <button
                  onClick={handleGoogleSignIn}
                  disabled={isGoogleLoading || isAdminLoading}
                  className="group relative w-full h-12 md:h-14 bg-white text-slate-900 font-bold rounded-xl hover:bg-slate-100 transition-all duration-300 flex items-center justify-center gap-3 shadow-xl active:scale-[0.98] disabled:opacity-50 cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none"
                >
                  {isGoogleLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                  )}
                  <span>Sign in with Google</span>
                </button>
              </div>
            ) : (
              <form onSubmit={form.handleSubmit(onSubmitCredentials)} className="space-y-5">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-slate-50 mb-2">Admin Portal</h2>
                  <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">
                    Authorized Class Representatives and Super Admins only.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Email</label>
                    <div className="relative group">
                      <Mail className="absolute left-4 top-3.5 h-5 w-5 text-slate-400 group-focus-within:text-indigo-400 transition-colors" />
                      <input
                        {...form.register('email')}
                        type="email"
                        placeholder="admin@example.com"
                        className="w-full pl-12 pr-4 h-12 bg-slate-100 dark:bg-slate-950/50 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">Password</label>
                    <div className="relative group">
                      <Lock className="absolute left-4 top-3.5 h-5 w-5 text-slate-400 group-focus-within:text-indigo-400 transition-colors" />
                      <input
                        {...form.register('password')}
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        className="w-full pl-12 pr-12 h-12 bg-slate-100 dark:bg-slate-950/50 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-4 top-3.5 text-slate-500 dark:text-slate-400 hover:text-slate-300 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none rounded"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  {show2FA && (
                    <div className="space-y-2 animate-in slide-in-from-top-4 duration-300">
                      <label className="text-xs font-bold text-indigo-400 uppercase tracking-widest ml-1">2FA Code</label>
                      <div className="relative group">
                        <KeyRound className="absolute left-4 top-3.5 h-5 w-5 text-indigo-500" />
                        <input
                          {...form.register('totp')}
                          type="text"
                          placeholder="000 000"
                          maxLength={6}
                          autoFocus
                          className="w-full pl-12 pr-4 h-12 bg-indigo-500/5 border border-indigo-500/30 rounded-xl text-indigo-100 text-center text-xl tracking-[0.5em] font-mono focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/20 transition-all outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isAdminLoading}
                  className="w-full h-12 md:h-14 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-indigo-600/20 active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-50 mt-4 cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none"
                >
                  {isAdminLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <span>{show2FA ? 'Verify & Sign In' : 'Sign In as Admin'}</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Footer Security Info */}
        <div className="gsap-login-footer text-center mt-8 space-y-2">
          <div className="flex items-center justify-center gap-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <p>Secured via NextAuth{allowedDomain ? ` · @${allowedDomain} only` : ''}</p>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            © {new Date().getFullYear()} {institutionName || portalName}
          </p>
          <SyedSystemsFooter className="!py-2" />
        </div>
      </div>
    </>
  )
}

export default function LoginPage() {
  return (
    <div
      className="dark min-h-[100dvh] w-full flex items-center justify-center p-4 relative overflow-hidden bg-[#000008] text-slate-100"
      style={{ background: '#000008', colorScheme: 'dark' }}
    >
      {/* Coded Nebula background — cosmic gateway atmosphere */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Original, cosmic nebula: organic paths, color variety, star clusters, filaments */}
        <svg className="absolute w-full h-full" width="100%" height="100%" viewBox="0 0 1920 1080" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ filter: 'blur(12px) saturate(1.8)', opacity: 0.92 }}>
          <defs>
            <radialGradient id="nebulaMain" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbe9" stopOpacity="0.7" />
              <stop offset="30%" stopColor="#a78bfa" stopOpacity="0.5" />
              <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.3" />
              <stop offset="80%" stopColor="#f472b6" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#000008" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nebulaGreen" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#bbf7d0" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#000008" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nebulaOrange" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#000008" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nebulaPink" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f472b6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#000008" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="nebulaBlue" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#818cf8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#000008" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Main nebula body (irregular organic shape, sharper edge) */}
          <path d="M900,600 C1100,400 1400,500 1500,800 C1600,1100 1100,1000 900,800 C700,600 700,800 900,600 Z" fill="url(#nebulaMain)" style={{ filter: 'blur(2px)' }} />
          {/* Greenish accent cloud, less blur */}
          <ellipse cx="1200" cy="700" rx="180" ry="90" fill="url(#nebulaGreen)" style={{ filter: 'blur(4px)' }} />
          {/* Orange accent cloud, less blur */}
          <ellipse cx="1050" cy="500" rx="120" ry="60" fill="url(#nebulaOrange)" style={{ filter: 'blur(4px)' }} />
          {/* Pink wisp, sharper */}
          <path d="M1300,700 Q1400,600 1500,700 T1700,800" fill="none" stroke="#f472b6" strokeWidth="36" strokeOpacity="0.18" />
          {/* Blue wisp, sharper */}
          <path d="M800,700 Q900,600 1100,800 T1300,900" fill="none" stroke="#818cf8" strokeWidth="48" strokeOpacity="0.13" />
          {/* Intricate filaments for precision */}
          <path d="M1100,650 Q1200,620 1300,670 Q1400,720 1500,690" fill="none" stroke="#fff" strokeWidth="4" strokeOpacity="0.13" />
          <path d="M950,800 Q1000,850 1100,820 Q1200,790 1300,850" fill="none" stroke="#fff" strokeWidth="3" strokeOpacity="0.11" />
          {/* Star cluster highlights, some sharper */}
          <g>
            <circle cx="1200" cy="700" r="7" fill="#fff" fillOpacity="0.85" />
            <circle cx="1250" cy="750" r="3.5" fill="#fff" fillOpacity="0.7" />
            <circle cx="1300" cy="720" r="2.5" fill="#fff" fillOpacity="0.6" />
            <circle cx="1100" cy="800" r="2.2" fill="#fff" fillOpacity="0.5" />
            <circle cx="1400" cy="850" r="2.8" fill="#fff" fillOpacity="0.6" />
            {/* Sharper, small highlights */}
            <circle cx="1350" cy="780" r="1.2" fill="#fff" fillOpacity="0.95" />
            <circle cx="1280" cy="810" r="1.1" fill="#fff" fillOpacity="0.92" />
          </g>
          {/* Wispy filaments, less blur, more visible */}
          <path d="M1000,650 Q1100,600 1200,650 Q1300,700 1400,650" fill="none" stroke="#fff" strokeWidth="7" strokeOpacity="0.13" />
          <path d="M1100,900 Q1200,950 1300,900" fill="none" stroke="#fff" strokeWidth="5" strokeOpacity="0.11" />
        </svg>
      </div>

      {/* Dot-grid pattern */}
      <div className="absolute inset-0 bg-dot-grid pointer-events-none"></div>
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900/40 via-transparent to-slate-900/40 pointer-events-none"></div>

      <Suspense fallback={<div className="animate-pulse w-16 h-16 rounded-2xl bg-slate-800"></div>}>
        <LoginContent />
      </Suspense>
    </div>
  )
}
