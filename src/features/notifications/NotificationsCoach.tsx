// First-run nudge that points new users at the notifications bell.
// Shows once per user — dismissal is persisted in localStorage and we never
// show again. Skipped if push is unsupported, blocked, or already on.

import { useEffect, useLayoutEffect, useState } from 'react'
import {
  detectSupport,
  getPermissionState,
  hasLocalSubscriptionRecord,
} from './push'

const SEEN_KEY_PREFIX = 'mindMerge.notifCoachSeen.'

function hasSeen(userId: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    return !!window.localStorage.getItem(SEEN_KEY_PREFIX + userId)
  } catch {
    return false
  }
}

function markSeen(userId: string) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SEEN_KEY_PREFIX + userId, '1')
  } catch {
    /* ignore */
  }
}

type Target = {
  left: number
  top: number
  right: number
  bottom: number
  cx: number
  cy: number
  size: number
}

export function NotificationsCoach({ userId }: { userId: string }) {
  const [show, setShow] = useState(false)
  const [target, setTarget] = useState<Target | null>(null)
  const [vw, setVw] = useState(() =>
    typeof window === 'undefined' ? 360 : window.innerWidth,
  )

  useEffect(() => {
    if (!userId) return
    if (hasSeen(userId)) return
    let cancelled = false
    let timer: number | undefined
    void (async () => {
      const support = detectSupport()
      if (support.kind !== 'ready') return
      const perm = await getPermissionState()
      if (cancelled) return
      // Only nudge if the user hasn't already chosen — granted/denied means
      // they've seen the prompt at least once and we shouldn't pester.
      if (perm !== 'default') return
      if (hasLocalSubscriptionRecord()) return
      // Brief delay so the lobby has time to paint before the overlay lands.
      timer = window.setTimeout(() => {
        if (!cancelled) setShow(true)
      }, 700)
    })()
    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [userId])

  useLayoutEffect(() => {
    if (!show) return
    const measure = () => {
      const el = document.querySelector(
        '[data-mm-bell]',
      ) as HTMLElement | null
      if (!el) {
        setTarget(null)
        return
      }
      const r = el.getBoundingClientRect()
      setTarget({
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
        size: Math.max(r.width, r.height),
      })
      setVw(window.innerWidth)
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [show])

  if (!show || !target) return null

  const dismiss = () => {
    markSeen(userId)
    setShow(false)
  }

  const tapBell = (e: React.MouseEvent) => {
    e.stopPropagation()
    const realBell = document.querySelector(
      '[data-mm-bell]',
    ) as HTMLElement | null
    realBell?.click()
    markSeen(userId)
    setShow(false)
  }

  // Tuck the bubble just below-and-left of the bell so the "↗" glyph at
  // the end of the heading sits directly under the bell — the typographic
  // arrow then literally points up-and-right at it. Same idiom Mind Merge
  // already uses elsewhere ("pick a user up there ↗"), no SVG arrow needed.
  const bubbleW = Math.min(232, vw - 24)
  const desiredBubbleRight = target.right - 6
  const bubbleLeft = Math.max(
    12,
    Math.min(vw - bubbleW - 12, desiredBubbleRight - bubbleW),
  )
  const bubbleTop = target.bottom + 12
  const bellSize = target.right - target.left

  return (
    <div
      onClick={dismiss}
      role="presentation"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        background: 'rgba(8,10,28,0.72)',
        backdropFilter: 'blur(3px)',
        WebkitBackdropFilter: 'blur(3px)',
        animation: 'mm-coach-fade 220ms ease-out',
        cursor: 'pointer',
      }}
    >
      {/* Spotlight bell — duplicates the real bell button and sits naturally
          above the dim because it's a child of the overlay. Forwards taps
          to the real bell so the subscribe + permission flow stays intact. */}
      <button
        type="button"
        onClick={tapBell}
        aria-label="turn on notifications"
        style={{
          position: 'absolute',
          top: target.top,
          left: target.left,
          width: bellSize,
          height: bellSize,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '50%',
          background: 'var(--pink-300)',
          border: '2px solid var(--navy-900)',
          color: 'var(--navy-900)',
          cursor: 'pointer',
          boxShadow:
            '0 0 0 5px rgba(248, 214, 219, 0.14), 0 4px 14px -2px rgba(0,0,0,0.4)',
          padding: 0,
          animation: 'mm-coach-pop 320ms ease-out',
        }}
      >
        <svg
          width={Math.max(16, Math.round(bellSize * 0.5))}
          height={Math.max(16, Math.round(bellSize * 0.5))}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M6 8a6 6 0 1 1 12 0c0 4 1.5 5 2 6H4c.5-1 2-2 2-6Z" />
          <path d="M10 18a2 2 0 0 0 4 0" />
        </svg>
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="enable notifications"
        className="sticker sticker-pink"
        style={{
          position: 'absolute',
          left: bubbleLeft,
          top: bubbleTop,
          width: bubbleW,
          padding: '12px 14px 14px',
          color: 'var(--navy-900)',
          boxShadow: '5px 6px 0 var(--lilac-400)',
          transform: 'rotate(-1.5deg)',
          animation: 'mm-coach-pop-up 360ms cubic-bezier(0.32, 0.72, 0, 1)',
          cursor: 'auto',
          transformOrigin: 'top right',
        }}
      >
        <div
          className="eyebrow"
          style={{ color: 'var(--navy-900)', opacity: 0.55, marginBottom: 2 }}
        >
          first time here
        </div>
        <h2
          className="display"
          style={{
            fontSize: 22,
            margin: 0,
            color: 'var(--navy-900)',
            lineHeight: 1.05,
            textAlign: 'left',
          }}
        >
          tap the{' '}
          <span
            className="display-italic"
            style={{
              fontSize: 30,
              color: 'var(--navy-900)',
              display: 'inline-block',
              transform: 'rotate(-3deg)',
              marginLeft: 2,
            }}
          >
            bell
          </span>
        </h2>
        <p
          style={{
            margin: '10px 0 10px',
            fontSize: 13,
            fontWeight: 700,
            lineHeight: 1.45,
            color: 'rgba(12,15,36,0.82)',
          }}
        >
          to turn on notifications. never miss a friend's turn.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={dismiss}
            style={{
              fontFamily: 'var(--hand)',
              fontSize: 20,
              lineHeight: 1,
              background: 'transparent',
              border: 'none',
              color: 'var(--navy-900)',
              opacity: 0.55,
              cursor: 'pointer',
              padding: '2px 4px',
              transform: 'rotate(-2deg)',
            }}
          >
            not now
          </button>
        </div>
      </div>
    </div>
  )
}
