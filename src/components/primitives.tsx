import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'

// ─── Halves: cartoon brain hemispheres that slide together ──────────────
// Two modes: pass `progress` (0..1) for a parent-driven smooth motion, or
// `state` ('apart'|'close'|'merged') for a static pose.
type HalvesProps = {
  size?: number
  state?: 'apart' | 'close' | 'merged'
  progress?: number
  label?: string
}

const LEFT_PATH =
  'M50 4 C46 -2 38 0 34 6 C28 -2 18 2 16 12 C6 12 0 22 6 32 C-4 36 -4 50 6 54 C-2 62 4 76 14 76 C8 86 18 98 30 94 C32 104 44 106 50 100 Z'
const RIGHT_PATH =
  'M50 4 C54 -2 62 0 66 6 C72 -2 82 2 84 12 C94 12 100 22 94 32 C104 36 104 50 94 54 C102 62 96 76 86 76 C92 86 82 98 70 94 C68 104 56 106 50 100 Z'

export function Halves({ size = 120, state, progress, label }: HalvesProps) {
  const brainW = size * 0.92
  const brainH = size * 0.95

  let t: number
  if (typeof progress === 'number') t = Math.max(0, Math.min(1, progress))
  else t = state === 'merged' ? 1 : state === 'close' ? 0.7 : 0
  const maxTx = brainW * 0.32
  const tx = maxTx * (1 - t)
  const containerW = brainW + maxTx * 2
  const grooveOpacity = Math.max(0, (t - 0.85) / 0.15) * 0.5

  const leftFolds = (
    <g
      stroke="var(--navy-900)"
      strokeWidth="1.8"
      strokeLinecap="round"
      fill="none"
      opacity="0.6"
    >
      <path d="M18 18 C24 14 32 18 30 26" />
      <path d="M10 32 C18 28 26 34 22 42" />
      <path d="M14 50 C22 46 30 52 26 60" />
      <path d="M22 70 C30 66 38 72 34 80" />
      <path d="M36 26 C42 22 46 28 42 34" />
      <path d="M38 46 C44 42 48 48 44 54" />
    </g>
  )
  const rightFolds = (
    <g
      stroke="var(--navy-900)"
      strokeWidth="1.8"
      strokeLinecap="round"
      fill="none"
      opacity="0.6"
    >
      <path d="M82 18 C76 14 68 18 70 26" />
      <path d="M90 32 C82 28 74 34 78 42" />
      <path d="M86 50 C78 46 70 52 74 60" />
      <path d="M78 70 C70 66 62 72 66 80" />
      <path d="M64 26 C58 22 54 28 58 34" />
      <path d="M62 46 C56 42 52 48 56 54" />
    </g>
  )

  return (
    <div
      style={{
        position: 'relative',
        width: containerW,
        height: brainH,
        display: 'inline-block',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          width: brainW,
          height: brainH,
          marginLeft: -brainW / 2,
          transform: `translate3d(${-tx}px, 0, 0)`,
          willChange: 'transform',
        }}
      >
        <svg
          width={brainW}
          height={brainH}
          viewBox="0 0 100 108"
          style={{ display: 'block', overflow: 'visible' }}
        >
          <path
            d={LEFT_PATH}
            fill="var(--pink-400)"
            stroke="var(--navy-900)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {leftFolds}
        </svg>
      </div>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          width: brainW,
          height: brainH,
          marginLeft: -brainW / 2,
          transform: `translate3d(${tx}px, 0, 0)`,
          willChange: 'transform',
        }}
      >
        <svg
          width={brainW}
          height={brainH}
          viewBox="0 0 100 108"
          style={{ display: 'block', overflow: 'visible' }}
        >
          <path
            d={RIGHT_PATH}
            fill="var(--lilac-400)"
            stroke="var(--navy-900)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {rightFolds}
          {grooveOpacity > 0 && (
            <path
              d="M50 6 C49 22 51 40 50 58 C49 76 51 90 50 100"
              stroke="var(--navy-900)"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
              opacity={grooveOpacity}
            />
          )}
        </svg>
      </div>
      {label && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--hand)',
            fontWeight: 400,
            fontSize: size * 0.22,
            color: 'var(--navy-900)',
          }}
        >
          {label}
        </div>
      )}
    </div>
  )
}

// rAF-driven 0..1 progress matching OnboardA timing.
// hold apart 600ms → ease to merged 1400ms → hold merged 2200ms → ease back 350ms → loop
export function useMergeProgress() {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const APART = 600
    const MERGE = 1400
    const HOLD = 2200
    const RESET = 350
    const TOTAL = APART + MERGE + HOLD + RESET
    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) % TOTAL
      let p: number
      if (t < APART) p = 0
      else if (t < APART + MERGE) p = easeInOut((t - APART) / MERGE)
      else if (t < APART + MERGE + HOLD) p = 1
      else p = 1 - easeInOut((t - APART - MERGE - HOLD) / RESET)
      setProgress(p)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return progress
}

// ─── Orb: blurred radial backdrop ───────────────────────────────────────
type OrbProps = {
  size: number
  color?: 'pink' | 'lilac' | 'cream'
  style?: CSSProperties
}
export function Orb({ size, color = 'pink', style }: OrbProps) {
  return (
    <span
      className={`aura ${color}`}
      style={{ width: size, height: size, ...style }}
    />
  )
}

// ─── BackgroundAura: localized atmospheric layer for individual screens ─
// Used sparingly now — page-level atmospherics live in <PageBackdrop /> at
// the root. This component just adds extra in-stage color for screens that
// want it (the win celebration).
export function BackgroundAura({ variant = 'home' }: { variant?: 'home' | 'game' | 'win' }) {
  if (variant === 'win') {
    return (
      <>
        <Orb size={320} color="pink" style={{ top: '10%', left: '-30%', opacity: 0.45 }} />
        <Orb size={300} color="lilac" style={{ top: '10%', right: '-30%', opacity: 0.4 }} />
      </>
    )
  }
  if (variant === 'game') {
    return (
      <>
        <Orb size={260} color="pink" style={{ top: '-20%', left: '-30%', opacity: 0.3 }} />
        <Orb size={220} color="lilac" style={{ bottom: '-10%', right: '-30%', opacity: 0.25 }} />
      </>
    )
  }
  return (
    <>
      <Orb size={280} color="pink" style={{ top: '-10%', left: '-30%', opacity: 0.35 }} />
      <Orb size={240} color="lilac" style={{ top: '8%', right: '-30%', opacity: 0.3 }} />
    </>
  )
}

// ─── PageBackdrop: viewport-wide ambient layer rendered once at root ────
// Big orbs spanning the whole viewport (visible flanking the centered stage
// on desktop) plus a giant slow-merging brain in the corner on wide screens.
export function PageBackdrop() {
  return (
    <div className="page-backdrop" aria-hidden>
      <Orb
        size={520}
        color="pink"
        style={{ top: '-12%', left: '-8%', opacity: 0.32 }}
      />
      <Orb
        size={460}
        color="lilac"
        style={{ top: '20%', right: '-12%', opacity: 0.28 }}
      />
      <Orb
        size={420}
        color="pink"
        style={{ bottom: '-15%', left: '30%', opacity: 0.22 }}
      />
      <Orb
        size={380}
        color="lilac"
        style={{ bottom: '-8%', right: '-6%', opacity: 0.24 }}
      />
      <div className="grain" />
    </div>
  )
}

// ─── Avatar: initials chip ──────────────────────────────────────────────
type AvTone = 'pink' | 'lilac' | 'cream' | 'dark'
type AvatarProps = { name: string; tone?: AvTone; size?: number }
export function Avatar({ name, tone = 'dark', size = 40 }: AvatarProps) {
  const initials = name
    .split(' ')
    .map((s) => s[0])
    .filter(Boolean)
    .join('')
    .slice(0, 2)
    .toUpperCase()
  return (
    <span
      className={`av ${tone}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  )
}

// Deterministic tone from a name so avatars stay stable across renders.
export function toneFromName(name: string): AvTone {
  const tones: AvTone[] = ['pink', 'lilac', 'cream']
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return tones[h % tones.length]!
}

// ─── Word: cartoon hand-painted text ────────────────────────────────────
type WordProps = {
  children: ReactNode
  size?: number
  color?: string
  italic?: boolean
  weight?: number
  tilt?: number
  style?: CSSProperties
}
export function Word({
  children,
  size = 28,
  color = 'var(--paper)',
  italic = true,
  weight = 400,
  tilt = 0,
  style,
}: WordProps) {
  return (
    <span
      style={{
        fontFamily: italic ? 'var(--hand)' : 'var(--serif)',
        fontWeight: italic ? 400 : weight,
        fontSize: size,
        letterSpacing: italic ? '0.01em' : '-0.01em',
        color,
        lineHeight: 1,
        display: 'inline-block',
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
        ...style,
      }}
    >
      {children}
    </span>
  )
}

// ─── BigNumber: chunky display digit ───────────────────────────────────
export function BigNumber({
  children,
  size = 120,
}: {
  children: ReactNode
  size?: number
}) {
  return (
    <span
      className="display"
      style={{ fontSize: size, lineHeight: 0.85, color: 'var(--paper)' }}
    >
      {children}
    </span>
  )
}
