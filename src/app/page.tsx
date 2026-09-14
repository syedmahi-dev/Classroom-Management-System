'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { GraduationCap, Calendar, Bell, FileText, Users, Zap, Shield, Smartphone, Rocket, LayoutDashboard, BookOpen } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import dynamic from 'next/dynamic'
import { useAppSettings } from '@/components/providers/AppSettingsProvider'
import { SyedSystemsFooter } from '@/components/layout/SyedSystemsFooter'

// ── Dynamic imports: defer heavy components to improve FCP ──────────────────
// RotatingGalaxy pulls Three.js (~600KB); loading it lazily prevents blocking
const RotatingGalaxy = dynamic(() => import('@/components/animations/RotatingGalaxy'), {
  ssr: false,
  loading: () => <div style={{ position: 'fixed', inset: 0, background: '#000008', zIndex: 0 }} aria-hidden="true" />,
})
const BootScreen = dynamic(() => import('@/components/animations/BootScreen'), {
  ssr: false,
  loading: () => <div style={{ position: 'fixed', inset: 0, background: '#000008', zIndex: 50 }} />,
})

gsap.registerPlugin(useGSAP, ScrollTrigger)

// Setup & deployment docs (override with NEXT_PUBLIC_DOCS_URL if your fork lives elsewhere)
const DOCS_URL = process.env.NEXT_PUBLIC_DOCS_URL || 'https://github.com/syedmahi-dev/Classroom-Management-System/tree/main/docs'

// ─── Google SVG icon ──────────────────────────────────────────────────────────
function GoogleIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  )
}

// ─── Main Landing Page ────────────────────────────────────────────────────────
export default function LandingPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [scrolled, setScrolled] = useState(false)
  const mainRef = useRef<HTMLDivElement>(null)
  const topSentinelRef = useRef<HTMLDivElement>(null)
  const { portalName, shortName, institutionName, logoUrl, allowedDomain, rosterOnly } = useAppSettings()

  // ── Boot gate: show terminal loading screen on first visit ──────────────
  const [booted, setBooted] = useState(false)
  const [hasCheckedBoot, setHasCheckedBoot] = useState(false)

  useEffect(() => {
    // Perform storage check only on client after mount
    // Skip the typed boot sequence for returning visitors and for reduced-motion users
    if (sessionStorage.getItem('classroom-booted') === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setBooted(true)
    }
    setHasCheckedBoot(true)
  }, [])

  const handleEnterPortal = () => {
    sessionStorage.setItem('classroom-booted', '1')
    setBooted(true)

    // Auto-redirect PWA users to the app instead of showing the marketing landing page
    if (window.matchMedia('(display-mode: standalone)').matches || window.location.search.includes('source=pwa')) {
      if (status !== 'loading' && session) {
        router.push('/dashboard')
      } else if (status !== 'loading') {
        router.push('/login')
      }
    }
  }

  // Navbar gets its backdrop once the top 50px sentinel leaves the viewport (no per-frame scroll handler)
  useEffect(() => {
    const sentinel = topSentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting))
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [booted])

  useGSAP(() => {
    if (!booted) return // don't animate until the landing page is visible
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      heroTl
        .from('.gsap-hero-badge', { opacity: 0, y: 20, duration: 0.5 })
        .from('.gsap-hero-heading', { opacity: 0, y: 30, duration: 0.7 }, '-=0.2')
        .from('.gsap-hero-sub', { opacity: 0, y: 20, duration: 0.5 }, '-=0.3')
        .from('.gsap-hero-cta', { opacity: 0, y: 20, duration: 0.5, stagger: 0.1 }, '-=0.2')

      gsap.utils.toArray<HTMLElement>('.gsap-section-header').forEach((el) => {
        gsap.from(el, {
          opacity: 0, y: 30, duration: 0.7, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        })
      })

      const featureCards = gsap.utils.toArray<HTMLElement>('.gsap-feature-card')
      if (featureCards.length) {
        gsap.set(featureCards, { opacity: 0, y: 40 })
        ScrollTrigger.batch(featureCards, {
          start: 'top 88%',
          onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out', overwrite: true }),
          once: true,
        })
      }

      gsap.utils.toArray<HTMLElement>('.gsap-stat').forEach((el) => {
        gsap.from(el, {
          opacity: 0, scale: 0.8, duration: 0.6, ease: 'back.out(1.7)',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })
      })

      const ctaSection = document.querySelector('.gsap-cta-section')
      if (ctaSection) {
        gsap.from(ctaSection, {
          opacity: 0, y: 40, duration: 0.8, ease: 'power3.out',
          scrollTrigger: { trigger: ctaSection, start: 'top 85%', once: true },
        })
      }
    })
  }, { scope: mainRef, dependencies: [booted] })

  const signInHref = status !== 'loading' && session ? '/dashboard' : '/login'
  const signInLabel = status !== 'loading' && session ? 'Go to Dashboard' : 'Sign in with Google'

  // ── Boot screen gate ────────────────────────────────────────────────────
  if (!hasCheckedBoot || !booted) {
    return (
      <BootScreen
        isReady={true}
        estimatedMs={4000}
        onEnter={handleEnterPortal}
      />
    )
  }

  return (
    <div
      ref={mainRef}
      style={{ background: '#000008', color: '#f8fafc', fontFamily: 'var(--font-sora, sans-serif)', minHeight: '100dvh', overflowX: 'hidden' }}
    >
      {/* 3D rotating galaxy — fixed full-viewport background */}
      <RotatingGalaxy />
      <div ref={topSentinelRef} aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, width: 1, height: 50, pointerEvents: 'none' }} />

      {/* ── Navbar ────────────────────────────────────────── */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 h-16 transition-all duration-500 ${
          scrolled ? 'border-b border-white/5' : ''
        }`}
        style={scrolled ? { background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' } : {}}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-full flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0"
              style={{ boxShadow: '0 0 10px rgba(103,232,249,0.35)', background: '#fff' }}
            >
              <Image src={logoUrl} alt={`${shortName} logo`} width={36} height={36} className="w-full h-full object-cover" unoptimized />
            </div>
            <span className="font-bold text-lg text-white tracking-tight" style={{ fontFamily: 'var(--font-sora, sans-serif)' }}>{shortName}</span>
          </div>

          {/* Nav links — desktop */}
          <nav className="hidden md:flex items-center gap-8">
            {[['#features', 'Features'], ['#resources', 'Resources'], ['#about', 'About']].map(([href, label]) => (
              <a key={href} href={href} className="text-sm text-slate-400 hover:text-white transition-colors duration-200 cursor-pointer">{label}</a>
            ))}
          </nav>

          {/* Sign In button */}
          <Link href={signInHref}>
            <button
              className="px-5 py-2 rounded-full text-sm font-medium text-white transition-all duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none hover:bg-white/10"
              style={{ border: '1px solid rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)' }}
            >
              {status !== 'loading' && session ? (
                <span className="flex items-center gap-2"><LayoutDashboard className="w-4 h-4" />Dashboard</span>
              ) : 'Sign In'}
            </button>
          </Link>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative flex items-center justify-center min-h-[100dvh] px-4 pt-24 pb-20 text-center" style={{ zIndex: 1 }}>
        {/* pt-24 clears the fixed 64px navbar so a long portal name never slides under it */}
        <div className="max-w-5xl mx-auto">

          {/* H1 */}
          <h1 className="gsap-hero-heading font-bold leading-tight mb-6" style={{ fontSize: 'clamp(2.5rem, 6vw, 5.5rem)', textWrap: 'balance' }}>
            <span className="block text-white">{portalName}</span>
            <span
              className="block"
              style={{
                background: 'linear-gradient(135deg, #818cf8, #67e8f9, #818cf8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Built for You
            </span>
          </h1>

          {/* Subheading */}
          <p
            className="gsap-hero-sub mx-auto mb-10 leading-relaxed text-white drop-shadow-md"
            style={{ 
              fontSize: 'clamp(0.95rem, 2vw, 1.15rem)', 
              maxWidth: '580px', 
              lineHeight: 1.7,
              textShadow: '0 2px 10px rgba(0,0,0,0.8)' 
            }}
          >
            The single source of truth for every {shortName} student. Announcements, live class routines, exam tracking,
            course resources, and push notifications, all in one place{institutionName ? `, exclusively for ${institutionName}` : ''}.
          </p>

          {/* CTA buttons */}
          <div className="gsap-hero-cta flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href={signInHref}>
              <button
                className="flex items-center gap-2.5 px-8 py-3.5 rounded-full font-semibold text-[15px] bg-white text-slate-950 transition-all duration-300 cursor-pointer hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none"
                style={{ willChange: 'transform', boxShadow: '0 0 0 0 rgba(255,255,255,0)' }}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 30px rgba(255,255,255,0.2)' }}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => { (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 0 0 rgba(255,255,255,0)' }}
              >
                <GoogleIcon className="w-5 h-5" />
                {signInLabel}
              </button>
            </Link>
            <a
              href="#features"
              className="px-7 py-3.5 rounded-full text-[15px] text-white font-medium transition-all duration-200 cursor-pointer hover:bg-white/8"
              style={{ border: '1px solid rgba(255,255,255,0.2)' }}
            >
              Explore Features ↓
            </a>
          </div>

          {/* Trust badge — below CTA */}
          <div
            className="gsap-hero-badge inline-flex items-center gap-2 px-4 py-1.5 rounded-full mt-8"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#22d3ee' }} />
            <span className="text-[13px] text-slate-400" style={{ fontFamily: 'var(--font-jetbrains-mono, monospace)' }}>
              {allowedDomain ? `Restricted to @${allowedDomain} accounts` : rosterOnly ? 'Restricted to enrolled students' : 'Secure sign-in with Google'}
            </span>
          </div>
        </div>

        {/* Scroll hint — subtle bouncing chevron */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 animate-bounce" style={{ animationDuration: '2.5s' }}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-slate-500">
            <path d="M5 8L10 13L15 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </section>

      {/* ── Features Bento Grid ───────────────────────────── */}
      <section id="features" className="relative py-20 px-4" style={{ zIndex: 1 }}>
        <div className="max-w-6xl mx-auto">
          <div className="gsap-section-header text-center mb-12">
            <h2 className="font-bold text-white mb-3" style={{ fontSize: '2.5rem' }}>Everything your class needs.</h2>
            <p className="text-slate-400">Built for {shortName}. Runs itself.</p>
          </div>

          {/* Grid — 1 col mobile, 2 col tablet, 3 col desktop */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Card 1 — Exams & Assignments */}
            <div
              className="gsap-feature-card rounded-2xl p-7 transition-all duration-300 cursor-default"
              style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}
              onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.18)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)' }}
              onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)' }}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center mb-5" style={{ background: 'rgba(96,165,250,0.1)' }}>
                <GraduationCap className="w-5 h-5 text-blue-400" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Exams & Assignments</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">Countdowns for every quiz, mid and final. Syllabus, venue and assignment submission links, all tracked in one place.</p>
              <span className="text-[11px] text-slate-400 px-2 py-1 rounded-full" style={{ border: '1px solid rgba(71,85,105,0.6)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}>Countdowns · Submissions</span>
            </div>

            {/* Card 2 — Live Class Routine */}
            <div
              className="gsap-feature-card rounded-2xl p-7 transition-all duration-300 cursor-default"
              style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}
              onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.18)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)' }}
              onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)' }}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center mb-5" style={{ background: 'rgba(74,222,128,0.1)' }}>
                <Calendar className="w-5 h-5 text-green-400" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Live Class Routine</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">Always accurate. Cancellations, room changes and makeup classes reflect instantly without a page reload.</p>
              <span className="text-[11px] text-slate-400 px-2 py-1 rounded-full" style={{ border: '1px solid rgba(71,85,105,0.6)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}>A/B Weeks · Live</span>
            </div>

            {/* Card 3 — Unified Broadcasts */}
            <div
              className="gsap-feature-card rounded-2xl p-7 transition-all duration-300 cursor-default"
              style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}
              onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.18)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)' }}
              onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)' }}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center mb-5" style={{ background: 'rgba(251,146,60,0.1)' }}>
                <Bell className="w-5 h-5 text-orange-400" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Unified Broadcasts</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">CR posts once. Every student sees it in the portal and gets a browser push notification at the same time.</p>
              <span className="text-[11px] text-slate-400 px-2 py-1 rounded-full" style={{ border: '1px solid rgba(71,85,105,0.6)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}>In-App · Push</span>
            </div>

            {/* Card 4 — Course Resource Library (wide) */}
            <div
              id="resources"
              className="gsap-feature-card rounded-2xl p-7 transition-all duration-300 cursor-default md:col-span-2 scroll-mt-24"
              style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}
              onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.18)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)' }}
              onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)' }}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center mb-5" style={{ background: 'rgba(192,132,252,0.1)' }}>
                <FileText className="w-5 h-5 text-purple-400" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Course Resource Library</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">All PDFs, notes, and slides, organized by course. Searchable. Stored in Google Drive. No more hunting through group chats.</p>
              <span className="text-[11px] text-slate-400 px-2 py-1 rounded-full" style={{ border: '1px solid rgba(71,85,105,0.6)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}>Google Drive · Searchable</span>
            </div>

            {/* Card 5 — Polls & Study Groups */}
            <div
              className="gsap-feature-card rounded-2xl p-7 transition-all duration-300 cursor-default"
              style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}
              onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.18)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)' }}
              onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)' }}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center mb-5" style={{ background: 'rgba(244,114,182,0.1)' }}>
                <Users className="w-5 h-5 text-pink-400" />
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Polls & Study Groups</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">Vote anonymously on class decisions. Form study groups by course and location.</p>
              <span className="text-[11px] text-slate-400 px-2 py-1 rounded-full" style={{ border: '1px solid rgba(71,85,105,0.6)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}>Live Votes · Groups</span>
            </div>

            {/* Card 6 — Capabilities strip (full width) */}
            <div
              className="gsap-feature-card rounded-2xl p-7 md:col-span-2 lg:col-span-3"
              style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { icon: <Zap className="w-5 h-5 text-yellow-400" />, title: 'Real-Time Sync', desc: 'Routine + Drive always current' },
                  { icon: <Shield className="w-5 h-5 text-cyan-400" />, title: allowedDomain || rosterOnly ? 'Restricted Access' : 'Google Sign-In', desc: allowedDomain ? `@${allowedDomain} Google OAuth` : rosterOnly ? 'Enrolled students only' : 'Secure Google OAuth' },
                  { icon: <Smartphone className="w-5 h-5 text-indigo-400" />, title: 'Installable App', desc: 'PWA with push notifications' },
                  { icon: <Rocket className="w-5 h-5 text-green-400" />, title: 'Zero Cost', desc: 'Vercel + Neon free tiers' },
                ].map((item, i) => (
                  <div key={i} className={`flex flex-col gap-2 ${i > 0 ? 'md:border-l md:border-white/5 md:pl-6' : ''}`}>
                    <div className="flex items-center gap-2">
                      {item.icon}
                      <span className="font-semibold text-white text-sm">{item.title}</span>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ─────────────────────────────────────── */}
      <div
        className="relative py-12"
        style={{
          zIndex: 1,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div className="max-w-4xl mx-auto px-4 flex flex-wrap items-center justify-center gap-12">
          {[['100%', 'Open Source'], ['$0', 'Hosting Cost'], ['24/7', 'Access Anywhere']].map(([num, label]) => (
            <div key={label} className="gsap-stat text-center">
              <div className="font-bold text-white mb-1" style={{ fontSize: '3rem', lineHeight: 1 }}>{num}</div>
              <div className="text-slate-400 text-sm">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Final CTA ─────────────────────────────────────── */}
      <section id="about" className="relative py-24 px-4 text-center scroll-mt-16" style={{ zIndex: 1 }}>
        <div className="gsap-cta-section max-w-2xl mx-auto rounded-2xl p-12" style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}>
          <h2 className="font-bold text-white mb-4" style={{ fontSize: '2.2rem' }}>
            Ready to stop missing announcements?
          </h2>
          <p className="text-slate-400 mb-10">
            Sign in with your {allowedDomain ? `@${allowedDomain} ` : ''}Google account. Access is instant.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href={signInHref}>
              <button
                className="inline-flex items-center gap-2.5 px-9 py-4 rounded-full font-semibold text-base bg-white text-slate-950 transition-all duration-300 cursor-pointer hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none"
                style={{ willChange: 'transform' }}
              >
                <GoogleIcon className="w-5 h-5" />
                {signInLabel}
              </button>
            </Link>
            <a
              href={DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full text-base text-white font-medium transition-all duration-200 cursor-pointer hover:bg-white/8 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none"
              style={{ border: '1px solid rgba(255,255,255,0.2)' }}
            >
              <BookOpen className="w-5 h-5" aria-hidden="true" />
              Read the Docs
            </a>
          </div>
          <div className="mt-6 flex items-center justify-center gap-2 text-slate-500 text-[13px]">
            <Shield className="w-4 h-4" />
            <span>{allowedDomain ? `@${allowedDomain} only` : rosterOnly ? 'Enrolled students only' : 'Google sign-in'} · No data sold · Self-hosted</span>
          </div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────── */}
      <footer
        className="relative py-8 px-4"
        style={{ zIndex: 1, borderTop: '1px solid rgba(255,255,255,0.05)' }}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-slate-500">
          <span>© {new Date().getFullYear()} {portalName}{institutionName ? ` · ${institutionName}` : ''}</span>
          <span>Built by the Class Representative · Open Source</span>
        </div>
        <SyedSystemsFooter className="mt-4" />
      </footer>
    </div>
  )
}
