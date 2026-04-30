import { useEffect, useMemo, useRef, useState } from 'react'
import { Halves, Word } from '../../components/primitives'

type Round = {
  id: string
  roundNumber: number
  player1Word?: string | null
  player2Word?: string | null
  player1Submitted: boolean
  player2Submitted: boolean
  completedAt?: number | null
}

type Game = {
  id: string
  status: string
  winningWord?: string | null
  player1: { id: string; displayName: string }
  player2: { id: string; displayName: string }
}

// ─── Choreography ───────────────────────────────────────────────────────
// Master timeline (ms from mount):
//   0 .. 450    REVEAL — both player words slide in, brains held apart
// 450 .. 850    ANTICIPATION — drift toward center, subtle vibration
// 850 .. 1130   SLAM — easeOutBack snap together, overshoot
//   IMPACT @ 1130 — confetti, rays, camera shake fire
// 1130 .. 1900  BURST + WORD WRITE — rays expand, winning word writes itself
// 1900 .. ∞     SETTLE — calm aurora pulse, idle confetti drift

const REVEAL_END = 450
const ANTICIPATION_END = 850
const SLAM_END = 1130
const IMPACT = 1130
const WORD_FADE_START = 1280
const WORD_FADE_END = 1900
const SETTLE = 2100

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const easeOutBack = (t: number) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const m = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduce(m.matches)
    update()
    m.addEventListener?.('change', update)
    return () => m.removeEventListener?.('change', update)
  }, [])
  return reduce
}

export function WinCelebration({
  game,
  history,
}: {
  game: Game
  history: Round[]
}) {
  const reduceMotion = usePrefersReducedMotion()
  const [t, setT] = useState(0)
  const startRef = useRef<number | null>(null)
  const finalRound = history[history.length - 1] ?? null
  const word1 = (finalRound?.player1Word ?? game.winningWord ?? '').toLowerCase()
  const word2 = (finalRound?.player2Word ?? game.winningWord ?? '').toLowerCase()
  const winning = (game.winningWord ?? word1).toLowerCase()
  const playerNames = useMemo(
    () => ({
      one: game.player1.displayName.toLowerCase(),
      two: game.player2.displayName.toLowerCase(),
    }),
    [game.player1.displayName, game.player2.displayName],
  )

  useEffect(() => {
    if (reduceMotion) {
      setT(SETTLE + 200)
      return
    }
    let raf = 0
    const tick = (now: number) => {
      if (startRef.current == null) startRef.current = now
      setT(now - startRef.current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduceMotion])

  // Brain-merge progress (0 apart .. 1 merged)
  let progress: number
  if (t < REVEAL_END) progress = 0
  else if (t < ANTICIPATION_END) {
    // Drift from 0 to 0.22 with mild ease-in
    const local = (t - REVEAL_END) / (ANTICIPATION_END - REVEAL_END)
    progress = 0.22 * easeOutCubic(local)
  } else if (t < SLAM_END) {
    // Snap from 0.22 -> 1 with overshoot via easeOutBack
    const local = (t - ANTICIPATION_END) / (SLAM_END - ANTICIPATION_END)
    progress = 0.22 + (1 - 0.22) * easeOutBack(local)
  } else {
    progress = 1
  }
  // Halves clamps progress, so overshoot won't translate brains past each
  // other. We add the visual punch with a wrapper scale instead.
  progress = clamp(progress, 0, 1)

  // Anticipation jitter (subtle high-freq shake during 600..850)
  const inAntiLate = t >= 600 && t < ANTICIPATION_END
  const jitterX = inAntiLate
    ? Math.sin((t - 600) * 0.08) * 1.2 + Math.sin((t - 600) * 0.21) * 0.6
    : 0
  const jitterY = inAntiLate
    ? Math.cos((t - 600) * 0.11) * 0.7
    : 0

  // Wrapper impact pulse: at slam end the halves "punch", scale briefly
  let impactScale = 1
  if (t >= IMPACT && t < IMPACT + 220) {
    const k = (t - IMPACT) / 220
    impactScale = 1 + 0.08 * Math.sin(k * Math.PI) // up then back
  }

  // Word words (left/right) opacity & position
  const revealK = clamp(t / REVEAL_END)
  const wordsOpacity = easeOutCubic(revealK)
  // Words drift toward center during anticipation, vanish at slam
  let wordsCenterPull = 0
  if (t >= REVEAL_END && t < SLAM_END) {
    wordsCenterPull = clamp((t - REVEAL_END) / (SLAM_END - REVEAL_END))
  } else if (t >= SLAM_END) {
    wordsCenterPull = 1
  }
  const wordsFade = t < SLAM_END ? 1 : clamp(1 - (t - SLAM_END) / 160)

  // Camera shake on the inner stage at impact
  const shakeActive = !reduceMotion && t >= IMPACT && t < IMPACT + 360
  const shakeKey = useMemo(() => Date.now(), []) // for animation restart

  // Burst opacity / scale
  const burstK = clamp((t - IMPACT) / 540)
  const burstOpacity = t < IMPACT ? 0 : t < IMPACT + 540 ? 1 - burstK * 0.6 : 0.4 - clamp((t - (IMPACT + 540)) / 800) * 0.4
  const burstScale = t < IMPACT ? 0 : 0.2 + easeOutCubic(burstK) * 1.4

  // Aurora bloom: swelling pulse beneath the brain
  const auroraK = clamp((t - IMPACT) / 800)
  const auroraOpacity = t < IMPACT ? 0 : 0.55 + Math.sin(auroraK * Math.PI) * 0.25

  // Word reveal
  const wordRevealK = clamp((t - WORD_FADE_START) / (WORD_FADE_END - WORD_FADE_START))

  return (
    <div className="win-stage">
      <CameraShake active={shakeActive} keyId={shakeKey}>
        <div className="win-aurora" style={{ opacity: auroraOpacity }} />

        <div className="win-hero">
          <div className="win-collision-row">
            <SideWord
              side="left"
              name={playerNames.one}
              word={word1}
              opacity={wordsOpacity * wordsFade}
              revealK={revealK}
              centerPull={wordsCenterPull}
            />
            <div
              className="win-orbit"
              style={{
                transform: `translate3d(${jitterX}px, ${jitterY}px, 0) scale(${impactScale})`,
              }}
            >
              <RadialBurst opacity={burstOpacity} scale={burstScale} />
              <Halves size={150} progress={progress} />
            </div>
            <SideWord
              side="right"
              name={playerNames.two}
              word={word2}
              opacity={wordsOpacity * wordsFade}
              revealK={revealK}
              centerPull={wordsCenterPull}
            />
          </div>

          <div className="win-headline">
            <div className="win-eyebrow" style={{ opacity: wordRevealK }}>
              you merged!
            </div>
            <div className="win-word-wrap">
              <WordReveal word={winning} progress={wordRevealK} />
            </div>
          </div>

          <div
            className="win-meta"
            style={{ opacity: clamp(wordRevealK * 1.2) }}
          >
            <span>
              {history.length} {history.length === 1 ? 'round' : 'rounds'}
            </span>
            <span>·</span>
            <span>
              {playerNames.one} & {playerNames.two}
            </span>
          </div>
        </div>
      </CameraShake>

      <Confetti
        triggerAt={IMPACT}
        nowMs={t}
        reduceMotion={reduceMotion}
      />
    </div>
  )
}

// ─── Side word (one player, left or right of brain) ─────────────────────
// During reveal: slides in from beyond the row.
// Anticipation: subtle pull toward the brain.
// Slam: collapses inward, fading into the impact.
function SideWord({
  side,
  name,
  word,
  opacity,
  revealK,
  centerPull,
}: {
  side: 'left' | 'right'
  name: string
  word: string
  opacity: number
  revealK: number
  centerPull: number
}) {
  if (opacity <= 0.01) return null
  const dir = side === 'left' ? -1 : 1
  // Reveal: slide in from off-row (60px outside) → resting position.
  // Slam: nudge toward brain center as the halves race together.
  const slideIn = (1 - revealK) * 60 * dir
  const slamPull = centerPull * 18 * -dir
  const tx = slideIn + slamPull
  const tilt = dir * (1 - centerPull) * -2
  const scale = 0.96 + centerPull * 0.22
  const color = side === 'left' ? 'var(--lilac-300)' : 'var(--pink-300)'

  return (
    <div
      className={`win-side-word win-side-word-${side}`}
      style={{
        opacity,
        transform: `translate3d(${tx}px, 0, 0) rotate(${tilt}deg) scale(${scale})`,
      }}
    >
      <div className="eyebrow">{name}</div>
      <Word size={28} color={color}>
        {word}
      </Word>
    </div>
  )
}

// ─── Radial burst at the impact moment ──────────────────────────────────
// 12 rays radiating outward, plus two expanding rings. Rendered as an SVG
// overlay positioned over the brain's center.
function RadialBurst({ opacity, scale }: { opacity: number; scale: number }) {
  if (opacity <= 0.01) return null
  const rays = Array.from({ length: 12 })
  return (
    <div
      className="win-burst"
      style={{ opacity, transform: `translate(-50%,-50%) scale(${scale})` }}
      aria-hidden
    >
      <svg width="360" height="360" viewBox="-180 -180 360 360">
        <defs>
          <radialGradient id="burstCore" cx="0" cy="0" r="0.5">
            <stop offset="0%" stopColor="var(--pink-300)" stopOpacity="0.85" />
            <stop offset="60%" stopColor="var(--pink-400)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--pink-400)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="0" cy="0" r="80" fill="url(#burstCore)" />
        <circle
          cx="0"
          cy="0"
          r="120"
          fill="none"
          stroke="var(--pink-400)"
          strokeWidth="2.5"
          opacity="0.6"
        />
        <circle
          cx="0"
          cy="0"
          r="160"
          fill="none"
          stroke="var(--lilac-400)"
          strokeWidth="1.8"
          opacity="0.45"
        />
        {rays.map((_, i) => {
          const angle = (i / 12) * 360
          const len = 165
          const inner = 62
          const isPink = i % 2 === 0
          return (
            <line
              key={i}
              x1={0}
              y1={0}
              x2={0}
              y2={-len}
              stroke={isPink ? 'var(--pink-300)' : 'var(--lilac-300)'}
              strokeWidth={i % 2 === 0 ? 3 : 2}
              strokeLinecap="round"
              transform={`rotate(${angle}) translate(0 -${inner})`}
              opacity={0.85}
            />
          )
        })}
        {rays.map((_, i) => {
          const angle = (i / 12) * 360 + 15
          return (
            <circle
              key={`d-${i}`}
              cx={0}
              cy={-130}
              r={3.2}
              fill="var(--pink-300)"
              transform={`rotate(${angle})`}
              opacity={0.85}
            />
          )
        })}
      </svg>
    </div>
  )
}

// ─── Word reveal: hand-written winning word with stroke fade-in ─────────
function WordReveal({ word, progress }: { word: string; progress: number }) {
  if (progress <= 0) return null
  const letters = Array.from(word)
  return (
    <div className="win-word">
      {letters.map((ch, i) => {
        // Each letter becomes visible in sequence
        const lk = clamp((progress - i / (letters.length * 1.4)) * 2.2)
        const op = lk
        const dy = (1 - lk) * 18
        const rot = (1 - lk) * 4 * (i % 2 === 0 ? -1 : 1)
        const scale = 0.7 + lk * 0.3
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: op,
              transform: `translate3d(0, ${dy}px, 0) rotate(${rot}deg) scale(${scale})`,
              transformOrigin: 'center bottom',
              willChange: 'transform, opacity',
            }}
          >
            {ch === ' ' ? ' ' : ch}
          </span>
        )
      })}
    </div>
  )
}

// ─── Camera shake wrapper ───────────────────────────────────────────────
function CameraShake({
  active,
  keyId,
  children,
}: {
  active: boolean
  keyId: number
  children: React.ReactNode
}) {
  return (
    <div
      key={active ? `shake-${keyId}` : 'still'}
      className={active ? 'win-shake' : ''}
      style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}
    >
      {children}
    </div>
  )
}

// ─── Confetti: canvas-based particle field ──────────────────────────────
// Spawns ~120 paper bits at the impact moment, plus a slow drift of 6 idle
// bits during the steady state so the celebration keeps breathing.
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vr: number
  size: number
  color: string
  shape: 'rect' | 'tri' | 'circ'
  life: number
  born: number
}

function Confetti({
  triggerAt,
  nowMs,
  reduceMotion,
}: {
  triggerAt: number
  nowMs: number
  reduceMotion: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const partsRef = useRef<Particle[]>([])
  const burstFiredRef = useRef(false)
  const lastIdleRef = useRef(0)
  const rafRef = useRef(0)

  useEffect(() => {
    if (reduceMotion) return
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let lastFrame = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(40, now - lastFrame) / 1000
      lastFrame = now

      const w = window.innerWidth
      const h = window.innerHeight
      ctx.clearRect(0, 0, w, h)

      // Apply gravity + drag, draw, prune
      const next: Particle[] = []
      for (const p of partsRef.current) {
        p.vy += 520 * dt // gravity
        p.vx *= 0.985
        p.vy *= 0.992
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rot += p.vr * dt
        const age = (now - p.born) / 1000
        if (age > p.life || p.y > h + 40) continue
        const fade = age > p.life - 0.6 ? Math.max(0, (p.life - age) / 0.6) : 1
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.globalAlpha = fade
        ctx.fillStyle = p.color
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        } else if (p.shape === 'tri') {
          ctx.beginPath()
          ctx.moveTo(0, -p.size / 1.5)
          ctx.lineTo(p.size / 1.5, p.size / 2)
          ctx.lineTo(-p.size / 1.5, p.size / 2)
          ctx.closePath()
          ctx.fill()
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
        next.push(p)
      }
      partsRef.current = next

      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', resize)
    }
  }, [reduceMotion])

  // Trigger burst at the impact moment, idle drift after settle
  useEffect(() => {
    if (reduceMotion) return
    if (!burstFiredRef.current && nowMs >= triggerAt) {
      burstFiredRef.current = true
      // Fire burst by directly invoking spawn through a closure stored on partsRef
      // We trigger it in a microtask by setting a flag the rAF loop reads.
      const ox = window.innerWidth / 2
      const oy = window.innerHeight * 0.36
      const COLORS = [
        '#f8d6db',
        '#f1c5cb',
        '#ea9da7',
        '#d6d5ec',
        '#b9b8e0',
        '#faf6f1',
      ]
      const SHAPES: Particle['shape'][] = ['rect', 'rect', 'tri', 'circ']
      const t = performance.now()
      const N = 130
      for (let i = 0; i < N; i++) {
        const angle = (i / N) * Math.PI * 2 + Math.random() * 0.4
        const speed = 300 + Math.random() * 420
        const upBias = -60 - Math.random() * 140
        partsRef.current.push({
          x: ox,
          y: oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + upBias,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 14,
          size: 6 + Math.random() * 9,
          color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
          shape: SHAPES[Math.floor(Math.random() * SHAPES.length)]!,
          life: 2.6 + Math.random() * 1.6,
          born: t,
        })
      }
    }
    if (nowMs > SETTLE && nowMs - lastIdleRef.current > 950) {
      lastIdleRef.current = nowMs
      const COLORS = [
        '#f8d6db',
        '#f1c5cb',
        '#ea9da7',
        '#d6d5ec',
        '#b9b8e0',
        '#faf6f1',
      ]
      const SHAPES: Particle['shape'][] = ['rect', 'rect', 'tri', 'circ']
      const x = window.innerWidth * (0.15 + Math.random() * 0.7)
      partsRef.current.push({
        x,
        y: -20,
        vx: (Math.random() - 0.5) * 40,
        vy: 30 + Math.random() * 30,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 4,
        size: 5 + Math.random() * 6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
        shape: SHAPES[Math.floor(Math.random() * SHAPES.length)]!,
        life: 5 + Math.random() * 2,
        born: performance.now(),
      })
    }
  }, [nowMs, triggerAt, reduceMotion])

  return <canvas ref={ref} className="win-confetti" aria-hidden />
}
