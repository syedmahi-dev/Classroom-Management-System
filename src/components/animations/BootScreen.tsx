'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useAppSettings } from '@/components/providers/AppSettingsProvider'

// ── Line definitions ─────────────────────────────────────────────────────────
// Each line has a progress threshold (0.0 → 1.0).
// Lines appear as real loading progress crosses their threshold.
// Typing speed adapts to how fast progress is moving.

interface LineData {
  text: string
  at: number
  final?: boolean
}

const getLines = (shortName: string): LineData[] => [
  { text: `> Initializing ${shortName} Portal...`, at: 0.00 },
  { text: '> Establishing secure connection...', at: 0.12 },
  { text: '> Authenticating credentials......',  at: 0.24 },
  { text: '> Loading user profile............',  at: 0.36 },
  { text: '> Fetching datasets...',              at: 0.48 },
  { text: '  [██████████████████████] 100%',    at: 0.58 },
  { text: '> Syncing modules................ ✓', at: 0.68 },
  { text: '> Running diagnostics............ ✓', at: 0.80 },
  { text: '> All systems nominal.',              at: 0.90 },
  { text: '',                                    at: 0.95 },
  { text: '> Ready.',                            at: 1.00, final: true },
]

// ── Progress hook ────────────────────────────────────────────────────────────
// Smoothly drives progress 0→1, tied to real loading.
// - Before ready: creeps 0→0.88 using a natural easing curve
// - On ready:     accelerates remaining distance to 1.0
function useProgress(isReady: boolean, estimatedMs: number = 8000): number {
  const [progress, setProgress] = useState(0)
  const startRef = useRef(Date.now())
  const readyRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const progRef = useRef(0)

  const tick = useCallback(() => {
    const elapsed = Date.now() - startRef.current

    if (!readyRef.current) {
      // Ease-out curve: slow approach to 0.88, never quite reaches it
      const t = Math.min(elapsed / estimatedMs, 1)
      const eased = 1 - Math.pow(1 - t, 2.4)
      const next = Math.min(eased * 0.88, 0.88)
      progRef.current = next
      setProgress(next)
      rafRef.current = requestAnimationFrame(tick)
    } else {
      // Ready fired — race to 1.0
      const remaining = 1 - progRef.current
      const step = remaining * 0.08
      const next = progRef.current + Math.max(step, 0.004)
      if (next >= 1) {
        progRef.current = 1
        setProgress(1)
      } else {
        progRef.current = next
        setProgress(next)
        rafRef.current = requestAnimationFrame(tick)
      }
    }
  }, [estimatedMs])

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [tick])

  useEffect(() => {
    if (isReady) readyRef.current = true
  }, [isReady])

  return progress
}

// ── Adaptive typewriter ───────────────────────────────────────────────────────
// Types text within a time budget that shrinks/grows with real progress speed.
function useAdaptiveTypewriter(text: string, active: boolean, budgetMs: number): string {
  const [displayed, setDisplayed] = useState('')
  const ivRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!active || !text) {
      if (!text) setDisplayed('')
      return
    }
    setDisplayed('')
    if (ivRef.current) clearInterval(ivRef.current)
    let i = 0
    const charDelay = Math.max(8, Math.min(budgetMs / text.length, 120))
    ivRef.current = setInterval(() => {
      i++
      setDisplayed(text.slice(0, i))
      if (i >= text.length && ivRef.current) clearInterval(ivRef.current)
    }, charDelay)
    return () => {
      if (ivRef.current) clearInterval(ivRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, budgetMs])

  return displayed
}

// ── Single line component ─────────────────────────────────────────────────────
interface LineProps {
  lineData: LineData
  nextAt: number | undefined
  progress: number
  totalEstimatedMs: number
}

function Line({ lineData, nextAt, progress, totalEstimatedMs }: LineProps) {
  const active = progress >= lineData.at

  const windowFraction = (nextAt ?? lineData.at + 0.1) - lineData.at
  const budgetMs = Math.max(200, Math.min(windowFraction * totalEstimatedMs, 3000))

  const displayed = useAdaptiveTypewriter(lineData.text, active, budgetMs)

  const isFinal = lineData.final
  const isCheck = displayed.includes('✓')

  if (lineData.text === '') return active ? <div style={{ height: '1.2rem' }} /> : null
  if (!active) return null

  return (
    <div
      style={{
        fontFamily: "var(--font-jetbrains-mono, 'JetBrains Mono', monospace)",
        fontSize: 'clamp(12px, 2vw, 14px)',
        lineHeight: '2',
        color: isFinal ? '#00ff9f' : isCheck ? '#00e5ff' : '#c8d8e8',
        textShadow: isFinal ? '0 0 12px #00ff9f88' : isCheck ? '0 0 8px #00e5ff66' : 'none',
        letterSpacing: '0.03em',
        minHeight: '2rem',
        fontWeight: isFinal ? 700 : 400,
        animation: 'boot-fadeIn 0.15s ease',
      }}
    >
      {displayed}
      {active && displayed.length < lineData.text.length && (
        <span
          style={{
            display: 'inline-block',
            width: '9px',
            height: '1.1em',
            background: '#00e5ff',
            marginLeft: '2px',
            verticalAlign: 'text-bottom',
            animation: 'boot-blink 0.7s step-end infinite',
          }}
        />
      )}
    </div>
  )
}

// ── Corner bracket positions ──────────────────────────────────────────────────
const CORNERS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const

function getCornerStyle(pos: (typeof CORNERS)[number]): React.CSSProperties {
  return {
    position: 'absolute',
    width: 40,
    height: 40,
    zIndex: 2,
    borderTop: pos.includes('top') ? '1px solid #00e5ff44' : 'none',
    borderBottom: pos.includes('bottom') ? '1px solid #00e5ff44' : 'none',
    borderLeft: pos.includes('Left') ? '1px solid #00e5ff44' : 'none',
    borderRight: pos.includes('Right') ? '1px solid #00e5ff44' : 'none',
    top: pos.includes('top') ? '1.5rem' : 'auto',
    bottom: pos.includes('bottom') ? '1.5rem' : 'auto',
    left: pos.includes('Left') ? '1.5rem' : 'auto',
    right: pos.includes('Right') ? '1.5rem' : 'auto',
  }
}

interface BootScreenProps {
  isReady?: boolean
  onEnter?: () => void
  estimatedMs?: number
}

export default function BootScreen({
  isReady = false,
  onEnter,
  estimatedMs = 8000,
}: BootScreenProps) {
  const progress = useProgress(isReady, estimatedMs)
  const [dismissed, setDismissed] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const { shortName } = useAppSettings()
  const lines = getLines(shortName)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  })

  // Auto-dismiss after progress completes — short delay lets "> Ready." type out
  useEffect(() => {
    if (progress >= 1 && !dismissed) {
      const timer = setTimeout(() => {
        setDismissed(true)
        onEnter?.()
      }, 800)
      return () => clearTimeout(timer)
    }
  }, [progress, dismissed, onEnter])

  const [year, setYear] = useState('')

  useEffect(() => {
    setYear(new Date().getFullYear().toString())
  }, [])

  if (dismissed) return null

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: '#060d15',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        position: 'relative',
        overflow: 'hidden',
      }}
      role="status"
      aria-label={`Loading ${shortName} Portal`}
    >
      {/* Scanline overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 1,
          backgroundImage:
            'repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,229,255,0.015) 2px,rgba(0,229,255,0.015) 4px)',
        }}
      />

      {/* Corner brackets */}
      {CORNERS.map((pos) => (
        <div key={pos} style={getCornerStyle(pos)} />
      ))}

      <div style={{ position: 'relative', zIndex: 2, width: '100%', maxWidth: 640 }}>
        {/* Title bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#0a1a28',
            border: '1px solid #00e5ff22',
            borderBottom: 'none',
            borderRadius: '6px 6px 0 0',
            padding: '10px 16px',
          }}
        >
          {['#ff5f57', '#ffbd2e', '#28c840'].map((c, i) => (
            <div
              key={i}
              style={{ width: 12, height: 12, borderRadius: '50%', background: c, opacity: 0.7 }}
            />
          ))}
          <span
            style={{
              marginLeft: 'auto',
              fontFamily: "var(--font-jetbrains-mono, 'JetBrains Mono', monospace)",
              fontSize: 11,
              color: '#4a6a84',
              letterSpacing: '0.1em',
            }}
          >
            {`${shortName.toUpperCase()} // SYSTEM BOOT`}
          </span>
        </div>

        {/* Terminal body */}
        <div
          style={{
            background: '#07111c',
            border: '1px solid #00e5ff22',
            borderRadius: '0 0 6px 6px',
            padding: '1.8rem 2rem',
            minHeight: 340,
            boxShadow: '0 0 60px #00e5ff0d, 0 24px 80px #00000088',
          }}
        >
          {/* Logo wordmark */}
          <div
            style={{
              fontFamily: "var(--font-jetbrains-mono, 'JetBrains Mono', monospace)",
              fontSize: 'clamp(28px, 7vw, 48px)',
              fontWeight: 700,
              color: '#1a4a6a',
              marginBottom: '1.6rem',
              lineHeight: 1.1,
              letterSpacing: '0.12em',
              userSelect: 'none',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            aria-hidden="true"
          >
            {shortName.toUpperCase()}
          </div>

          {/* Progress bar */}
          <div
            style={{
              height: 2,
              background: '#0d2035',
              borderRadius: 1,
              marginBottom: '1.4rem',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                borderRadius: 1,
                background: 'linear-gradient(90deg, #00e5ff, #00ff9f)',
                width: `${progress * 100}%`,
                transition: 'width 0.1s linear',
                boxShadow: '0 0 8px #00e5ff88',
              }}
            />
          </div>

          {/* Lines */}
          <div aria-live="polite">
            {lines.map((line, i) => (
              <Line
                key={i}
                lineData={line}
                nextAt={lines[i + 1]?.at}
                progress={progress}
                totalEstimatedMs={estimatedMs}
              />
            ))}
          </div>

          <div ref={bottomRef} />
        </div>

        {/* Footer */}
        <div
          style={{
            marginTop: '1rem',
            fontFamily: "var(--font-jetbrains-mono, 'JetBrains Mono', monospace)",
            fontSize: 10,
            color: '#1e3a54',
            letterSpacing: '0.12em',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>{Math.round(progress * 100)}%</span>
          <span>SECURE SESSION · v24.1.0 · {year}</span>
        </div>
      </div>

      {/* Keyframe animations */}
      <style>{`
        @keyframes boot-blink  { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes boot-fadeIn { from{opacity:0} to{opacity:1} }
      `}</style>
    </div>
  )
}

