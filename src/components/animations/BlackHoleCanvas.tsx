'use client'

import { useEffect, useRef, useCallback } from 'react'

/**
 * BlackHoleCanvas — 2D Canvas animated black hole with accretion disk.
 *
 * Originally the landing page hero background, now used as a subtle
 * animated backdrop for the post-login dashboard/admin shell.
 *
 * Features:
 *   - Deep space star field (208 stars, 8 brighter)
 *   - Outer nebula haze
 *   - Counter-rotating accretion disk with hot spots
 *   - Photon-sphere lensing glow ring
 *   - Event horizon
 *   - Gravitational lens streaks
 *   - Vertical atmospheric light beam
 *
 * Respects prefers-reduced-motion.
 */

interface Star {
  x: number
  y: number
  r: number
  opacity: number
  bright?: boolean
}

export function BlackHoleCanvas({ opacity = 0.55 }: { opacity?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)
  const timeRef = useRef<number>(0)
  const starsRef = useRef<Star[]>([])

  const resize = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
  }, [])

  const buildStars = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = canvas.width
    const h = canvas.height
    const arr: Star[] = []
    for (let i = 0; i < 200; i++) {
      arr.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.3 + Math.random() * 0.9,
        opacity: 0.4 + Math.random() * 0.6,
      })
    }
    for (let i = 0; i < 8; i++) {
      arr.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 1.0,
        opacity: 0.85 + Math.random() * 0.15,
        bright: true,
      })
    }
    starsRef.current = arr
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const c = ctx

    const w = canvas.width
    const h = canvas.height
    const cx = w / 2
    const cy = h / 2
    timeRef.current += 0.003

    // 1 — Deep space background
    ctx.fillStyle = '#000005'
    ctx.fillRect(0, 0, w, h)

    // Stars
    for (const s of starsRef.current) {
      ctx.save()
      ctx.globalAlpha = s.opacity
      if (s.bright) {
        ctx.shadowBlur = 6
        ctx.shadowColor = 'white'
      }
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.restore()
    }

    // 2 — Outer nebula haze
    const nebula = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 0.35)
    nebula.addColorStop(0, 'rgba(30,80,180,0.08)')
    nebula.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = nebula
    ctx.fillRect(0, 0, w, h)

    const t = timeRef.current
    const innerR = w * 0.12
    const outerR = w * 0.32

    // 3 — Accretion disk (two counter-rotating layers)
    function drawDisk(rotation: number, alpha: number) {
      c.save()
      c.translate(cx, cy)
      c.rotate(rotation)
      c.scale(1, 0.3)

      const diskGrad = c.createRadialGradient(0, 0, innerR, 0, 0, outerR)
      diskGrad.addColorStop(0, `rgba(255,160,60,${0.9 * alpha})`)
      diskGrad.addColorStop(0.4, `rgba(200,100,30,${0.7 * alpha})`)
      diskGrad.addColorStop(1, `rgba(80,30,120,${0.3 * alpha})`)

      c.beginPath()
      c.arc(0, 0, outerR, 0, Math.PI * 2)
      c.arc(0, 0, innerR, 0, Math.PI * 2, true)
      c.fillStyle = diskGrad
      c.fill()

      // Hot spots on inner disk edge
      const spots = 14
      for (let i = 0; i < spots; i++) {
        const angle = (i / spots) * Math.PI * 2
        const sx = Math.cos(angle) * (innerR * 1.08)
        const sy = Math.sin(angle) * (innerR * 1.08)
        const spotR = 3 + Math.random() * 3
        const spot = c.createRadialGradient(sx, sy, 0, sx, sy, spotR)
        spot.addColorStop(0, `rgba(255,240,180,${0.8 * alpha})`)
        spot.addColorStop(1, 'rgba(255,160,60,0)')
        c.beginPath()
        c.arc(sx, sy, spotR, 0, Math.PI * 2)
        c.fillStyle = spot
        c.fill()
      }

      c.restore()
    }

    drawDisk(t, 1)
    drawDisk(t * 0.6 + Math.PI, 0.65)

    // 4 — Lensing glow ring (photon sphere)
    const lensR1 = w * 0.11
    const lensR2 = w * 0.15
    const lensGrad = ctx.createRadialGradient(cx, cy, lensR1, cx, cy, lensR2)
    lensGrad.addColorStop(0, 'rgba(255,200,100,0)')
    lensGrad.addColorStop(0.5, 'rgba(255,200,100,0.6)')
    lensGrad.addColorStop(1, 'rgba(255,200,100,0)')
    ctx.beginPath()
    ctx.arc(cx, cy, lensR2, 0, Math.PI * 2)
    ctx.fillStyle = lensGrad
    ctx.fill()

    // 5 — Event horizon (black hole mouth)
    ctx.save()
    ctx.shadowBlur = 40
    ctx.shadowColor = 'rgba(100,60,200,0.4)'
    ctx.beginPath()
    ctx.arc(cx, cy, w * 0.11, 0, Math.PI * 2)
    ctx.fillStyle = '#000000'
    ctx.fill()
    ctx.restore()

    // 6 — Gravitational lens streaks
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(t * 0.2)
    const arcCount = 25
    for (let i = 0; i < arcCount; i++) {
      const angle = (i / arcCount) * Math.PI * 2
      const arcR = w * 0.03
      const dist = w * 0.125 + (Math.random() - 0.5) * w * 0.02
      const ax = Math.cos(angle) * dist
      const ay = Math.sin(angle) * dist
      ctx.globalAlpha = 0.05 + Math.random() * 0.1
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 0.5
      ctx.beginPath()
      ctx.arc(ax, ay, arcR, angle + 0.3, angle + 0.8)
      ctx.stroke()
    }
    ctx.restore()

    // 7 — Vertical light column (atmospheric beam)
    const beamW = w * 0.04
    const beamGrad = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0)
    beamGrad.addColorStop(0, 'rgba(100,160,255,0)')
    beamGrad.addColorStop(0.5, 'rgba(100,160,255,0.15)')
    beamGrad.addColorStop(1, 'rgba(100,160,255,0)')
    ctx.fillStyle = beamGrad
    ctx.fillRect(cx - beamW, 0, beamW * 2, cy * 0.8)

    rafRef.current = requestAnimationFrame(draw)
  }, [])

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    resize()
    buildStars()

    const onResizeHandler = () => {
      resize()
      buildStars()
    }
    window.addEventListener('resize', onResizeHandler)

    rafRef.current = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', onResizeHandler)
    }
  }, [resize, buildStars, draw])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none',
        display: 'block',
        opacity,
      }}
      aria-hidden="true"
    />
  )
}
