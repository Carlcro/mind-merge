// Auth wall in front of the app. Three states for the unauthenticated user:
//
//   1. splash  — "two minds. one word!" with a brain-merge animation
//   2. email   — enter email, send magic code
//   3. code    — enter the six-digit code, sign in
//
// And one state for first-time signed-in users with no profile yet:
//
//   4. name    — pick a display name; we create the `users` row and link it
//                to the auth identity (`$users`)
//
// In dev mode this gate is bypassed entirely.

import { id } from '@instantdb/react'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { db } from '../../lib/instant'
import {
  BrainHalf,
  Halves,
  Orb,
} from '../../components/primitives'
import { AUTH_MODE } from './authMode'

export function SignInGate({ children }: { children: ReactNode }) {
  if (AUTH_MODE !== 'instant') return <>{children}</>
  return <InstantGate>{children}</InstantGate>
}

function InstantGate({ children }: { children: ReactNode }) {
  const { isLoading, user, error } = db.useAuth()

  // Profile lookup — we only render `children` once we know the user has a
  // linked profile. If they're signed in but profile-less (first time), show
  // the name onboarding instead.
  const { data: profileData, isLoading: profileLoading } = db.useQuery(
    user ? { $users: { $: { where: { id: user.id } }, profile: {} } } : null,
  )

  if (isLoading) return <SplashLoader />
  if (error) return <SplashError message={error.message} />
  if (!user) return <SignInFlow />
  if (profileLoading) return <SplashLoader />

  const profile = profileData?.$users?.[0]?.profile
  if (!profile) return <NameOnboarding authUserId={user.id} />

  return <>{children}</>
}

function SignInFlow() {
  const [step, setStep] = useState<'splash' | 'email' | 'code'>('splash')
  const [email, setEmail] = useState('')
  return (
    <Stage>
      {step === 'splash' && <SplashScreen onContinue={() => setStep('email')} />}
      {step === 'email' && (
        <EmailScreen
          email={email}
          setEmail={setEmail}
          onSent={() => setStep('code')}
          onBack={() => setStep('splash')}
        />
      )}
      {step === 'code' && (
        <CodeScreen
          email={email}
          onBack={() => setStep('email')}
        />
      )}
    </Stage>
  )
}

function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="stage">
      <div className="stage-content">{children}</div>
    </div>
  )
}

// ─── Splash (OnboardA) ─────────────────────────────────────────────────────
// Cinematic one-shot intro. The two brain halves fly in from opposite
// edges with spring overshoot, candidate words drift in around them and
// then collapse toward the seam, a spark flashes at the meeting point,
// and the headline / tagline / CTA rise into place. After the intro the
// composition sits still with a barely-perceptible breathing scale.
// All choreography lives in styles.css under "Splash intro" — this
// component just supplies the markup, classes, and per-word offsets.

const SPLASH_CANDIDATES: Array<{
  word: string
  side: 'lilac' | 'pink'
  sx: number
  sy: number
  rot: number
  inDelay: number
}> = [
  { word: 'moon',   side: 'lilac', sx: -118, sy: -28, rot: -8,  inDelay: 720 },
  { word: 'river',  side: 'lilac', sx: -96,  sy: 36,  rot: 4,   inDelay: 800 },
  { word: 'paper',  side: 'lilac', sx: -134, sy: 4,   rot: -3,  inDelay: 880 },
  { word: 'song',   side: 'pink',  sx: 104,  sy: -32, rot: 6,   inDelay: 760 },
  { word: 'candle', side: 'pink',  sx: 128,  sy: 14,  rot: -4,  inDelay: 840 },
  { word: 'snow',   side: 'pink',  sx: 92,   sy: 44,  rot: 9,   inDelay: 920 },
  { word: 'lock',   side: 'lilac', sx: -60,  sy: -62, rot: -10, inDelay: 1000 },
  { word: 'fire',   side: 'pink',  sx: 56,   sy: -64, rot: 8,   inDelay: 1040 },
]

function SplashScreen({ onContinue }: { onContinue: () => void }) {
  const brainW = 100
  const brainH = 108
  return (
    <>
      <Orb size={280} color="pink" style={{ top: '-10%', left: '-30%', opacity: 0.45 }} />
      <Orb size={240} color="lilac" style={{ top: '8%', right: '-30%', opacity: 0.4 }} />
      <Orb size={220} color="pink" style={{ bottom: '-12%', right: '-20%', opacity: 0.35 }} />
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'center',
          paddingTop: 18,
        }}
      >
        <div
          className="eyebrow splash-eyebrow"
          style={{ color: 'var(--lilac-300)' }}
        >
          ✦ mind merge ✦
        </div>
        <div className="splash-brain">
          <div className="splash-brain-stage">
            <div className="splash-half splash-half-left">
              <BrainHalf side="left" width={brainW} height={brainH} />
            </div>
            <div className="splash-half splash-half-right">
              <BrainHalf side="right" width={brainW} height={brainH} />
            </div>
            <span className="splash-spark" aria-hidden>
              ✦
            </span>
            {SPLASH_CANDIDATES.map((c) => (
              <span
                key={c.word}
                className={`splash-candidate ${c.side === 'pink' ? 'pink' : ''}`}
                style={
                  {
                    '--sx': `${c.sx}px`,
                    '--sy': `${c.sy}px`,
                    '--rot': `${c.rot}deg`,
                    '--in-delay': `${c.inDelay}ms`,
                  } as CSSPropertiesWithVars
                }
              >
                {c.word}
              </span>
            ))}
          </div>
        </div>
        <h1
          className="display"
          style={{ margin: '14px 0 0', color: 'var(--paper)', lineHeight: 1.05 }}
        >
          <span className="splash-headline-1" style={{ fontSize: 36 }}>
            two minds.
          </span>
          <span style={{ display: 'block', height: 8 }} />
          <span
            className="splash-headline-2 display-italic"
            style={{
              fontSize: 54,
              color: 'var(--pink-400)',
            }}
          >
            one word!
          </span>
        </h1>
        <p
          className="splash-tagline"
          style={{
            margin: '18px auto 0',
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--text-dim)',
            maxWidth: 240,
            lineHeight: 1.5,
          }}
        >
          a word game where you guess{' '}
          <em
            style={{
              fontFamily: 'var(--hand)',
              fontStyle: 'normal',
              fontSize: 17,
              color: 'var(--pink-300)',
            }}
          >
            together
          </em>{' '}
          — until you both land on the same one.
        </p>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary btn-large splash-cta"
            onClick={onContinue}
          >
            let's play
          </button>
        </div>
      </div>
    </>
  )
}

type CSSPropertiesWithVars = CSSProperties & Record<`--${string}`, string>


// Catches obvious typos (no @, no domain, leading/trailing spaces) without
// being so strict that unusual-but-valid addresses get rejected. RFC 5322
// is a black hole; this is the pragmatic web-form check.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
function looksLikeEmail(s: string) {
  return EMAIL_RE.test(s.trim())
}

// Translate raw API error strings into friendly, lowercase brand-voice
// copy. Falls back to the original message if we don't recognize it.
function friendlyAuthError(raw: string): string {
  const m = raw.toLowerCase()
  if (m.includes('malformed') && m.includes('email')) {
    return "that doesn't look like a valid email — double-check the spelling?"
  }
  if (m.includes('rate') || m.includes('too many')) {
    return 'too many tries — give it a minute and try again.'
  }
  if (m.includes('network') || m.includes('failed to fetch')) {
    return 'no signal — check your connection and try again.'
  }
  return raw
}

// ─── Email (OnboardB-style) ────────────────────────────────────────────────
function EmailScreen({
  email,
  setEmail,
  onSent,
  onBack,
}: {
  email: string
  setEmail: (e: string) => void
  onSent: () => void
  onBack: () => void
}) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Show client-side validation only after the user has tried to send or
  // moved off the field — we don't want to scold them while they're still
  // typing the first character.
  const [touched, setTouched] = useState(false)
  const isValid = looksLikeEmail(email)
  const showInvalid = touched && email.trim().length > 0 && !isValid

  const send = async () => {
    const trimmed = email.trim()
    setTouched(true)
    if (!trimmed) return
    if (!looksLikeEmail(trimmed)) {
      setError("hmm, that doesn't look like an email — try you@example.com")
      return
    }
    setSending(true)
    setError(null)
    try {
      await db.auth.sendMagicCode({ email: trimmed })
      onSent()
    } catch (e: unknown) {
      setError(
        friendlyAuthError(e instanceof Error ? e.message : 'something went wrong'),
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <Orb size={220} color="pink" style={{ top: '-15%', right: '-30%', opacity: 0.4 }} />
      <Orb size={180} color="lilac" style={{ bottom: '-10%', left: '-25%', opacity: 0.35 }} />
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <button
          type="button"
          onClick={onBack}
          className="chip"
          style={{ alignSelf: 'flex-start', cursor: 'pointer', padding: '6px 12px' }}
        >
          ← back
        </button>
        <div className="eyebrow" style={{ marginTop: 22 }}>step 01</div>
        <h1
          className="display"
          style={{ margin: '14px 0 4px', fontSize: 48, color: 'var(--paper)' }}
        >
          hi there<span style={{ color: 'var(--pink-400)' }}>!</span>
        </h1>
        <p
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--text-dim)',
            maxWidth: 280,
            lineHeight: 1.5,
            marginTop: 6,
          }}
        >
          we'll email you a six-digit code. no password required.
        </p>
        <div style={{ marginTop: 34 }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>email</div>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (error) setError(null)
            }}
            onBlur={() => setTouched(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') send()
            }}
            placeholder="you@example.com"
            aria-invalid={showInvalid || !!error}
            style={{
              width: '100%',
              paddingBottom: 8,
              fontFamily: 'var(--sans)',
              fontWeight: 700,
              fontSize: 18,
              color: 'var(--paper)',
              background: 'transparent',
              border: 'none',
              borderBottomWidth: 2,
              borderBottomStyle: 'solid',
              borderBottomColor:
                showInvalid || error ? '#f48a8a' : 'var(--pink-400)',
              outline: 'none',
              transition: 'border-bottom-color 180ms ease',
            }}
          />
          {showInvalid && !error && (
            <div
              style={{
                marginTop: 8,
                fontSize: 12,
                fontWeight: 700,
                color: '#f8b6b6',
              }}
            >
              missing the @ or the domain — try you@example.com
            </div>
          )}
        </div>
        {error && (
          <div
            style={{
              marginTop: 14,
              padding: 10,
              border: '1px solid rgba(241,76,76,0.4)',
              background: 'rgba(241,76,76,0.1)',
              borderRadius: 12,
              color: '#f8b6b6',
              fontSize: 13,
              lineHeight: 1.4,
            }}
          >
            {error}
          </div>
        )}
        <div style={{ flex: 1 }} />
        <button
          type="button"
          className="btn btn-primary btn-large"
          onClick={send}
          disabled={sending || !isValid}
        >
          {sending ? 'sending…' : 'send code'}
        </button>
      </div>
    </>
  )
}

// ─── Code entry ────────────────────────────────────────────────────────────
function CodeScreen({
  email,
  onBack,
}: {
  email: string
  onBack: () => void
}) {
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const verify = async () => {
    const trimmed = code.trim()
    if (trimmed.length < 4) return
    setVerifying(true)
    setError(null)
    try {
      await db.auth.signInWithMagicCode({ email, code: trimmed })
      // On success, db.useAuth() upstream flips and the gate re-renders.
    } catch (e: unknown) {
      const raw = e instanceof Error ? e.message : 'wrong code, try again'
      const lower = raw.toLowerCase()
      // The API returns generic "record not found" / "invalid" messages
      // here — surface a clearer copy to the user.
      const friendly =
        lower.includes('record not found') || lower.includes('invalid')
          ? 'wrong code — double-check your inbox or resend below.'
          : friendlyAuthError(raw)
      setError(friendly)
      setVerifying(false)
    }
  }

  const resend = async () => {
    setError(null)
    try {
      await db.auth.sendMagicCode({ email })
    } catch (e: unknown) {
      setError(
        friendlyAuthError(e instanceof Error ? e.message : 'failed to resend'),
      )
    }
  }

  return (
    <>
      <Orb size={220} color="pink" style={{ top: '-15%', right: '-30%', opacity: 0.4 }} />
      <Orb size={180} color="lilac" style={{ bottom: '-10%', left: '-25%', opacity: 0.35 }} />
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <button
          type="button"
          onClick={onBack}
          className="chip"
          style={{ alignSelf: 'flex-start', cursor: 'pointer', padding: '6px 12px' }}
        >
          ← change email
        </button>
        <div className="eyebrow" style={{ marginTop: 22 }}>step 02</div>
        <h1
          className="display"
          style={{ margin: '14px 0 4px', fontSize: 44, color: 'var(--paper)' }}
        >
          check your<br />
          inbox<span style={{ color: 'var(--pink-400)' }}>.</span>
        </h1>
        <p
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--text-dim)',
            lineHeight: 1.5,
            marginTop: 6,
            wordBreak: 'break-word',
          }}
        >
          we sent a code to{' '}
          <span style={{ color: 'var(--pink-300)' }}>{email}</span>
        </p>
        <div style={{ marginTop: 30 }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>code</div>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') verify()
            }}
            placeholder="······"
            autoFocus
            style={{
              width: '100%',
              borderBottom: '2px solid var(--pink-400)',
              paddingBottom: 8,
              fontFamily: 'var(--mono)',
              fontWeight: 700,
              fontSize: 28,
              letterSpacing: 8,
              color: 'var(--paper)',
              background: 'transparent',
              border: 'none',
              borderBottomWidth: 2,
              borderBottomStyle: 'solid',
              outline: 'none',
              textAlign: 'center',
            }}
          />
        </div>
        {error && (
          <div
            style={{
              marginTop: 14,
              padding: 10,
              border: '1px solid rgba(241,76,76,0.4)',
              background: 'rgba(241,76,76,0.1)',
              borderRadius: 12,
              color: '#f8b6b6',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}
        <div style={{ flex: 1 }} />
        <button
          type="button"
          className="btn btn-primary btn-large"
          onClick={verify}
          disabled={verifying || code.length < 4}
        >
          {verifying ? 'verifying…' : 'sign in'}
        </button>
        <button
          type="button"
          onClick={resend}
          className="btn"
          style={{
            marginTop: 8,
            background: 'transparent',
            color: 'var(--paper)',
            boxShadow: 'none',
            fontWeight: 700,
            opacity: 0.7,
          }}
        >
          resend code
        </button>
      </div>
    </>
  )
}

// ─── Display name onboarding (OnboardD) ────────────────────────────────────
function NameOnboarding({ authUserId }: { authUserId: string }) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    setSaving(true)
    setError(null)
    try {
      const profileId = id()
      await db.transact(
        db.tx.users[profileId]
          .update({
            displayName: trimmed,
            createdAt: Date.now(),
          })
          .link({ $user: authUserId }),
      )
      // Gate re-renders with profile linked, children render.
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'could not save')
      setSaving(false)
    }
  }

  return (
    <Stage>
      <Orb size={220} color="pink" style={{ top: '10%', right: '-40%', opacity: 0.4 }} />
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div className="eyebrow">last step</div>
        <h2
          className="display"
          style={{ margin: '14px 0 6px', fontSize: 38, color: 'var(--paper)' }}
        >
          what should<br />
          we call you<span style={{ color: 'var(--pink-400)' }}>?</span>
        </h2>
        <div style={{ marginTop: 28, padding: '18px 0', borderBottom: '3px solid var(--pink-400)' }}>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') save()
            }}
            placeholder="robin"
            autoFocus
            maxLength={24}
            style={{
              width: '100%',
              fontFamily: 'var(--hand)',
              fontStyle: 'italic',
              fontSize: 42,
              color: 'var(--paper)',
              background: 'transparent',
              border: 'none',
              outline: 'none',
            }}
          />
        </div>
        <div style={{ marginTop: 14, fontSize: 13, fontWeight: 600, color: 'var(--text-dim)' }}>
          your friends will see this name
        </div>
        {error && (
          <div
            style={{
              marginTop: 14,
              padding: 10,
              border: '1px solid rgba(241,76,76,0.4)',
              background: 'rgba(241,76,76,0.1)',
              borderRadius: 12,
              color: '#f8b6b6',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}
        <div style={{ flex: 1 }} />
        <button
          type="button"
          className="btn btn-primary btn-large"
          onClick={save}
          disabled={saving || !name.trim()}
        >
          {saving ? 'entering…' : 'enter'}
        </button>
      </div>
    </Stage>
  )
}

// ─── Loading / error fallbacks ─────────────────────────────────────────────
// Quiet loader. The previous version showed a looping brain merge here, but
// it visually conflicted with the cinematic SplashScreen that follows —
// users saw a static merging brain flash on screen, then the splash intro
// would mount and play. Now: empty for the first 320ms (covers typical
// auth resolves with no flash at all) and only then fades in a small text
// indicator if loading is still in progress.
function SplashLoader() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 320)
    return () => clearTimeout(t)
  }, [])
  return (
    <Stage>
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {show && (
          <span
            style={{
              fontFamily: 'var(--hand)',
              fontSize: 22,
              color: 'var(--lilac-300)',
              opacity: 0,
              animation: 'splash-fade-up 320ms cubic-bezier(0.32,0.72,0,1) forwards',
            }}
          >
            ✦ mind merge ✦
          </span>
        )}
      </div>
    </Stage>
  )
}

function SplashError({ message }: { message: string }) {
  return (
    <Stage>
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          textAlign: 'center',
          padding: 20,
        }}
      >
        <Halves size={90} state="apart" />
        <div className="eyebrow" style={{ color: '#f8b6b6' }}>auth error</div>
        <p style={{ fontSize: 13, color: 'var(--text-dim)', maxWidth: 280, lineHeight: 1.5 }}>
          {message}
        </p>
        <button
          type="button"
          className="btn"
          onClick={() => window.location.reload()}
        >
          reload
        </button>
      </div>
    </Stage>
  )
}
