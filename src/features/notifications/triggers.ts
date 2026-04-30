// Client-side notification triggers. These look up the target user's
// subscriptions via InstantDB, ship them to the /api/push server fn, and
// clean up any subscriptions the push service rejected as gone.
//
// All triggers are fire-and-forget: notifications are best-effort, and we
// never want a failed push to break the in-app flow.

import { db } from '../../lib/instant'
import { sendPushFn } from '../../server/push-fn'
import type { WebPushPayload } from '../../server/webpush'

type SubRow = {
  id: string
  endpoint: string
  p256dh: string
  auth: string
}

async function fetchSubsForUser(userId: string): Promise<SubRow[]> {
  // db.queryOnce is a one-shot query — we don't want to subscribe just to
  // fire a single notification. Returns the user's currently registered
  // browsers across devices.
  const result = await db.queryOnce({
    pushSubscriptions: {
      $: { where: { 'user.id': userId } },
    },
  })
  const rows = result.data?.pushSubscriptions ?? []
  const out: SubRow[] = []
  for (const r of rows) {
    if (
      typeof r.endpoint === 'string' &&
      typeof r.p256dh === 'string' &&
      typeof r.auth === 'string'
    ) {
      out.push({
        id: r.id,
        endpoint: r.endpoint,
        p256dh: r.p256dh,
        auth: r.auth,
      })
    }
  }
  return out
}

// Best-effort send: never throws. Swallowing errors is intentional — a failed
// push must not break the gameplay flow.
export async function notifyUser(
  userId: string,
  payload: WebPushPayload,
): Promise<void> {
  try {
    const subs = await fetchSubsForUser(userId)
    if (subs.length === 0) return
    const { results } = await sendPushFn({
      data: { subscriptions: subs, payload },
    })
    // Clean up dead subscriptions (push service returned 404/410).
    const goneIds = results
      .filter((r) => !r.ok && r.gone)
      .map((r) => r.id)
    if (goneIds.length > 0) {
      await db.transact(
        goneIds.map((id) => db.tx.pushSubscriptions[id].delete()),
      )
    }
  } catch (e) {
    if (typeof console !== 'undefined') {
      console.warn('mind-merge: notifyUser failed', e)
    }
  }
}

// ─── Specific game triggers ───────────────────────────────────────────────

export function notifyPartnerYourTurn(opts: {
  partnerUserId: string
  fromName: string
  gameId: string
}) {
  return notifyUser(opts.partnerUserId, {
    title: `${opts.fromName} sent a word`,
    body: 'your turn — find the word between.',
    tag: `game-turn-${opts.gameId}`,
    url: `/game/${opts.gameId}`,
  })
}

export function notifyPartnerWin(opts: {
  partnerUserId: string
  fromName: string
  word: string
  gameId: string
}) {
  return notifyUser(opts.partnerUserId, {
    title: '✦ you matched!',
    body: `you and ${opts.fromName} both said "${opts.word}".`,
    tag: `game-win-${opts.gameId}`,
    url: `/game/${opts.gameId}`,
  })
}

export function notifyPartnerAlmost(opts: {
  partnerUserId: string
  fromName: string
  gameId: string
  roundNumber: number
}) {
  return notifyUser(opts.partnerUserId, {
    title: 'almost!',
    body: `round ${opts.roundNumber} with ${opts.fromName} — keep going.`,
    tag: `game-almost-${opts.gameId}`,
    url: `/game/${opts.gameId}`,
  })
}

export function notifyPartnerEnded(opts: {
  partnerUserId: string
  fromName: string
  gameId: string
}) {
  return notifyUser(opts.partnerUserId, {
    title: `${opts.fromName} ended the game`,
    body: 'no merge this time.',
    tag: `game-ended-${opts.gameId}`,
    url: `/game/${opts.gameId}`,
  })
}

export function notifyPartnerReaction(opts: {
  partnerUserId: string
  fromName: string
  emoji: string
  gameId: string
}) {
  return notifyUser(opts.partnerUserId, {
    title: `${opts.emoji} from ${opts.fromName}`,
    body: 'on one of your words.',
    tag: `game-reaction-${opts.gameId}`,
    url: `/game/${opts.gameId}`,
  })
}
