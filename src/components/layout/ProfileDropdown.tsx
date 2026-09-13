"use client"

import { useState, useRef, useEffect, useCallback } from 'react'
import { LogOut, User, Settings, Moon, Sun } from 'lucide-react'
import { signOut } from 'next-auth/react'
import { useTheme } from 'next-themes'
import Link from 'next/link'
import Image from 'next/image'
import gsap from 'gsap'

export function ProfileDropdown({ user }: { user: any }) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // GSAP dropdown entrance animation
  useEffect(() => {
    if (!menuRef.current) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (isOpen) {
      if (reduced) {
        gsap.set(menuRef.current, { autoAlpha: 1 })
        return
      }
      gsap.fromTo(menuRef.current,
        { autoAlpha: 0, y: -8, scale: 0.95 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.2, ease: 'power3.out' }
      )
    }
  }, [isOpen])

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        title="User Profile" 
        className="flex items-center gap-2 p-1.5 rounded-xl transition-all active:scale-95 cursor-pointer focus-visible:ring-2 focus-visible:ring-cyan-500/50 focus-visible:outline-none"
        style={{ border: '1px solid var(--profile-btn-border)', background: 'var(--profile-btn-bg)' }}
        onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--nav-hover-bg)' }}
        onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--profile-btn-bg)' }}
      >
        <div className="relative">
          <Image
            className="h-10 w-10 rounded-[1rem] bg-slate-100 dark:bg-slate-700 object-cover shadow-sm group-hover:shadow-md transition-shadow"
            src={user?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user?.name || 'Student')}&backgroundColor=f0fdfa&textColor=0d9488`}
            alt="User Avatar"
            width={40}
            height={40}
            unoptimized
          />
          <div className="absolute -bottom-0.5 -right-0.5 p-[2px] rounded-full" style={{ background: 'var(--profile-online-ring)' }}>
             <div className="w-2 h-2 rounded-full" style={{ background: '#22d3ee', boxShadow: '0 0 6px rgba(34,211,238,0.8)' }} />
          </div>
        </div>
        <div className="hidden sm:flex flex-col items-start">
          <span className="text-sm font-semibold leading-tight" style={{ color: 'var(--profile-username)' }}>{user?.name?.split(' ')?.[0] || 'User'}</span>
          <span className="text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--profile-subrole)', fontFamily: 'var(--font-jetbrains-mono, monospace)' }}>
            {user?.role === 'super_admin' ? 'Super Admin' : user?.role === 'admin' ? 'Class Rep' : 'Student'}
          </span>
        </div>
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          className="absolute right-0 mt-2 w-52 rounded-xl py-1.5 z-[100] invisible"
          style={{
            background: 'var(--dropdown-bg)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            border: '1px solid var(--dropdown-border)',
            boxShadow: 'var(--dropdown-shadow)',
          }}
        >
          <div className="px-4 py-2.5 mb-1" style={{ borderBottom: '1px solid var(--dropdown-separator)' }}>
            <p className="text-sm font-semibold" style={{ color: 'var(--profile-username)' }}>{user?.name}</p>
            <p className="text-xs truncate" style={{ color: 'var(--profile-subrole)' }}>{user?.email}</p>
          </div>
          
          <Link
            href="/profile"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 px-4 py-2 text-sm font-medium transition-all duration-150 cursor-pointer"
            style={{ color: 'var(--dropdown-text)' }}
            onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => { (e.currentTarget as HTMLAnchorElement).style.color = '#22d3ee'; (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(34,211,238,0.06)' }}
            onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => { (e.currentTarget as HTMLAnchorElement).style.color = 'var(--dropdown-text)'; (e.currentTarget as HTMLAnchorElement).style.background = '' }}
          >
            <User className="w-4 h-4" />
            My Profile
          </Link>
          
          <Link
            href="/settings"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 px-4 py-2 text-sm font-medium transition-all duration-150 cursor-pointer"
            style={{ color: 'var(--dropdown-text)' }}
            onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => { (e.currentTarget as HTMLAnchorElement).style.color = '#22d3ee'; (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(34,211,238,0.06)' }}
            onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => { (e.currentTarget as HTMLAnchorElement).style.color = 'var(--dropdown-text)'; (e.currentTarget as HTMLAnchorElement).style.background = '' }}
          >
            <Settings className="w-4 h-4" />
            Settings
          </Link>
          
          <div className="px-4 py-2 flex items-center justify-between text-sm font-medium" style={{ color: 'var(--dropdown-text)' }}>
            <div className="flex items-center gap-3">
              {mounted && theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              Dark Mode
            </div>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              style={{ background: theme === 'dark' ? 'rgba(34,211,238,0.5)' : 'var(--dropdown-toggle-off)' }}
              role="switch"
              aria-checked={theme === 'dark'}
              aria-label="Toggle dark mode"
            >
               <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${theme === 'dark' ? 'translate-x-2' : '-translate-x-2'}`} />
            </button>
          </div>

          <div className="my-1 mx-3" style={{ height: '1px', background: 'var(--dropdown-separator)' }} />
          
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium transition-all duration-150 text-left cursor-pointer"
            style={{ color: 'rgba(248,113,113,0.8)' }}
            onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,68,68,0.08)'; (e.currentTarget as HTMLButtonElement).style.color = '#f87171' }}
            onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => { (e.currentTarget as HTMLButtonElement).style.background = ''; (e.currentTarget as HTMLButtonElement).style.color = 'rgba(248,113,113,0.8)' }}
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  )
}
