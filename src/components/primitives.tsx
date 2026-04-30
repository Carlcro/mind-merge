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

// Cartoon brain hemispheres, drawn to match public/cartoon-brain.png.
// Each path traces the outer perimeter clockwise from top-of-seam to
// bottom-of-seam. The seam (x=50) is the meeting line between halves; the
// silhouette is intentionally chubby and rolling — small subtle bumps along
// the top, one big main side bulge, and a softer, slightly-narrower bottom.
const LEFT_PATH =
  'M50 4 ' +
  'C49 0 42 0 38 4 ' +       // 1. subtle top bump near seam
  'C32 -1 24 -1 20 6 ' +     // 2. subtle top bump (further out)
  'C12 0 0 14 4 26 ' +       // 3. smooth transition to top-left corner
  'C-10 32 -10 56 2 62 ' +   // 4. main left-side bulge (widest)
  'C-4 74 6 90 16 92 ' +     // 5. lower-side + bottom-corner lobe
  'C22 102 42 104 50 100 ' + // 6. bottom (corner + near-seam combined)
  'Z'
const RIGHT_PATH =
  'M50 4 ' +
  'C51 0 58 0 62 4 ' +
  'C68 -1 76 -1 80 6 ' +
  'C88 0 100 14 96 26 ' +
  'C110 32 110 56 98 62 ' +
  'C104 74 94 90 84 92 ' +
  'C78 102 58 104 50 100 ' +
  'Z'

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

  // Internal folds: small "(" curls tucked safely inside the half so the
  // ink never crosses the outline. Outer four open toward the seam; the
  // two near-seam pair opens outward. All leftmost extents stay >= 4 to
  // avoid clipping into the side-bulge or the y≈70 neck pinch.
  const leftFolds = (
    <g
      stroke="var(--navy-900)"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      opacity="0.78"
    >
      <path d="M22 14 C14 16 14 24 22 26" />
      <path d="M14 32 C4 35 4 44 14 46" />
      <path d="M14 50 C4 53 4 60 14 62" />
      <path d="M18 70 C10 72 10 80 18 82" />
      <path d="M38 24 C44 26 44 32 38 34" />
      <path d="M40 50 C46 52 46 58 40 60" />
    </g>
  )
  const rightFolds = (
    <g
      stroke="var(--navy-900)"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      opacity="0.78"
    >
      <path d="M78 14 C86 16 86 24 78 26" />
      <path d="M86 32 C96 35 96 44 86 46" />
      <path d="M86 50 C96 53 96 60 86 62" />
      <path d="M82 70 C90 72 90 80 82 82" />
      <path d="M62 24 C56 26 56 32 62 34" />
      <path d="M60 50 C54 52 54 58 60 60" />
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
            fill="var(--lilac-400)"
            stroke="var(--navy-900)"
            strokeWidth="3.2"
            strokeLinejoin="round"
            strokeLinecap="round"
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
            fill="var(--pink-400)"
            stroke="var(--navy-900)"
            strokeWidth="3.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {rightFolds}
          {grooveOpacity > 0 && (
            <path
              d="M50 5 C49 22 51 42 50 60 C49 78 51 90 50 100"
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
