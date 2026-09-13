"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Megaphone, Calendar, MessageCircle, User } from "lucide-react"
import { FolderOpen } from "lucide-react"

const MOBILE_NAV = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/announcements', label: 'Updates', icon: Megaphone },
  { href: '/routine', label: 'Routine', icon: Calendar },
  { href: '/resources', label: 'Files', icon: FolderOpen },
  { href: '/profile', label: 'Profile', icon: User },
]

import { preload } from 'swr'
import { fetcher } from '@/lib/fetcher'

const getRoutineTodayDate = () => {
  const now = new Date()
  const day = now.getDay()
  const targetDate = new Date(now)
  if (day === 0) targetDate.setDate(targetDate.getDate() + 1)
  else if (day === 6) targetDate.setDate(targetDate.getDate() + 2)
  return `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`
}

const getApiRouteForHref = (href: string) => {
  switch (href) {
    case '/routine': return `/api/v1/routine?week=${getRoutineTodayDate()}`
    case '/announcements': return '/api/v1/announcements?page=1&limit=20'
    case '/resources': return '/api/v1/files?page=1&limit=20'
    case '/exams': return '/api/v1/exams?page=1&limit=10'
    case '/polls': return '/api/v1/polls?page=1&limit=20'
    case '/study-groups': return '/api/v1/study-groups?page=1&limit=20'
    default: return null
  }
}

const ADMIN_MOBILE_NAV = [
  { href: '/admin', label: 'Admin', icon: LayoutDashboard },
  { href: '/admin/announcements', label: 'Manage', icon: Megaphone },
  { href: '/routine', label: 'Routine', icon: Calendar },
  { href: '/resources', label: 'Files', icon: FolderOpen },
  { href: '/profile', label: 'Profile', icon: User },
]

export function MobileBottomNav({ role }: { role: string }) {
  const pathname = usePathname()
  const isAdminRole = role === "admin" || role === "super_admin"
  const links = isAdminRole ? ADMIN_MOBILE_NAV : MOBILE_NAV

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden pb-safe"
      style={{
        background: 'var(--mobile-nav-bg)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid var(--mobile-nav-border)',
      }}
    >
      <div className={`grid ${isAdminRole ? 'grid-cols-6' : 'grid-cols-5'} items-center h-16 px-1 max-w-xl mx-auto`}>
        {links.map((link) => {
          const isActive =
            pathname === link.href ||
            (link.href !== '/dashboard' && link.href !== '/admin' && pathname.startsWith(link.href))
          const Icon = link.icon

          return (
            <Link
              key={link.href}
              href={link.href}
              aria-label={link.label}
              aria-current={isActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] py-1 px-1 rounded-xl transition-all duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-500/40 focus-visible:outline-none"
              onTouchStart={() => {
                const apiRoute = getApiRouteForHref(link.href)
                if (apiRoute) preload(apiRoute, fetcher)
              }}
              onMouseEnter={() => { // Also handle mouse hover for desktop simulation / iPads
                const apiRoute = getApiRouteForHref(link.href)
                if (apiRoute) preload(apiRoute, fetcher)
              }}
            >
              <div
                className="relative p-1.5 rounded-xl transition-all duration-200"
                style={
                  isActive
                    ? {
                        background: 'rgba(34,211,238,0.1)',
                        boxShadow: '0 0 12px rgba(34,211,238,0.15)',
                      }
                    : {}
                }
              >
                <Icon
                  className="w-5 h-5 transition-all duration-200"
                  style={{ color: isActive ? '#22d3ee' : 'var(--icon-muted)' }}
                />
                {isActive && (
                  <span
                    className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                    style={{ background: '#22d3ee', boxShadow: '0 0 6px rgba(34,211,238,0.8)' }}
                  />
                )}
              </div>
              <span
                className="text-[10px] font-medium leading-none transition-colors duration-200"
                style={{ color: isActive ? '#22d3ee' : 'var(--icon-muted)' }}
              >
                {link.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
