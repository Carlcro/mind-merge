// Round resolver — runs on the leader (lower-id player) for an active game.
// When both players have submitted, either marks the game as won (matching
// words) or, after REVEAL_HOLD_MS, completes the round and creates the next
// one. Pulled out of GameView so the lobby can keep games progressing while
// the leader is sitting on the home screen.
//
// Notifications are NOT sent from here — the second submitter sends the
// "almost" / "win" notification at submit time. Doing that from the resolver
// targeted the leader's opponent regardless of who was waiting, which left
// the leader with zero pings whenever they submitted first.

import { useEffect, useRef } from 'react'
import { id } from '@instantdb/react'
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

  useEffect(() => {
    return () => {
      for (const t of timersRef.current) clearTimeout(t)
      timersRef.current.clear()
    }
  }, [])

  useEffect(() => {
    if (!isLeader) return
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

    const timer = setTimeout(() => {
      timersRef.current.delete(timer)
      const now = Date.now()
      const nextNumber = ready.roundNumber + 1
      const nextExists = rounds.some((r) => r.roundNumber === nextNumber)
      if (nextExists) {
        void db.transact(db.tx.rounds[ready.id].update({ completedAt: now }))
      } else {
        const nextId = id()
        void db.transact([
          db.tx.rounds[ready.id].update({ completedAt: now }),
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
    }, REVEAL_HOLD_MS)
    timersRef.current.add(timer)
  }, [gameId, status, isLeader, rounds])
}
