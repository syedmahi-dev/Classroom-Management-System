"use client"

import Link from "next/link"
import { Menu, Search, Bell, Sparkles } from "lucide-react"
import { ProfileDropdown } from "./ProfileDropdown"
import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"

export function TopBar({ user, unreadCount = 0, onMenuClick }: { user: any; unreadCount?: number; onMenuClick?: () => void }) {
  const [query, setQuery] = useState("")
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const mobileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const submitSearch = () => {
    const term = query.trim()
    if (!term) return
    router.push(`/search?q=${encodeURIComponent(term)}`)
    setMobileSearchOpen(false)
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (window.matchMedia('(max-width: 639px)').matches) {
          setMobileSearchOpen(true)
          requestAnimationFrame(() => mobileInputRef.current?.focus())
          return
        }
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submitSearch()
  }

  return (
    <header
      className="h-14 md:h-16 flex items-center justify-between px-4 md:px-6 z-30 relative flex-shrink-0"
      style={{
        background: 'var(--topbar-bg)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--topbar-border)',
      }}
    >
      <div className="flex items-center flex-1 gap-3 md:gap-5 min-w-0">
        <button
          onClick={onMenuClick}
          title="Open Menu"
          aria-label="Open Menu"
          className="md:hidden p-2 -ml-1 rounded-lg transition-all active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:outline-none"
          style={{ color: 'var(--icon-muted)', border: '1px solid var(--icon-muted-border)' }}
          onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
            ;(e.currentTarget as HTMLButtonElement).style.color = '#22d3ee'
            ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(34,211,238,0.2)'
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
            ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--icon-muted)'
            ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--icon-muted-border)'
          }}
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden sm:flex w-full max-w-md lg:max-w-lg relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-4 w-4" style={{ color: 'var(--icon-muted)' }} />
          </div>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleSearch}
            aria-label="Search class materials"
            className="block w-full pl-10 pr-4 py-2 text-sm rounded-lg outline-none transition-all duration-200"
            style={{
              background: 'var(--search-bg)',
              border: '1px solid var(--search-border)',
              color: 'var(--search-text)',
            }}
            placeholder="Search materials, announcements..."
            onFocus={(e: React.FocusEvent<HTMLInputElement>) => {
              e.currentTarget.style.background = 'var(--search-focus-bg)'
              e.currentTarget.style.borderColor = 'rgba(34,211,238,0.35)'
            }}
            onBlur={(e: React.FocusEvent<HTMLInputElement>) => {
              e.currentTarget.style.background = 'var(--search-bg)'
              e.currentTarget.style.borderColor = 'var(--search-border)'
            }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-3">
        {(user?.role === 'super_admin' || user?.role === 'admin') && (
          <div className="hidden lg:flex items-center gap-2">
            {user?.role === 'admin' && (
              <span
                className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
                style={{
                  background: 'rgba(34,211,238,0.08)',
                  border: '1px solid rgba(34,211,238,0.2)',
                  color: '#22d3ee',
                  fontFamily: 'var(--font-jetbrains-mono, monospace)',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#22d3ee' }} />
                Synced
              </span>
            )}
            <span
              className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5"
              data-testid="topbar-role-badge"
              style={
                user?.role === 'super_admin'
                  ? {
                      background: 'rgba(245,158,11,0.08)',
                      border: '1px solid rgba(245,158,11,0.25)',
                      color: '#f59e0b',
                      fontFamily: 'var(--font-jetbrains-mono, monospace)',
                    }
                  : {
                      background: 'rgba(129,140,248,0.08)',
                      border: '1px solid rgba(129,140,248,0.25)',
                      color: '#818cf8',
                      fontFamily: 'var(--font-jetbrains-mono, monospace)',
                    }
              }
            >
              <Sparkles className="w-3 h-3" />
              {user?.role === 'super_admin' ? 'Super Admin' : 'CR Panel'}
            </span>
          </div>
        )}

        <div className="h-5 w-px hidden sm:block" style={{ background: 'var(--separator)' }} />

        <button
          type="button"
          onClick={() => {
            setMobileSearchOpen((prev) => !prev)
            requestAnimationFrame(() => mobileInputRef.current?.focus())
          }}
          aria-label="Search"
          className="sm:hidden p-2 rounded-lg transition-all active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:outline-none"
          style={{ color: 'var(--icon-muted)', border: '1px solid var(--icon-muted-border)' }}
        >
          <Search className="w-4.5 h-4.5" style={{ width: '1.1rem', height: '1.1rem' }} />
        </button>

        <Link
          href="/notifications"
          aria-label="Notifications"
          className="relative p-2 rounded-lg transition-all active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:outline-none"
          style={{ color: 'var(--icon-muted)', border: '1px solid var(--icon-muted-border)' }}
          onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => {
            const el = e.currentTarget as HTMLAnchorElement
            el.style.color = '#22d3ee'
            el.style.borderColor = 'rgba(34,211,238,0.2)'
          }}
          onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => {
            const el = e.currentTarget as HTMLAnchorElement
            el.style.color = 'var(--icon-muted)'
            el.style.borderColor = 'var(--icon-muted-border)'
          }}
        >
          <Bell className="w-4.5 h-4.5" style={{ width: '1.1rem', height: '1.1rem' }} />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#22d3ee' }} />
              <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: '#22d3ee' }} />
            </span>
          )}
        </Link>

        <ProfileDropdown user={user} />
      </div>

      {mobileSearchOpen && (
        <div
          className="sm:hidden absolute left-2 right-2 top-[calc(100%+0.5rem)] rounded-xl p-2 z-40"
          style={{
            background: 'var(--mobile-popup-bg)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid var(--sidebar-border)',
          }}
        >
          <div className="relative">
            <input
              ref={mobileInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearch}
              aria-label="Search class materials"
              className="block w-full pl-4 pr-12 py-3 rounded-lg text-sm outline-none"
              style={{
                background: 'var(--mobile-input-bg)',
                border: '1px solid var(--mobile-input-border)',
                color: 'var(--mobile-input-text)',
              }}
              placeholder="Search class materials..."
            />
            <button
              type="button"
              onClick={submitSearch}
              aria-label="Submit search"
              className="absolute inset-y-1 right-1 px-3 rounded-lg transition-colors"
              style={{ color: 'var(--icon-muted)' }}
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
