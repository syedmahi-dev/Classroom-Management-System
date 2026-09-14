"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { LayoutDashboard, Calendar, CalendarClock, FolderOpen, FileText, BarChart2, Users, User, Megaphone, Upload, BookOpen, Vote, ScrollText, Settings, HardDrive, X } from "lucide-react"
import gsap from 'gsap'
import Image from 'next/image'
import { useTheme } from 'next-themes'
import { useAppSettings } from '@/components/providers/AppSettingsProvider'

const STUDENT_NAV = [
  { href: '/dashboard',     label: 'Dashboard',      icon: 'LayoutDashboard' },
  { href: '/announcements', label: 'Announcements',  icon: 'Megaphone' },
  { href: '/routine',       label: 'Class Routine',  icon: 'Calendar' },
  { href: '/resources',     label: 'Resources',      icon: 'FolderOpen' },
  { href: '/exams',         label: 'Exams',          icon: 'FileText' },
  { href: '/polls',         label: 'Polls',          icon: 'BarChart2' },
  { href: '/study-groups',  label: 'Study Groups',   icon: 'Users' },
  { href: '/profile',       label: 'Profile',        icon: 'User' },
  { href: '/settings',      label: 'Settings',       icon: 'Settings' },
]

const ADMIN_NAV = [
  { href: '/admin',                 label: 'Admin Dashboard', icon: 'LayoutDashboard', section: 'Admin' },
  { href: '/admin/announcements',   label: 'Announcements',   icon: 'Megaphone', section: 'Admin' },
  { href: '/admin/files',           label: 'Manage Files',    icon: 'Upload', section: 'Admin' },
  { href: '/admin/exams',           label: 'Manage Exams',    icon: 'BookOpen', section: 'Admin' },
  { href: '/admin/routine',         label: 'Manage Routine',  icon: 'CalendarClock', section: 'Admin' },
  { href: '/admin/polls',           label: 'Manage Polls',    icon: 'Vote', section: 'Admin' },
  { href: '/admin/courses',         label: 'Courses',         icon: 'FolderOpen', section: 'Admin' },
  { href: '/admin/users',           label: 'Users & Roles',   icon: 'Users', section: 'Admin', superAdminOnly: true },
  { href: '/admin/audit',           label: 'Audit Log',       icon: 'ScrollText', section: 'Admin', superAdminOnly: true },
  { href: '/admin/setup',           label: 'Platform Setup',  icon: 'Settings', section: 'Admin', superAdminOnly: true },
  { href: '/admin/drives',          label: 'Drives',          icon: 'HardDrive', section: 'Admin' },
  { href: '/announcements',         label: 'View Announcements', icon: 'Megaphone', section: 'Student Access' },
  { href: '/routine',               label: 'Class Routine',   icon: 'Calendar', section: 'Student Access' },
  { href: '/resources',             label: 'Resources',       icon: 'FolderOpen', section: 'Student Access' },
  { href: '/exams',                 label: 'My Exams',        icon: 'FileText', section: 'Student Access' },
  { href: '/polls',                 label: 'Polls',           icon: 'BarChart2', section: 'Student Access' },
  { href: '/study-groups',          label: 'Study Groups',    icon: 'Users', section: 'Student Access' },
  { href: '/profile',               label: 'Profile',         icon: 'User', section: 'Personal' },
  { href: '/settings',              label: 'Settings',        icon: 'Settings', section: 'Personal' },
]

const getIcon = (name: string) => {
  const icons: Record<string, any> = {
    LayoutDashboard, Calendar, CalendarClock, FolderOpen, FileText, 
    BarChart2, Users, User, Megaphone, Upload,
    BookOpen, Vote, ScrollText, Settings, HardDrive
  }
  const IconComponent = icons[name]
  if (!IconComponent) return null
  return IconComponent
}

// Custom Close Icon SVG to break potential lucide resolution issues
const CloseIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
)

export function Sidebar({ role, mobileOpen, onMobileClose }: { role: string; mobileOpen?: boolean; onMobileClose?: () => void }) {
  const pathname = usePathname()
  const { shortName, logoUrl } = useAppSettings()
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme !== 'light'
  const links = role === "admin" || role === "super_admin" ? ADMIN_NAV : STUDENT_NAV
  const mobileDrawerRef = useRef<HTMLElement>(null)
  const mobileBackdropRef = useRef<HTMLDivElement>(null)

  // Close mobile sidebar on route change
  useEffect(() => {
    if (mobileOpen && onMobileClose) {
      onMobileClose()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  // GSAP mobile drawer animation
  useEffect(() => {
    if (typeof window === 'undefined') return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (mobileOpen) {
      // Lazy load GSAP to break circularities and reduce initial chunk size
      import('gsap').then(({ default: gsap }) => {
        if (mobileBackdropRef.current) {
          gsap.fromTo(mobileBackdropRef.current,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: reduced ? 0 : 0.25, ease: 'power2.out' }
          )
        }
        if (mobileDrawerRef.current) {
          gsap.fromTo(mobileDrawerRef.current,
            { x: '-100%' },
            { x: '0%', duration: reduced ? 0 : 0.3, ease: 'power3.out' }
          )
        }
      }).catch(console.error)
    }
  }, [mobileOpen])

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    if (typeof document === 'undefined' || !mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mobileOpen])

  useEffect(() => {
    if (!mobileOpen || !onMobileClose) return
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onMobileClose()
    }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [mobileOpen, onMobileClose])

  const sidebarContent = (
    <>
      {/* Logo area */}
      <div
        className="h-20 md:h-24 flex items-center px-5 md:px-6 relative z-10 flex-shrink-0"
        style={{ borderBottom: '1px solid var(--sidebar-border)' }}
      >
        <Link href="/dashboard" className="flex items-center gap-3.5 group cursor-pointer">
          <div
            className="relative w-9 h-9 md:w-10 md:h-10 rounded-full overflow-hidden flex-shrink-0 transition-all duration-300 group-hover:scale-105"
            style={{ boxShadow: '0 0 12px rgba(34,211,238,0.3)', background: '#fff' }}
          >
            <Image
              src={logoUrl}
              unoptimized
              alt={`${shortName} logo`}
              fill
              className="object-contain p-1"
              priority
            />
          </div>
          <div>
            <h2
              className="text-base md:text-lg font-bold text-slate-900 dark:text-white tracking-tight leading-tight"
              style={{ fontFamily: 'var(--font-sora, sans-serif)' }}
            >
              {shortName}
            </h2>
            <div
              className="text-[10px] font-medium tracking-widest uppercase"
              style={{ color: '#22d3ee', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
            >
              Classroom
            </div>
          </div>
        </Link>

        {onMobileClose && (
          <button
            onClick={onMobileClose}
            className="ml-auto md:hidden p-2 rounded-xl transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:outline-none"
            style={{ color: 'rgba(148,163,184,0.8)', border: '1px solid var(--icon-muted-border)' }}
            aria-label="Close menu"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-0.5 relative z-10 scrollbar-hide">
        {(() => {
          const groupedLinks: { [key: string]: typeof links } = {}
          links.forEach(link => {
            const section = (link as any).section || 'Main'
            if (!groupedLinks[section]) groupedLinks[section] = []
            groupedLinks[section].push(link)
          })

          return Object.entries(groupedLinks).map(([section, sectionLinks]) => (
            <div key={section} className="space-y-0.5">
              {Object.keys(groupedLinks).length > 1 && (
                <div
                  className="px-3 py-2 mt-5 first:mt-0 text-[10px] font-semibold uppercase tracking-[0.15em]"
                  style={{ color: 'var(--nav-section-color)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
                >
                  {section}
                </div>
              )}

              {sectionLinks.map((link) => {
                const l = link as any
                const Icon = getIcon(link.icon)
                const isLocked = l.superAdminOnly && role !== 'super_admin'
                const isActive = pathname === link.href

                return (
                  <Link
                    key={link.href}
                    href={isLocked ? '#' : link.href}
                    data-testid={`nav-${link.label.replace(/\s+/g, '-')}`}
                    aria-disabled={isLocked}
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={isLocked ? -1 : 0}
                    className="flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 relative group overflow-hidden focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:outline-none cursor-pointer"
                    style={
                      isLocked
                        ? { color: 'rgba(100,116,139,0.5)', cursor: 'not-allowed', opacity: 0.4 }
                        : isActive
                        ? {
                            background: 'rgba(34,211,238,0.08)',
                            border: '1px solid rgba(34,211,238,0.2)',
                            color: '#22d3ee',
                            boxShadow: '0 0 16px rgba(34,211,238,0.06)',
                          }
                        : {
                            color: 'var(--nav-inactive-color)',
                            border: '1px solid transparent',
                          }
                    }
                    onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => {
                      if (!isActive && !isLocked) {
                        (e.currentTarget as HTMLAnchorElement).style.background = 'var(--nav-hover-bg)'
                        ;(e.currentTarget as HTMLAnchorElement).style.color = 'var(--nav-hover-color)'
                        ;(e.currentTarget as HTMLAnchorElement).style.borderColor = 'var(--nav-hover-border)'
                      }
                    }}
                    onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => {
                      if (!isActive && !isLocked) {
                        (e.currentTarget as HTMLAnchorElement).style.background = ''
                        ;(e.currentTarget as HTMLAnchorElement).style.color = 'var(--nav-inactive-color)'
                        ;(e.currentTarget as HTMLAnchorElement).style.borderColor = 'transparent'
                      }
                    }}
                  >
                    {/* Cyan left indicator for active */}
                    {isActive && !isLocked && (
                      <span
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                        style={{ background: '#22d3ee', boxShadow: '0 0 8px rgba(34,211,238,0.6)' }}
                      />
                    )}

                    {Icon && (
                      <Icon
                        className="mr-3 flex-shrink-0 h-4.5 w-4.5 transition-all duration-200"
                        style={{
                          width: '1.1rem',
                          height: '1.1rem',
                          color: isActive ? '#22d3ee' : undefined,
                        }}
                      />
                    )}
                    <span className="relative z-10 text-[13.5px]">{link.label}</span>
                    {l.superAdminOnly && !isLocked && (
                      <div
                        className="ml-auto w-1.5 h-1.5 rounded-full"
                        style={{ background: '#f59e0b', boxShadow: '0 0 6px rgba(245,158,11,0.6)' }}
                        title="SuperAdmin Only"
                      />
                    )}
                  </Link>
                )
              })}
            </div>
          ))
        })()}
      </nav>

      {/* Footer */}
      <div
        className="h-14 flex items-center justify-between px-5 relative z-10 flex-shrink-0"
        style={{ borderTop: '1px solid var(--footer-border)' }}
      >
        <span
          className="text-[10px] font-medium uppercase tracking-widest"
          style={{ color: 'var(--nav-section-color)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
        >
          Hunterlog2
        </span>
        <div
          className="w-1.5 h-1.5 rounded-full animate-pulse"
          style={{ background: '#22d3ee', boxShadow: '0 0 8px rgba(34,211,238,0.8)' }}
          title="System Online"
        />
      </div>
    </>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className="w-64 hidden md:flex flex-col relative z-30 m-3 self-stretch overflow-hidden flex-shrink-0"
        style={{
          background: 'var(--sidebar-bg)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid var(--sidebar-border)',
          borderRadius: '1.25rem',
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <>
          <div
            ref={mobileBackdropRef}
            className="fixed inset-0 z-40 md:hidden invisible"
            style={{ background: 'var(--sidebar-overlay-bg)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' }}
            onClick={onMobileClose}
          />
          <aside
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="fixed inset-y-0 left-0 w-72 max-w-[85vw] pt-safe flex flex-col z-50 md:hidden -translate-x-full overscroll-contain"
            style={{
              background: 'var(--sidebar-mobile-bg)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              borderRight: '1px solid var(--sidebar-border)',
            }}
          >
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  )
}
