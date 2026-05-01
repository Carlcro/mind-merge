import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from '../lib/instant'
import { useCurrentUserId } from '../features/auth/currentUser'
import { AUTH_MODE } from '../features/auth/authMode'
import {
  Avatar,
  BigNumber,
  Halves,
  Word,
  avatarPropsFor,
  PICKABLE_EMOJIS,
  PICKABLE_TONES,
  type AvTone,
} from '../components/primitives'
import { NotificationsBell } from '../features/notifications/NotificationsBell'
import {
  detectSupport,
  getPermissionState,
  hasLocalSubscriptionRecord,
  subscribeToPush,
  unsubscribeFromPush,
} from '../features/notifications/push'

export const Route = createFileRoute('/me')({ component: MeView })

type ProfilePlayer = {
  id: string
  displayName: string
  emoji?: string | null
  avatarTone?: string | null
}

type GameRow = {
  id: string
  status: string
  winningWord?: string | null
  updatedAt?: number
  player1: ProfilePlayer | null
  player2: ProfilePlayer | null
  rounds: Array<{ id: string; roundNumber: number }>
}

type ClosestBuddyData = ProfilePlayer & { count: number }

function MeView() {
  const userId = useCurrentUserId()
  return (
    <div className="stage">
      <div className="stage-content">
        <TopBar />
        {userId ? <ProfileBody userId={userId} /> : <SignedOut />}
      </div>
    </div>
  )
}

function TopBar() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 4,
      }}
    >
      <Link to="/" className="back-chip" aria-label="back to lobby">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M13 5L6 12L13 19" />
          <path d="M6 12H20" />
        </svg>
        <span>lobby</span>
      </Link>
      <NotificationsBell />
    </div>
  )
}

function SignedOut() {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        color: 'var(--text-dim)',
        fontSize: 14,
      }}
    >
      sign in from the lobby to see your profile.
    </div>
  )
}

function ProfileBody({ userId }: { userId: string }) {
  const { data, isLoading, error } = db.useQuery({
    users: {
      $: { where: { id: userId } },
      $user: {},
      gamesAsPlayer1: { player1: {}, player2: {}, rounds: {} },
      gamesAsPlayer2: { player1: {}, player2: {}, rounds: {} },
    },
  })

  const profile = data?.users?.[0]
  const stats = useMemo(() => computeStats(profile, userId), [profile, userId])

  if (error) {
    return (
      <div
        style={{
          padding: 14,
          border: '1px solid rgba(241,76,76,0.4)',
          background: 'rgba(241,76,76,0.1)',
          borderRadius: 12,
          color: '#f8b6b6',
          fontSize: 13,
          marginTop: 14,
        }}
      >
        {error.message}
      </div>
    )
  }

  if (isLoading || !profile) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-dim)',
          fontSize: 13,
        }}
      >
        loading…
      </div>
    )
  }

  const email = (profile as { $user?: { email?: string } | null }).$user?.email

  return (
    <div className="scroll-y" style={{ marginTop: 18 }}>
      <IdentityCard profile={profile} email={email} />
      <MergedHero count={stats.merged} />
      <SecondaryStats played={stats.played} avgRounds={stats.avgRounds} />
      {stats.closest && <ClosestBuddy buddy={stats.closest} />}
      {stats.recentWords.length > 0 && (
        <RecentWords words={stats.recentWords} />
      )}
      <PushRow userId={userId} />
      {AUTH_MODE === 'instant' && <SignOutRow />}
    </div>
  )
}

// ─── Identity (avatar + picker + editable name + email) ──────────────
function IdentityCard({
  profile,
  email,
}: {
  profile: ProfilePlayer
  email: string | undefined
}) {
  const { id: userId, displayName } = profile
  const avatar = avatarPropsFor(profile)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(displayName)
  const [saving, setSaving] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)

  // Keep the draft in sync if the underlying name changes (e.g. another
  // device updated it). Only when not actively editing — we don't want to
  // clobber a user's in-progress edit.
  useEffect(() => {
    if (!editing) setDraft(displayName)
  }, [displayName, editing])

  const cancel = () => {
    setDraft(displayName)
    setEditing(false)
  }
  const save = async () => {
    const trimmed = draft.trim()
    if (!trimmed) {
      cancel()
      return
    }
    if (trimmed === displayName) {
      setEditing(false)
      return
    }
    setSaving(true)
    try {
      await db.transact(
        db.tx.users[userId].update({ displayName: trimmed }),
      )
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        marginBottom: 24,
      }}
    >
      <button
        type="button"
        onClick={() => setPickerOpen((o) => !o)}
        aria-label="change sticker"
        aria-expanded={pickerOpen}
        style={{
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          color: 'inherit',
          position: 'relative',
        }}
      >
        <Avatar {...avatar} size={92} />
        {/* Pencil badge: small affordance hinting "this is editable". */}
        <span
          aria-hidden
          style={{
            position: 'absolute',
            right: -2,
            bottom: -2,
            width: 30,
            height: 30,
            borderRadius: '50%',
            background: 'var(--navy-800)',
            border: '2px solid var(--navy-900)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--pink-300)',
          }}
        >
          <PencilIcon />
        </span>
      </button>
      {pickerOpen && (
        <AvatarPicker profile={profile} onClose={() => setPickerOpen(false)} />
      )}
      {editing ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginTop: 4,
          }}
        >
          <input
            value={draft}
            autoFocus
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void save()
              else if (e.key === 'Escape') cancel()
            }}
            placeholder="your name"
            style={{
              padding: '8px 12px',
              borderRadius: 14,
              border: '1.5px solid var(--line)',
              background: 'rgba(255,255,255,0.04)',
              color: 'var(--paper)',
              fontFamily: 'var(--serif)',
              fontWeight: 700,
              fontSize: 22,
              textAlign: 'center',
              minWidth: 0,
              width: 200,
            }}
          />
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="btn btn-primary"
            style={{ padding: '8px 14px', fontSize: 13 }}
          >
            {saving ? 'saving…' : 'save'}
          </button>
          <button
            type="button"
            onClick={cancel}
            disabled={saving}
            className="chip"
            style={{ cursor: 'pointer' }}
          >
            cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="edit name"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'transparent',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            padding: '4px 8px',
          }}
        >
          <span
            className="display"
            style={{ fontSize: 30, lineHeight: 1, color: 'var(--paper)' }}
          >
            {displayName}
          </span>
          <PencilIcon />
        </button>
      )}
      {email && (
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--text-dim)',
            fontFamily: 'var(--mono)',
          }}
        >
          {email}
        </div>
      )}
    </div>
  )
}

// ─── Avatar picker: emoji grid + tone strip ──────────────────────────
function AvatarPicker({
  profile,
  onClose,
}: {
  profile: ProfilePlayer
  onClose: () => void
}) {
  const userId = profile.id
  const currentEmoji = profile.emoji ?? null
  // Default-tone is intentionally implicit (name-hashed) — the picker
  // should reflect whatever the user actually set, not what we'd render
  // by fallback. So when avatarTone is unset, no swatch is highlighted.
  const currentTone = (profile.avatarTone as AvTone | null | undefined) ?? null
  const [busy, setBusy] = useState(false)

  const setEmoji = async (next: string | null) => {
    if (next === currentEmoji) return
    setBusy(true)
    try {
      await db.transact(
        db.tx.users[userId].update({ emoji: next ?? '' }),
      )
    } finally {
      setBusy(false)
    }
  }
  const setTone = async (next: AvTone) => {
    if (next === currentTone) return
    setBusy(true)
    try {
      await db.transact(
        db.tx.users[userId].update({ avatarTone: next }),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="surf"
      style={{
        padding: 16,
        marginTop: 6,
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        opacity: busy ? 0.7 : 1,
        transition: 'opacity 120ms ease',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
        }}
      >
        <div className="display" style={{ fontSize: 20 }}>
          pick a{' '}
          <span
            className="display-italic"
            style={{ color: 'var(--pink-400)', fontSize: 26 }}
          >
            sticker
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="chip"
          style={{ cursor: 'pointer' }}
        >
          done
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
        }}
      >
        {/* "no sticker" tile — restores initials. */}
        <PickerTile
          selected={currentEmoji == null || currentEmoji === ''}
          onClick={() => setEmoji(null)}
          ariaLabel="no sticker — use initials"
        >
          <span
            style={{
              fontFamily: 'var(--sans)',
              fontWeight: 800,
              fontSize: 13,
              color: 'var(--text-dim)',
              letterSpacing: 0.5,
            }}
          >
            none
          </span>
        </PickerTile>
        {PICKABLE_EMOJIS.map((e) => (
          <PickerTile
            key={e}
            selected={currentEmoji === e}
            onClick={() => setEmoji(e)}
            ariaLabel={`use ${e} as sticker`}
          >
            <span style={{ fontSize: 28, lineHeight: 1 }}>{e}</span>
          </PickerTile>
        ))}
      </div>

      <div>
        <div className="eyebrow" style={{ marginBottom: 8 }}>
          tone
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {PICKABLE_TONES.map((t) => (
            <ToneSwatch
              key={t}
              tone={t}
              selected={currentTone === t}
              onClick={() => setTone(t)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function PickerTile({
  selected,
  onClick,
  ariaLabel,
  children,
}: {
  selected: boolean
  onClick: () => void
  ariaLabel: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={selected}
      style={{
        aspectRatio: '1 / 1',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 14,
        background: selected
          ? 'rgba(241,197,203,0.16)'
          : 'rgba(255,255,255,0.04)',
        border: selected
          ? '2px solid var(--pink-400)'
          : '2px solid var(--line)',
        cursor: 'pointer',
        transition: 'transform 120ms ease, background 120ms ease',
        color: 'inherit',
        padding: 0,
      }}
    >
      {children}
    </button>
  )
}

function ToneSwatch({
  tone,
  selected,
  onClick,
}: {
  tone: AvTone
  selected: boolean
  onClick: () => void
}) {
  const fills: Record<AvTone, string> = {
    pink: 'var(--pink-400)',
    lilac: 'var(--lilac-400)',
    cream: 'var(--cream)',
    dark: 'var(--navy-700)',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${tone} tone`}
      aria-pressed={selected}
      style={{
        flex: 1,
        height: 44,
        borderRadius: 14,
        background: fills[tone],
        border: selected
          ? '3px solid var(--paper)'
          : '2px solid rgba(0,0,0,0.25)',
        cursor: 'pointer',
        boxShadow: selected
          ? '0 0 0 2px var(--pink-400)'
          : '2px 2px 0 var(--navy-900)',
        transition: 'transform 120ms ease',
      }}
    />
  )
}

function PencilIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={{ color: 'var(--text-dim)', flexShrink: 0 }}
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  )
}

// ─── Hero stat: minds merged ─────────────────────────────────────────
function MergedHero({ count }: { count: number }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        marginBottom: 22,
      }}
    >
      <Halves size={70} state={count > 0 ? 'merged' : 'apart'} />
      <div
        className="eyebrow"
        style={{ color: 'var(--pink-300)', marginTop: 6 }}
      >
        minds merged
      </div>
      <BigNumber size={count > 99 ? 80 : 96}>{count}</BigNumber>
    </div>
  )
}

// ─── Secondary stats: 2-up grid ───────────────────────────────────────
function SecondaryStats({
  played,
  avgRounds,
}: {
  played: number
  avgRounds: number | null
}) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 10,
        marginBottom: 14,
      }}
    >
      <StatCard label="games played" value={played.toString()} />
      <StatCard
        label="avg rounds to merge"
        value={avgRounds == null ? '—' : avgRounds.toFixed(1)}
      />
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surf" style={{ padding: 14 }}>
      <div className="eyebrow" style={{ marginBottom: 4 }}>
        {label}
      </div>
      <div
        className="display"
        style={{ fontSize: 32, color: 'var(--paper)', lineHeight: 1 }}
      >
        {value}
      </div>
    </div>
  )
}

function ClosestBuddy({ buddy }: { buddy: ClosestBuddyData }) {
  return (
    <div
      className="surf"
      style={{
        padding: 14,
        marginBottom: 14,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Avatar {...avatarPropsFor(buddy)} size={42} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="eyebrow" style={{ marginBottom: 2 }}>
          closest merge buddy
        </div>
        <div style={{ fontWeight: 800, fontSize: 16 }}>{buddy.displayName}</div>
      </div>
      <div
        style={{
          fontFamily: 'var(--mono)',
          fontSize: 13,
          fontWeight: 700,
          color: 'var(--text-dim)',
        }}
      >
        {buddy.count} {buddy.count === 1 ? 'merge' : 'merges'}
      </div>
    </div>
  )
}

function RecentWords({ words }: { words: string[] }) {
  return (
    <div className="surf" style={{ padding: 14, marginBottom: 14 }}>
      <div className="eyebrow" style={{ marginBottom: 8 }}>
        recent merges
      </div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '4px 14px',
          alignItems: 'baseline',
        }}
      >
        {words.map((w, i) => (
          <span
            key={`${w}-${i}`}
            style={{ display: 'inline-flex', alignItems: 'baseline', gap: 8 }}
          >
            <Word size={22} color="var(--pink-300)">
              {w}
            </Word>
            {i < words.length - 1 && (
              <span style={{ color: 'var(--text-faint)', fontSize: 14 }}>
                ·
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

// ─── Push toggle row ─────────────────────────────────────────────────
type PushState =
  | { kind: 'hidden' }
  | { kind: 'idle'; subscribed: boolean }
  | { kind: 'busy' }
  | { kind: 'denied' }
  | { kind: 'error'; message: string }

function PushRow({ userId }: { userId: string }) {
  const [state, setState] = useState<PushState>({ kind: 'hidden' })

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const support = detectSupport()
      if (support.kind !== 'ready') {
        if (!cancelled) setState({ kind: 'hidden' })
        return
      }
      const perm = await getPermissionState()
      if (cancelled) return
      if (perm === 'denied') {
        setState({ kind: 'denied' })
        return
      }
      setState({
        kind: 'idle',
        subscribed: perm === 'granted' && hasLocalSubscriptionRecord(),
      })
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (state.kind === 'hidden') return null

  const subscribed = state.kind === 'idle' && state.subscribed
  const denied = state.kind === 'denied'
  const busy = state.kind === 'busy'

  const onClick = async () => {
    if (busy || denied) return
    if (subscribed) {
      setState({ kind: 'busy' })
      try {
        await unsubscribeFromPush()
        setState({ kind: 'idle', subscribed: false })
      } catch (e) {
        setState({
          kind: 'error',
          message: e instanceof Error ? e.message : 'failed',
        })
      }
      return
    }
    setState({ kind: 'busy' })
    try {
      const result = await subscribeToPush(userId)
      if (!result.ok) {
        if (result.reason === 'permission-denied') {
          setState({ kind: 'denied' })
        } else {
          setState({
            kind: 'error',
            message: result.reason ?? 'failed',
          })
        }
        return
      }
      setState({ kind: 'idle', subscribed: true })
    } catch (e) {
      setState({
        kind: 'error',
        message: e instanceof Error ? e.message : 'failed',
      })
    }
  }

  const subtitle = denied
    ? 'blocked — change in browser settings'
    : busy
      ? 'updating…'
      : subscribed
        ? 'on · partner moves will ping this device'
        : 'off · turn on to get pinged on partner moves'

  return (
    <div
      className="surf"
      style={{
        padding: 14,
        marginBottom: 14,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="eyebrow" style={{ marginBottom: 2 }}>
          notifications
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-dim)' }}>
          {subtitle}
        </div>
        {state.kind === 'error' && (
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#f8b6b6',
              marginTop: 4,
            }}
          >
            {state.message}
          </div>
        )}
      </div>
      <Toggle
        on={subscribed}
        disabled={busy || denied}
        onClick={onClick}
        ariaLabel={subscribed ? 'mute notifications' : 'turn on notifications'}
      />
    </div>
  )
}

function Toggle({
  on,
  disabled,
  onClick,
  ariaLabel,
}: {
  on: boolean
  disabled: boolean
  onClick: () => void
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      style={{
        position: 'relative',
        width: 48,
        height: 28,
        borderRadius: 999,
        border: '1.5px solid var(--line)',
        background: on ? 'var(--pink-400)' : 'rgba(255,255,255,0.06)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'background 180ms ease',
        flexShrink: 0,
      }}
    >
      <span
        aria-hidden
        style={{
          position: 'absolute',
          top: 2,
          left: on ? 22 : 2,
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: on ? 'var(--navy-900)' : 'var(--paper)',
          transition: 'left 180ms cubic-bezier(0.32, 0.72, 0, 1)',
          boxShadow: '0 1px 0 rgba(0,0,0,0.25)',
        }}
      />
    </button>
  )
}

// ─── Sign out (instant mode only) ────────────────────────────────────
function SignOutRow() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const signOut = async () => {
    setBusy(true)
    try {
      await db.auth.signOut()
      navigate({ to: '/' })
    } finally {
      setBusy(false)
    }
  }
  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      className="btn btn-ghost"
      style={{ width: '100%', marginTop: 6 }}
    >
      {busy ? 'signing out…' : 'sign out'}
    </button>
  )
}

// ─── Stats computation ───────────────────────────────────────────────
function computeStats(
  profile:
    | {
        gamesAsPlayer1?: GameRow[]
        gamesAsPlayer2?: GameRow[]
      }
    | undefined
    | null,
  userId: string,
) {
  const all = [
    ...(profile?.gamesAsPlayer1 ?? []),
    ...(profile?.gamesAsPlayer2 ?? []),
  ] as GameRow[]
  const played = all.length
  const won = all.filter((g) => g.status === 'won')
  const merged = won.length

  const avgRounds = won.length
    ? won.reduce((sum, g) => sum + (g.rounds?.length ?? 0), 0) / won.length
    : null

  // Closest merge buddy: opponent with the most wins shared with us.
  const opponentCounts = new Map<string, ClosestBuddyData>()
  for (const g of won) {
    const opp = g.player1?.id === userId ? g.player2 : g.player1
    if (!opp) continue
    const cur =
      opponentCounts.get(opp.id) ??
      ({
        id: opp.id,
        displayName: opp.displayName,
        emoji: opp.emoji ?? null,
        avatarTone: opp.avatarTone ?? null,
        count: 0,
      } satisfies ClosestBuddyData)
    cur.count += 1
    opponentCounts.set(opp.id, cur)
  }
  const closest =
    [...opponentCounts.values()].sort((a, b) => b.count - a.count)[0] ?? null

  // Most recent merged words (newest first, up to 6).
  const recentWords = won
    .filter((g): g is GameRow & { winningWord: string } => !!g.winningWord)
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    .slice(0, 6)
    .map((g) => g.winningWord)

  return { played, merged, avgRounds, closest, recentWords }
}
