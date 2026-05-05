// Round resolver — runs on both players for an active game. The leader (the
// lower-id player) advances after REVEAL_HOLD_MS; the follower stays as a
// fallback that only kicks in if the leader didn't write within
// FOLLOWER_FALLBACK_MS (e.g. tab closed, throttled in background, offline).
// Without the fallback, a closed leader tab left the follower stuck on the
// "between these" reveal screen with no input.
//
// Concurrent writes are kept safe with a deterministic next-round id derived
// from the current round's uuid: if both clients race, they upsert the same
// row instead of creating two rounds.
//
// Notifications are NOT sent from here — the second submitter sends the
// "almost" / "win" notification at submit time. Doing that from the resolver
// targeted the leader's opponent regardless of who was waiting, which left
// the leader with zero pings whenever they submitted first.

import { useEffect, useRef } from 'react'
import { db } from '../../lib/instant'

const norm = (s: string) => s.trim().toLowerCase()

// Treat trivially-close words as a match: cat/cats, box/boxes, city/cities,
// house/houses. We only unify by stripping a plural suffix from the longer
// word — edit distance would also merge unrelated pairs like cat/bat.
export function wordsMatch(a: string, b: string): boolean {
  const na = norm(a)
  const nb = norm(b)
  if (na === nb) return true
  const [shorter, longer] = na.length < nb.length ? [na, nb] : [nb, na]
  if (shorter.length < 2 || longer.length - shorter.length > 2) return false
  if (longer.endsWith('s') && longer.slice(0, -1) === shorter) return true
  if (longer.endsWith('es') && longer.slice(0, -2) === shorter) return true
  if (
    longer.endsWith('ies') &&
    shorter.endsWith('y') &&
    longer.slice(0, -3) === shorter.slice(0, -1)
  )
    return true
  return false
}

export const REVEAL_HOLD_MS = 1800
// Follower waits this long before stepping in. Long enough that a healthy
// leader's transaction has propagated by then, so under normal conditions
// the follower's effect re-runs (with the round now completed) and the
// pending fallback timer becomes a no-op.
const FOLLOWER_FALLBACK_MS = REVEAL_HOLD_MS * 3

// Deterministic UUID derived from a seed string. Same seed → same UUID, so
// two clients independently choosing an id for the next round write to the
// same InstantDB row instead of creating duplicates.
function deterministicUuid(seed: string): string {
  let h1 = 0x811c9dc5 >>> 0
  let h2 = 0x6a09e667 >>> 0
  let h3 = 0xbb67ae85 >>> 0
  let h4 = 0x3c6ef372 >>> 0
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0
    h3 = Math.imul(h3 ^ c, 0xc2b2ae35) >>> 0
    h4 = Math.imul(h4 ^ c, 0x27d4eb2f) >>> 0
  }
  const hex = (n: number) => n.toString(16).padStart(8, '0')
  const all = hex(h1) + hex(h2) + hex(h3) + hex(h4)
  const variant = '89ab'[parseInt(all[16]!, 16) & 3]
  return `${all.slice(0, 8)}-${all.slice(8, 12)}-4${all.slice(13, 16)}-${variant}${all.slice(17, 20)}-${all.slice(20, 32)}`
}

type ResolverRound = {
  id: string
  roundNumber: number
  player1Word?: string | null
  player2Word?: string | null
  player1Submitted: boolean
  player2Submitted: boolean
  completedAt?: number | null
}

export function useGameResolution({
  gameId,
  status,
  player1Id,
  player2Id,
  rounds,
  userId,
}: {
  gameId: string
  status: string
  player1Id: string
  player2Id: string
  rounds: ResolverRound[]
  userId: string
}) {
  // Leader = the player whose userId sorts lower. Deterministic across both
  // clients with no coordination needed.
  const leaderId = player1Id < player2Id ? player1Id : player2Id
  const isLeader = userId === leaderId

  const processedRef = useRef<Set<string>>(new Set())
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set())
  // Latest rounds, accessed at timer fire time so the `nextExists` check
  // doesn't use closure-captured stale data after re-renders.
  const roundsRef = useRef(rounds)
  roundsRef.current = rounds

  useEffect(() => {
    return () => {
      for (const t of timersRef.current) clearTimeout(t)
      timersRef.current.clear()
    }
  }, [])

  useEffect(() => {
    if (status !== 'active') return

    const ready = rounds.find(
      (r) =>
        r.player1Submitted &&
        r.player2Submitted &&
        r.player1Word &&
        r.player2Word &&
        r.completedAt == null,
    )
    if (!ready) return
    if (processedRef.current.has(ready.id)) return

    const w1 = ready.player1Word!
    const w2 = ready.player2Word!
    const matched = wordsMatch(w1, w2)

    processedRef.current.add(ready.id)

    if (matched) {
      // Idempotent — both clients writing the same status/winningWord just
      // upserts the games row twice with the same values.
      const now = Date.now()
      void db.transact([
        db.tx.rounds[ready.id].update({ completedAt: now }),
        db.tx.games[gameId].update({
          status: 'won',
          winningWord: w1.trim(),
          updatedAt: now,
        }),
      ])
      return
    }

    const delay = isLeader ? REVEAL_HOLD_MS : FOLLOWER_FALLBACK_MS
    const readyId = ready.id
    const nextNumber = ready.roundNumber + 1
    const timer = setTimeout(() => {
      timersRef.current.delete(timer)
      // Bail if another client (typically the leader) already advanced.
      const latest = roundsRef.current
      const stillReady = latest.find((r) => r.id === readyId)
      if (stillReady?.completedAt != null) return
      const now = Date.now()
      const nextExists = latest.some((r) => r.roundNumber === nextNumber)
      if (nextExists) {
        void db.transact(db.tx.rounds[readyId].update({ completedAt: now }))
      } else {
        // Deterministic id keyed off the current round so leader and follower
        // upsert the same row if they happen to race.
        const nextId = deterministicUuid(`${readyId}:next`)
        void db.transact([
          db.tx.rounds[readyId].update({ completedAt: now }),
          db.tx.rounds[nextId]
            .update({
              roundNumber: nextNumber,
              player1Submitted: false,
              player2Submitted: false,
            })
            .link({ game: gameId }),
          db.tx.games[gameId].update({ updatedAt: now }),
        ])
      }
    }, delay)
    timersRef.current.add(timer)
  }, [gameId, status, isLeader, rounds])
}
