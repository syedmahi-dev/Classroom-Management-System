'use client'

/**
 * RotatingGalaxy — Three.js 3D galaxy background for the IPE-24 landing page.
 *
 * Renders a photorealistic spiral galaxy with:
 *   - 5 spiral arms (60k particles)
 *   - Warm core bulge (18k particles)
 *   - Faint outer halo (4k particles)
 *   - Static background stars (10k particles)
 *   - Additive-blended glow sprites & nebula planes
 *
 * Colors are tuned to the project's dark-space theme (#000008 base,
 * indigo / cyan accents).
 *
 * Accessibility: skips rendering entirely when prefers-reduced-motion is set.
 * Performance:  caps pixel ratio at 1.5 and uses additive blending (no depth writes).
 */

import { useEffect, useRef, useCallback } from 'react'
import * as THREE from 'three'

// ─── Shaders ────────────────────────────────────────────────────────────────

const VERTEX = `
  attribute float aS;
  attribute vec3 aC;
  varying vec3 vC;
  void main() {
    vC = aC;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aS * (400.0 / -mv.z);
    gl_Position  = projectionMatrix * mv;
  }
`

const FRAGMENT = `
  uniform sampler2D uT;
  varying vec3 vC;
  void main() {
    vec4 t = texture2D(uT, gl_PointCoord);
    if (t.a < 0.01) discard;
    gl_FragColor = vec4(vC, t.a);
  }
`

// ─── Helpers ────────────────────────────────────────────────────────────────

function rnd() {
  return Math.random()
}

function gauss() {
  let u = 0
  let v = 0
  while (u === 0) u = rnd()
  while (v === 0) v = rnd()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function lerpColor(a: number[], b: number[], t: number) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
}

// ─── Texture generators ─────────────────────────────────────────────────────

function makeSpriteTex(size = 64) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.15, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.4)')
  g.addColorStop(0.7, 'rgba(255,255,255,0.1)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  return new THREE.CanvasTexture(c)
}

// ─── Particle system builder ────────────────────────────────────────────────

type BuildFn = (index: number) => [number, number, number, number, number, number, number]

function makeParticleSystem(count: number, buildFn: BuildFn, tex: THREE.Texture) {
  const pos = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const sizes = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    const [x, y, z, r, g, b, s] = buildFn(i)
    pos[i * 3] = x
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = z
    color[i * 3] = r
    color[i * 3 + 1] = g
    color[i * 3 + 2] = b
    sizes[i] = s
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('aC', new THREE.Float32BufferAttribute(color, 3))
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(sizes, 1))

  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: tex } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })

  return new THREE.Points(geo, mat)
}

// ─── Glow sprite ────────────────────────────────────────────────────────────

function makeGlowSprite(rgb: [number, number, number], scale: number, opacity: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},1)`)
  g.addColorStop(0.25, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.6)`)
  g.addColorStop(0.6, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.15)`)
  g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)

  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity,
      depthWrite: false,
    })
  )
  sp.scale.setScalar(scale)
  return sp
}

// ─── Nebula plane ───────────────────────────────────────────────────────────

function makeNebulaPlane(
  rgb: [number, number, number],
  ox: number,
  oz: number,
  sw: number,
  sh: number,
  opacity: number
) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},1)`)
  g.addColorStop(0.5, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.35)`)
  g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(sw, sh),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  )
  mesh.position.set(ox, 0, oz)
  return mesh
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function RotatingGalaxy() {
  const mountRef = useRef<HTMLDivElement>(null)
  const cleanupRef = useRef<(() => void) | null>(null)

  const init = useCallback(() => {
    const container = mountRef.current
    if (!container) return

    // Respect reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const W = () => container.clientWidth
    const H = () => container.clientHeight

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setClearColor(0x000008, 1)
    renderer.setSize(W(), H())
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(52, W() / H(), 0.01, 2000)
    camera.position.set(0, 3.2, 7.5)
    camera.lookAt(0, 0, 0)

    const tex = makeSpriteTex(64)

    const galaxy = new THREE.Group()
    galaxy.rotation.x = -0.26
    galaxy.rotation.z = 0.06
    scene.add(galaxy)

    // Colors tuned for the project's indigo/cyan palette
    const CORE_COL = [1.0, 0.96, 0.82]
    const MID_COL = [0.55, 0.72, 1.0] // shifted slightly toward indigo
    const TIP_COL = [0.35, 0.55, 1.0] // richer blue tips
    const ARMS = 5
    const PPA = 12_000

    // Spiral arms
    galaxy.add(
      makeParticleSystem(
        ARMS * PPA,
        (i) => {
          const arm = i % ARMS
          const t = Math.pow(rnd(), 0.55)
          const base = (arm / ARMS) * Math.PI * 2
          const sc = (rnd() - 0.5) * 0.42 * (0.2 + t * 1.6)
          const ang = base + t * 4.6 + sc
          const rad = t * 4.8
          let col =
            t < 0.25
              ? lerpColor(CORE_COL, MID_COL, t / 0.25)
              : lerpColor(MID_COL, TIP_COL, (t - 0.25) / 0.75)
          const br = 0.3 + rnd() * 0.7
          col = col.map((v) => v * br)
          const hot = rnd() < 0.007
          const size = hot
            ? 0.14 + rnd() * 0.22
            : (rnd() < 0.04 ? 0.07 + rnd() * 0.07 : 0.012 + rnd() * 0.025) * (1 + (1 - t) * 2)
          return [Math.cos(ang) * rad, (rnd() - 0.5) * 0.06, Math.sin(ang) * rad, ...col, size] as [
            number,
            number,
            number,
            number,
            number,
            number,
            number,
          ]
        },
        tex
      )
    )

    // Core bulge
    galaxy.add(
      makeParticleSystem(
        18_000,
        () => {
          const r = Math.abs(gauss()) * 0.55
          const th = rnd() * Math.PI * 2
          const ph = (rnd() - 0.5) * Math.PI
          const t = Math.min(r / 1.2, 1)
          const wc = lerpColor([1.0, 0.97, 0.88], [1.0, 0.75, 0.35], t)
          const br = 0.5 + rnd() * 0.5
          return [
            Math.cos(th) * Math.cos(ph) * r,
            Math.sin(ph) * r * 0.28,
            Math.sin(th) * Math.cos(ph) * r,
            wc[0] * br,
            wc[1] * br,
            wc[2] * br,
            0.018 + rnd() * 0.07 * Math.exp(-t * 3),
          ] as [number, number, number, number, number, number, number]
        },
        tex
      )
    )

    // Outer halo
    galaxy.add(
      makeParticleSystem(
        4_000,
        () => {
          const r = 2.5 + rnd() * 3.5
          const th = rnd() * Math.PI * 2
          const b = rnd() * 0.08
          return [
            Math.cos(th) * r,
            (rnd() - 0.5) * 0.15,
            Math.sin(th) * r,
            b * 0.4,
            b * 0.7,
            b,
            0.02 + rnd() * 0.03,
          ] as [number, number, number, number, number, number, number]
        },
        tex
      )
    )

    // Sky stars — sparse, crisp field (static, not in galaxy group)
    scene.add(
      makeParticleSystem(
        3_000,
        () => {
          const th = rnd() * Math.PI * 2
          const ph = Math.acos(2 * rnd() - 1)
          const r = 60 + rnd() * 140
          const b = rnd() * 0.4 + 0.2 // moderate brightness
          
          // Mostly white/silver to match the clean look
          const tint = rnd()
          const cr = tint < 0.1 ? 0.8 : 1.0
          const cg = tint < 0.1 ? 0.9 : 1.0
          const cb = tint < 0.1 ? 1.1 : 1.0
          
          return [
            r * Math.sin(ph) * Math.cos(th),
            r * Math.sin(ph) * Math.sin(th),
            r * Math.cos(ph),
            Math.min(b * cr, 1.0),
            Math.min(b * cg, 1.0),
            Math.min(b * cb, 1.0),
            0.01 + rnd() * 0.02, // smaller, sharper dots
          ] as [number, number, number, number, number, number, number]
        },
        tex
      )
    )

    // Bright sky stars — sparse, crisp highlights
    scene.add(
      makeParticleSystem(
        120,
        () => {
          const th = rnd() * Math.PI * 2
          const ph = Math.acos(2 * rnd() - 1)
          const r = 50 + rnd() * 100
          const b = 0.7 + rnd() * 0.3 // very bright
          
          // Mostly pure white
          const tint = rnd()
          const cr = tint < 0.15 ? 0.9 : 1.0
          const cg = tint < 0.15 ? 0.95 : 1.0
          const cb = tint < 0.15 ? 1.1 : 1.0
          
          return [
            r * Math.sin(ph) * Math.cos(th),
            r * Math.sin(ph) * Math.sin(th),
            r * Math.cos(ph),
            Math.min(b * cr, 1.0),
            Math.min(b * cg, 1.0),
            Math.min(b * cb, 1.0),
            0.04 + rnd() * 0.06, // crisp small bright points
          ] as [number, number, number, number, number, number, number]
        },
        tex
      )
    )

    // Core glow sprites
    galaxy.add(makeGlowSprite([255, 240, 170], 5.5, 0.7))
    galaxy.add(makeGlowSprite([255, 210, 100], 2.2, 0.85))
    galaxy.add(makeGlowSprite([255, 250, 230], 0.55, 1.0))

    // Nebula glow planes — tinted toward indigo/blue to match project accents
    galaxy.add(makeNebulaPlane([30, 60, 180], -1.8, 0.5, 7.0, 3.0, 0.06))
    galaxy.add(makeNebulaPlane([20, 50, 160], 2.2, -0.8, 5.0, 2.5, 0.05))
    galaxy.add(makeNebulaPlane([10, 40, 140], -0.5, 1.8, 4.5, 2.0, 0.04))
    galaxy.add(makeNebulaPlane([50, 25, 15], 0.2, -0.3, 3.5, 2.0, 0.03))

    let rafId: number
    const clock = new THREE.Clock()

    function animate() {
      rafId = requestAnimationFrame(animate)
      galaxy.rotation.y = clock.getElapsedTime() * ((Math.PI * 2) / 45) // 45s per revolution
      renderer.render(scene, camera)
    }
    animate()

    function onResize() {
      renderer.setSize(W(), H())
      camera.aspect = W() / H()
      camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', onResize)

    // Store cleanup
    cleanupRef.current = () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  useEffect(() => {
    init()
    return () => {
      cleanupRef.current?.()
    }
  }, [init])

  return (
    <div
      ref={mountRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
      aria-hidden="true"
    />
  )
}
