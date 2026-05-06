import { useEffect, useState } from 'react'
import {
  detectSupport,
  getPermissionState,
  hasLocalSubscriptionRecord,
  relinkSubscriptionToUser,
  subscribeToPush,
  unsubscribeFromPush,
} from './push'
import { useCurrentUserId } from '../auth/currentUser'

type State =
  | { kind: 'hidden' }
  | { kind: 'idle'; subscribed: boolean }
  | { kind: 'busy' }
  | { kind: 'denied' }
  | { kind: 'error'; message: string }

// Small icon-button that sits in the page top bar. Three visual states:
//   • off   (default permission, not subscribed) — outlined bell
//   • on    (subscribed)                         — pink filled bell
//   • muted (denied)                             — bell with slash, dim
//
// We don't try to "auto-subscribe" — the user explicitly opts in by tapping.
export function NotificationsBell() {
  const userId = useCurrentUserId()
  const [state, setState] = useState<State>({ kind: 'hidden' })

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const support = detectSupport()
      if (support.kind === 'unsupported') {
        if (!cancelled) setState({ kind: 'hidden' })
        return
      }
      if (support.kind === 'no-vapid-key') {
        // Misconfiguration — surface in dev so it's not silent.
        if (typeof console !== 'undefined') {
          console.warn(
            'mind-merge: VITE_VAPID_PUBLIC_KEY missing — notifications disabled',
          )
        }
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

  // When the signed-in user changes, point the browser's push row at the new
  // user so the previous user's notifications stop landing here.
  useEffect(() => {
    if (!userId) return
    void relinkSubscriptionToUser(userId)
  }, [userId])

  if (state.kind === 'hidden' || !userId) return null

  const onClick = async () => {
    if (state.kind === 'busy') return
    if (state.kind === 'denied') return // browser will not re-prompt; user must change settings
    if (state.kind === 'idle' && state.subscribed) {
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

  const subscribed = state.kind === 'idle' && state.subscribed
  const denied = state.kind === 'denied'
  const busy = state.kind === 'busy'

  const title = denied
    ? "notifications blocked — enable in browser settings"
    : subscribed
      ? 'notifications on · tap to mute'
      : 'turn on notifications'

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy || denied}
      aria-label={title}
      title={title}
      data-mm-bell
      data-mm-bell-state={subscribed ? 'on' : denied ? 'denied' : 'off'}
      style={{
        width: 36,
        height: 36,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '50%',
        cursor: denied ? 'not-allowed' : 'pointer',
        background: subscribed
          ? 'rgba(241,197,203,0.18)'
          : 'rgba(255,255,255,0.06)',
        border: subscribed
          ? '1.5px solid rgba(241,197,203,0.45)'
          : '1.5px solid var(--line)',
        color: subscribed
          ? 'var(--pink-300)'
          : denied
            ? 'var(--text-faint)'
            : 'var(--text-dim)',
        transition: 'transform 120ms ease',
        opacity: busy ? 0.5 : 1,
      }}
      onMouseEnter={(e) => {
        if (!denied && !busy) {
          ;(e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.06)'
        }
      }}
      onMouseLeave={(e) => {
        ;(e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'
      }}
    >
      <BellIcon size={18} muted={denied} filled={subscribed} />
    </button>
  )
}

function BellIcon({
  size,
  filled,
  muted,
}: {
  size: number
  filled: boolean
  muted: boolean
}) {
  // Hand-drawn-ish bell — single stroke, rounded. Matches the app's playful
  // sticker aesthetic better than a pixel-precise lucide icon.
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path
        d="M6 8a6 6 0 1 1 12 0c0 4 1.5 5 2 6H4c.5-1 2-2 2-6Z"
        fill={filled ? 'currentColor' : 'none'}
        opacity={filled ? 0.25 : 1}
      />
      <path d="M6 8a6 6 0 1 1 12 0c0 4 1.5 5 2 6H4c.5-1 2-2 2-6Z" />
      <path d="M10 18a2 2 0 0 0 4 0" />
      {muted && <path d="M3 3l18 18" stroke="currentColor" />}
    </svg>
  )
}
