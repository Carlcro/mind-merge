// Helpers used by route loaders to pre-warm Instant's local cache, so that
// the matched route's useQuery resolves synchronously on first render. This
// is what makes navigation feel snappy: TanStack Router holds the previous
// page until the loader resolves, so when the new page paints it already
// has data — no "loading…" flash, no empty-state-then-content swap.

import { db } from '../../lib/instant'
import { AUTH_MODE } from './authMode'

const STORAGE_KEY = 'mindMerge.currentUserId'

async function resolveCurrentUserId(): Promise<string | null> {
  if (typeof window === 'undefined') return null
  if (AUTH_MODE === 'dev') {
    try {
      return window.localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  }
  // Instant mode: SignInGate has already loaded auth + profile by the time a
  // post-gate navigation fires this loader, so getAuth + a queryOnce on the
  // $users → profile link both hit Instant's local cache.
  try {
    const authUser = await db.getAuth()
    if (!authUser) return null
    const { data } = await db.queryOnce({
      $users: { $: { where: { id: authUser.id } }, profile: {} },
    })
    return data?.$users?.[0]?.profile?.id ?? null
  } catch {
    return null
  }
}

export async function warmCurrentUserGames(): Promise<void> {
  if (typeof window === 'undefined') return
  const userId = await resolveCurrentUserId()
  if (!userId) return
  // Two shapes — Instant keys cache entries by query shape, so the lobby
  // query (with games linked in) doesn't satisfy the plain user lookup that
  // useCurrentUser does. Run both in parallel.
  try {
    await Promise.all([
      db.queryOnce({
        users: { $: { where: { id: userId } } },
      }),
      db.queryOnce({
        users: {
          $: { where: { id: userId } },
          gamesAsPlayer1: { player1: {}, player2: {}, rounds: {} },
          gamesAsPlayer2: { player1: {}, player2: {}, rounds: {} },
        },
      }),
    ])
  } catch {
    /* leave it to the component's useQuery to surface */
  }
}
