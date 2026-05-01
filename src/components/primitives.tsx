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

// Single brain half — used directly by the splash intro for independent
// animation of each side, and composed twice by <Halves /> for the
// merge-progress display. The right half re-uses the same source asset as
// the left, mirrored horizontally.
//
// The seam in /left-side.png and /right-side.png sits at ~0.7 of the image
// width (with transparent padding on the seam side). Shifting the image
// inward by 0.2*width lands the seam at the box's horizontal center, so
// consumers can stack both halves at the same anchor and the seams meet.
const SEAM_SHIFT = 0.07

export function BrainHalf({
  side,
  width,
  height,
  className,
  style,
}: {
  side: 'left' | 'right'
  width: number
  height: number
  className?: string
  style?: CSSProperties
}) {
  const src = side === 'left' ? '/left-side.png' : '/right-side.png'
  const shift = width * SEAM_SHIFT
  const transform =
    side === 'left'
      ? `translateX(${-shift}px)`
      : `scaleX(-1) translateX(${-shift}px)`
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      draggable={false}
      width={width}
      height={height}
      className={className}
      style={{
        display: 'block',
        width,
        height,
        ...style,
        transform,
      }}
    />
  )
}

export function Halves({ size = 120, state, progress, label }: HalvesProps) {
  const brainW = size * 0.92
  const brainH = size * 0.95

  let t: number
  if (typeof progress === 'number') t = Math.max(0, Math.min(1, progress))
  else t = state === 'merged' ? 1 : state === 'close' ? 0.7 : 0
  const maxTx = brainW * 0.32
  // The seam in the source PNG sits at ~0.7 of image width. BrainHalf pulls
  // it inward by SEAM_SHIFT; whatever's left over (0.2 − SEAM_SHIFT) is the
  // residual gap between the seam and the slot center. At t=1 we push each
  // slot outward by that residual so the two seams meet cleanly at center
  // instead of crossing past each other.
  const seamResidual = brainW * Math.max(0, 0.19 - SEAM_SHIFT)
  const tx = maxTx * (1 - t) + seamResidual * t
  const containerW = brainW + maxTx * 2

  const slot: CSSProperties = {
    position: 'absolute',
    left: '50%',
    top: 0,
    width: brainW,
    height: brainH,
    marginLeft: -brainW / 2,
    willChange: 'transform',
  }

  return (
    <div
      style={{
        position: 'relative',
        width: containerW,
        height: brainH,
        display: 'inline-block',
      }}
    >
      <div style={{ ...slot, transform: `translate3d(${-tx}px, 0, 0)` }}>
        <BrainHalf side="left" width={brainW} height={brainH} />
      </div>
      <div style={{ ...slot, transform: `translate3d(${tx}px, 0, 0)` }}>
        <BrainHalf side="right" width={brainW} height={brainH} />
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

// ─── Avatar: emoji-or-initials chip ─────────────────────────────────────
export type AvTone = 'pink' | 'lilac' | 'cream' | 'dark'
type AvatarProps = {
  name: string
  tone?: AvTone
  size?: number
  // Optional sticker emoji. When set, the chip shows the emoji centered;
  // when omitted, falls back to initials. Single grapheme expected.
  emoji?: string | null
}
export function Avatar({ name, tone = 'dark', size = 40, emoji }: AvatarProps) {
  if (emoji) {
    return (
      <span
        className={`av ${tone}`}
        style={{
          width: size,
          height: size,
          // Emoji glyphs include built-in padding, so they look right
          // around 60% of the chip — bigger than the 0.36 we use for
          // initials.
          fontSize: size * 0.6,
          lineHeight: 1,
          letterSpacing: 0,
        }}
      >
        {emoji}
      </span>
    )
  }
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

const VALID_TONES: ReadonlySet<string> = new Set([
  'pink',
  'lilac',
  'cream',
  'dark',
])

// Build Avatar props from any user-shaped object. Honors a stored
// `avatarTone` when set (and valid), otherwise falls back to the name-hash
// so untouched users still get a stable color.
export function avatarPropsFor(u: {
  displayName: string
  emoji?: string | null
  avatarTone?: string | null
}): { name: string; tone: AvTone; emoji?: string | null } {
  const tone =
    u.avatarTone && VALID_TONES.has(u.avatarTone)
      ? (u.avatarTone as AvTone)
      : toneFromName(u.displayName)
  return { name: u.displayName, tone, emoji: u.emoji ?? undefined }
}

// The user-facing pickable set. Used by the profile page picker; kept here
// so renderers and editors agree on what's allowed.
export const PICKABLE_TONES: ReadonlyArray<AvTone> = ['pink', 'lilac', 'cream']
export const PICKABLE_EMOJIS: ReadonlyArray<string> = [
  '🦊', '🐰', '🐸', '🐻',
  '🐙', '🐳', '🦋', '🐝',
  '🐣', '🌸', '🍄', '🍓',
  '🥐', '🌙', '⭐', '🌵',
]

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
