'use client'

import { useEffect, useState, useRef } from 'react'
import { useAppSettings } from '@/components/providers/AppSettingsProvider'

/**
 * PageLoader — A lightweight, themed page-transition loading screen.
 *
 * Designed to match the terminal boot aesthetic of BootScreen
 * but much faster: a pulsing logo glyph, thin progress bar, and subtle
 * scanline overlay. Used as the Next.js loading.tsx for inner pages.
 */

// ── Animated dots for the status text ─────────────────────────────────────────
function useAnimatedDots(interval = 400): string {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setCount((c) => (c + 1) % 4), interval)
    return () => clearInterval(id)
  }, [interval])
  return '.'.repeat(count)
}

// ── Fake progress that eases toward 85% then holds ────────────────────────────
function useFakeProgress(): number {
  const [progress, setProgress] = useState(0)
  const rafRef = useRef<number | null>(null)
  const startRef = useRef(Date.now())

  useEffect(() => {
    function tick() {
      const elapsed = Date.now() - startRef.current
      const t = Math.min(elapsed / 4000, 1)
      const eased = 1 - Math.pow(1 - t, 2.2)
      setProgress(Math.min(eased * 0.85, 0.85))
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return progress
}

export default function PageLoader() {
  const dots = useAnimatedDots()
  const progress = useFakeProgress()
  const { shortName } = useAppSettings()

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#060d15',
        gap: '2rem',
      }}
      role="status"
      aria-label="Loading page"
    >
      {/* Scanline overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          backgroundImage:
            'repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,229,255,0.012) 2px,rgba(0,229,255,0.012) 4px)',
        }}
      />

      {/* Pulsing logo glyph */}
      <div
        style={{
          position: 'relative',
          width: 80,
          height: 80,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Outer ring pulse */}
        <div
          style={{
            position: 'absolute',
            inset: -8,
            borderRadius: '50%',
            border: '1px solid #00e5ff22',
            animation: 'loader-ringPulse 2s ease-in-out infinite',
          }}
        />
        {/* Inner ring */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: '1px solid #00e5ff33',
          }}
        />
        {/* Glyph text */}
        <span
          style={{
            fontFamily: "var(--font-jetbrains-mono, 'JetBrains Mono', monospace)",
            fontSize: 18,
            fontWeight: 700,
            color: '#00e5ff',
            letterSpacing: '0.08em',
            textShadow: '0 0 16px #00e5ff66, 0 0 32px #00e5ff22',
            animation: 'loader-glyphPulse 2s ease-in-out infinite',
          }}
        >
          {(shortName || 'Classroom').slice(0, 4).toUpperCase()}
        </span>
      </div>

      {/* Progress bar container */}
      <div
        style={{
          width: 200,
          maxWidth: '60vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        {/* Thin progress bar */}
        <div
          style={{
            width: '100%',
            height: 2,
            background: '#0d2035',
            borderRadius: 1,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              borderRadius: 1,
              background: 'linear-gradient(90deg, #00e5ff, #00ff9f)',
              width: `${progress * 100}%`,
              transition: 'width 0.15s linear',
              boxShadow: '0 0 6px #00e5ff88',
            }}
          />
        </div>

        {/* Status text */}
        <span
          style={{
            fontFamily: "var(--font-jetbrains-mono, 'JetBrains Mono', monospace)",
            fontSize: 11,
            color: '#4a6a84',
            letterSpacing: '0.1em',
            minWidth: 120,
            textAlign: 'center',
          }}
        >
          Loading{dots}
        </span>
      </div>

      {/* Bottom version tag */}
      <div
        style={{
          position: 'absolute',
          bottom: '1.5rem',
          fontFamily: "var(--font-jetbrains-mono, 'JetBrains Mono', monospace)",
          fontSize: 9,
          color: '#1e3a54',
          letterSpacing: '0.12em',
        }}
      >
        {(shortName || 'Classroom').toUpperCase()} PORTAL
      </div>

      <style>{`
        @keyframes loader-ringPulse {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.15); opacity: 0.8; }
        }
        @keyframes loader-glyphPulse {
          0%, 100% { opacity: 0.7; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  )
}
