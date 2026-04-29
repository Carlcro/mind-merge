import { createFileRoute, Link } from '@tanstack/react-router'
import { id } from '@instantdb/react'
import { useEffect, useMemo, useState } from 'react'
import { db } from '../lib/instant'
import { UserPickerChip, useCurrentUserId } from '../features/auth/currentUser'
import {
  Avatar,
  BackgroundAura,
  Halves,
  Word,
} from '../components/primitives'

export const Route = createFileRoute('/game/$gameId')({ component: GameView })

const norm = (s: string) => s.trim().toLowerCase()

// localStorage cache so a player can see their own pre-reveal word in the UI
// (the DB hides it from everyone until both submit). When auth lands and field
// rules can compare auth.id to the player slot, this cache can be deleted.
const localWordKey = (gameId: string, roundNumber: number, userId: string) =>
  `mindMerge.localWord.${gameId}.${roundNumber}.${userId}`
const readLocalWord = (gameId: string, roundNumber: number, userId: string) => {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(localWordKey(gameId, roundNumber, userId)) ?? ''
  } catch {
    return ''
  }
}
const writeLocalWord = (
  gameId: string,
  roundNumber: number,
  userId: string,
  word: string,
) => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(localWordKey(gameId, roundNumber, userId), word)
  } catch {
    /* ignore */
  }
}

type Round = {
  id: string
  roundNumber: number
  player1Word?: string | null
  player2Word?: string | null
  player1Submitted: boolean
  player2Submitted: boolean
  completedAt?: number | null
}

type Game = {
  id: string
  status: string
  winningWord?: string | null
  player1: { id: string; displayName: string }
  player2: { id: string; displayName: string }
}

function GameView() {
  const { gameId } = Route.useParams()
  const userId = useCurrentUserId()

  return (
    <div className="stage">
      <div className="stage-content">
        <TopBar />
        {userId ? (
          <GameBody gameId={gameId} userId={userId} />
        ) : (
          <NoUserMsg />
        )}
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
      <Link
        to="/"
        style={{
          fontSize: 22,
          color: 'var(--text-dim)',
          textDecoration: 'none',
          fontWeight: 700,
        }}
      >
        ←
      </Link>
      <UserPickerChip />
    </div>
  )
}

function NoUserMsg() {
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
      pick a user up there ↗ to play.
    </div>
  )
}

function GameBody({ gameId, userId }: { gameId: string; userId: string }) {
  const { data, isLoading, error } = db.useQuery({
    games: {
      $: { where: { id: gameId } },
      player1: {},
      player2: {},
      rounds: {},
    },
  })

  const game = data?.games?.[0]
  if (isLoading) {
    return (
      <CenterMessage>
        <span className="eyebrow">loading…</span>
      </CenterMessage>
    )
  }
  if (error) {
    return (
      <CenterMessage>
        <span style={{ color: '#f8b6b6' }}>{error.message}</span>
      </CenterMessage>
    )
  }
  if (!game) {
    return (
      <CenterMessage>
        <span className="eyebrow">game not found</span>
      </CenterMessage>
    )
  }

  const player1 = game.player1
  const player2 = game.player2
  if (!player1 || !player2) {
    return (
      <CenterMessage>
        <span className="eyebrow">missing players</span>
      </CenterMessage>
    )
  }

  const isPlayer1 = player1.id === userId
  const isPlayer2 = player2.id === userId
  if (!isPlayer1 && !isPlayer2) {
    return (
      <CenterMessage>
        <span className="eyebrow" style={{ marginBottom: 10 }}>
          you're not in this game
        </span>
        <span style={{ fontSize: 14, color: 'var(--text-dim)' }}>
          switch to {player1.displayName} or {player2.displayName} up there ↗
        </span>
      </CenterMessage>
    )
  }

  const rounds = [...(game.rounds ?? [])].sort(
    (a, b) => a.roundNumber - b.roundNumber,
  )
  const safeGame: Game = {
    id: game.id,
    status: game.status,
    winningWord: game.winningWord ?? null,
    player1: { id: player1.id, displayName: player1.displayName },
    player2: { id: player2.id, displayName: player2.displayName },
  }

  return (
    <GameInner
      game={safeGame}
      rounds={rounds}
      userId={userId}
      isPlayer1={isPlayer1}
    />
  )
}

function CenterMessage({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      {children}
    </div>
  )
}

function GameInner({
  game,
  rounds,
  userId,
  isPlayer1,
}: {
  game: Game
  rounds: Round[]
  userId: string
  isPlayer1: boolean
}) {
  const me = isPlayer1 ? game.player1 : game.player2
  const opponent = isPlayer1 ? game.player2 : game.player1
  const won = game.status === 'won'
  const currentRound = rounds[rounds.length - 1] ?? null
  const previousRound = rounds.length >= 2 ? rounds[rounds.length - 2] : null
  const completedRounds = rounds.filter((r) => r.completedAt != null)

  const anchors = useMemo(() => {
    if (!previousRound) return null
    if (previousRound.player1Word && previousRound.player2Word) {
      return { a: previousRound.player1Word, b: previousRound.player2Word }
    }
    return null
  }, [previousRound])

  // Resolution: when current round flips to complete, exactly one client (the
  // "leader") computes win or creates the next round. Leader = player whose
  // userId sorts lower — deterministic across both clients with no coordination.
  const leaderId =
    game.player1.id < game.player2.id ? game.player1.id : game.player2.id
  const isLeader = userId === leaderId
  useResolution({ game, rounds, isLeader })

  if (won) return <WonView game={game} history={completedRounds} userId={userId} />

  if (!currentRound) {
    return (
      <CenterMessage>
        <span className="eyebrow">no rounds yet — head back to the lobby</span>
      </CenterMessage>
    )
  }

  if (currentRound.roundNumber === 1) {
    return (
      <FirstWordScreen
        game={game}
        round={currentRound}
        me={me}
        opponent={opponent}
        userId={userId}
        isPlayer1={isPlayer1}
      />
    )
  }

  return (
    <ActiveRoundScreen
      game={game}
      round={currentRound}
      anchors={anchors}
      history={completedRounds}
      opponent={opponent}
      userId={userId}
      isPlayer1={isPlayer1}
    />
  )
}

// ─── First-round screen (FirstWordA layout) ─────────────────────────────
function FirstWordScreen({
  game,
  round,
  me,
  opponent,
  userId,
  isPlayer1,
}: {
  game: Game
  round: Round
  me: { id: string; displayName: string }
  opponent: { id: string; displayName: string }
  userId: string
  isPlayer1: boolean
}) {
  const meSubmitted = isPlayer1 ? round.player1Submitted : round.player2Submitted
  const themSubmitted = isPlayer1 ? round.player2Submitted : round.player1Submitted

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 6,
          marginBottom: 10,
        }}
      >
        <span className="eyebrow">round 01</span>
        <span className="eyebrow" style={{ color: 'var(--text-faint)' }}>
          first word
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          margin: '12px 0 4px',
        }}
      >
        <Avatar name={opponent.displayName} tone="lilac" size={40} />
        <span
          className="display-italic"
          style={{ fontSize: 22, color: 'var(--text-dim)' }}
        >
          ×
        </span>
        <Avatar name={me.displayName} tone="pink" size={40} />
      </div>
      <div style={{ textAlign: 'center' }}>
        <div className="eyebrow">
          {opponent.displayName.toLowerCase()} × you
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          gap: 28,
          padding: '24px 0',
        }}
      >
        <h1 className="display" style={{ margin: 0, fontSize: 40 }}>
          write the
          <br />
          <span
            className="display-italic"
            style={{ color: 'var(--pink-400)', fontSize: 54 }}
          >
            first word!
          </span>
        </h1>

        <SubmissionField
          gameId={game.id}
          round={round}
          userId={userId}
          isPlayer1={isPlayer1}
          large
        />

        <p
          style={{
            margin: 0,
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--text-dim)',
            maxWidth: 240,
            lineHeight: 1.5,
          }}
        >
          {meSubmitted
            ? themSubmitted
              ? 'revealing…'
              : `waiting for ${opponent.displayName.toLowerCase()}…`
            : 'any word — don’t think too hard 🙃'}
        </p>
      </div>
    </>
  )
}

// ─── Round 2+ screen (GameA layout) ────────────────────────────────────
function ActiveRoundScreen({
  game,
  round,
  anchors,
  history,
  opponent,
  userId,
  isPlayer1,
}: {
  game: Game
  round: Round
  anchors: { a: string; b: string } | null
  history: Round[]
  opponent: { id: string; displayName: string }
  userId: string
  isPlayer1: boolean
}) {
  const meSubmitted = isPlayer1 ? round.player1Submitted : round.player2Submitted
  const themSubmitted = isPlayer1 ? round.player2Submitted : round.player1Submitted

  // history excluding the (now-revealed) most recent completed round, since
  // its anchors are already shown prominently in the central sticker.
  const olderHistory = history.slice(0, -1)
  const meAnchor = isPlayer1 ? anchors?.a : anchors?.b
  const themAnchor = isPlayer1 ? anchors?.b : anchors?.a

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 6,
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar name={opponent.displayName} tone="lilac" size={26} />
          <span style={{ fontSize: 14, fontWeight: 700 }}>
            {opponent.displayName.toLowerCase()} × you
          </span>
        </div>
        <span className="chip">round {round.roundNumber}</span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 18,
        }}
      >
        <span className="eyebrow">round</span>
        <span className="display" style={{ fontSize: 32 }}>
          {String(round.roundNumber).padStart(2, '0')}
        </span>
        <RoundProgress current={round.roundNumber} />
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        <HistoryStack history={olderHistory} isPlayer1={isPlayer1} />

        <div
          className="sticker"
          style={{
            padding: '18px 16px',
            marginTop: 8,
            background: 'rgba(241,197,203,0.08)',
            borderColor: 'var(--pink-400)',
            boxShadow: '3px 3px 0 var(--pink-400)',
            transform: 'rotate(-0.5deg)',
          }}
        >
          <div
            className="eyebrow"
            style={{
              color: 'var(--pink-300)',
              textAlign: 'center',
              marginBottom: 12,
            }}
          >
            find what's between!
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div className="eyebrow" style={{ fontSize: 9, marginBottom: 4 }}>
                {opponent.displayName.toLowerCase()}
              </div>
              <Word size={26} color="var(--lilac-300)">
                {themAnchor ?? '…'}
              </Word>
            </div>
            <Halves size={44} state="close" />
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div className="eyebrow" style={{ fontSize: 9, marginBottom: 4 }}>
                you
              </div>
              <Word size={26} color="var(--pink-300)">
                {meAnchor ?? '…'}
              </Word>
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <SubmissionField
          gameId={game.id}
          round={round}
          userId={userId}
          isPlayer1={isPlayer1}
          waitingLabel={
            meSubmitted
              ? themSubmitted
                ? 'revealing…'
                : `waiting · ${opponent.displayName.toLowerCase()}`
              : null
          }
        />
      </div>
    </>
  )
}

function RoundProgress({ current }: { current: number }) {
  // Show up to 5 dashes ending at current, lit pink.
  const total = Math.min(5, current)
  return (
    <div style={{ flex: 1, display: 'flex', gap: 4, marginLeft: 8 }}>
      {Array.from({ length: total }).map((_, i) => {
        const isCurrent = i === total - 1
        return (
          <div
            key={i}
            style={{
              flex: 1,
              height: 5,
              borderRadius: 3,
              background: isCurrent ? 'var(--pink-400)' : 'var(--lilac-400)',
              opacity: isCurrent ? 1 : 0.4,
            }}
          />
        )
      })}
    </div>
  )
}

function HistoryStack({
  history,
  isPlayer1,
}: {
  history: Round[]
  isPlayer1: boolean
}) {
  if (history.length === 0) return null
  // Show last 4 visible rounds, dimmed by recency.
  const visible = history.slice(-4)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {visible.map((r, i) => {
        const opacity = 0.4 + i * 0.08
        const meWord = isPlayer1 ? r.player1Word : r.player2Word
        const themWord = isPlayer1 ? r.player2Word : r.player1Word
        return (
          <div
            key={r.id}
            style={{ display: 'flex', alignItems: 'center', gap: 8, opacity }}
          >
            <Word size={20} color="var(--lilac-300)">
              {themWord ?? '?'}
            </Word>
            <div
              style={{
                flex: 1,
                height: 1.5,
                background: 'var(--line)',
                borderRadius: 1,
              }}
            />
            <span
              style={{
                fontSize: 10,
                fontWeight: 800,
                color: 'var(--text-faint)',
                fontFamily: 'var(--mono)',
              }}
            >
              {String(r.roundNumber).padStart(2, '0')}
            </span>
            <div
              style={{
                flex: 1,
                height: 1.5,
                background: 'var(--line)',
                borderRadius: 1,
              }}
            />
            <Word size={20} color="var(--pink-300)">
              {meWord ?? '?'}
            </Word>
          </div>
        )
      })}
    </div>
  )
}

// ─── Submission field (shared between FirstWordA and GameA) ────────────
function SubmissionField({
  gameId,
  round,
  userId,
  isPlayer1,
  large = false,
  waitingLabel = null,
}: {
  gameId: string
  round: Round
  userId: string
  isPlayer1: boolean
  large?: boolean
  waitingLabel?: string | null
}) {
  const meSubmitted = isPlayer1 ? round.player1Submitted : round.player2Submitted

  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [localWord, setLocalWord] = useState(() =>
    readLocalWord(gameId, round.roundNumber, userId),
  )

  useEffect(() => {
    setDraft('')
    setLocalWord(readLocalWord(gameId, round.roundNumber, userId))
  }, [gameId, round.roundNumber, userId])

  const submit = async () => {
    const word = draft.trim()
    if (!word || submitting) return
    setSubmitting(true)
    try {
      writeLocalWord(gameId, round.roundNumber, userId, word)
      setLocalWord(word)
      const update: Partial<Round> = isPlayer1
        ? { player1Word: word, player1Submitted: true }
        : { player2Word: word, player2Submitted: true }
      await db.transact(
        db.tx.rounds[round.id].update(update as Record<string, unknown>),
      )
      await db.transact(db.tx.games[gameId].update({ updatedAt: Date.now() }))
      setDraft('')
    } finally {
      setSubmitting(false)
    }
  }

  if (meSubmitted) {
    if (large) {
      return (
        <div
          style={{
            width: '100%',
            borderBottom: '3px solid var(--pink-400)',
            paddingBottom: 14,
          }}
        >
          <span
            className="display-italic"
            style={{ fontSize: 42, color: 'var(--paper)' }}
          >
            {localWord || '…'}
          </span>
        </div>
      )
    }
    return (
      <div
        style={{
          padding: '14px 4px',
          borderBottom: '3px solid var(--pink-400)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span
          className="display-italic"
          style={{ fontSize: 30, color: 'var(--paper)' }}
        >
          {localWord || '(submitted)'}
        </span>
        <div style={{ flex: 1 }} />
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--text-dim)',
          }}
        >
          {waitingLabel ?? 'waiting…'}
        </span>
      </div>
    )
  }

  if (large) {
    return (
      <>
        <div
          style={{
            width: '100%',
            borderBottom: '3px solid var(--pink-400)',
            paddingBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit()
            }}
            placeholder="…"
            autoFocus
            disabled={submitting}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              fontFamily: 'var(--hand)',
              fontSize: 42,
              color: 'var(--paper)',
              textAlign: 'center',
              padding: 0,
              minWidth: 0,
            }}
          />
          <span
            aria-hidden
            style={{
              display: 'inline-block',
              width: 3,
              height: 36,
              background: 'var(--pink-400)',
              marginLeft: 4,
              animation: 'pulseRing 0s', // keep static
            }}
          />
        </div>
        <button
          type="button"
          className="btn btn-primary btn-large"
          onClick={submit}
          disabled={!draft.trim() || submitting}
          style={{ marginTop: 24, alignSelf: 'stretch' }}
        >
          {submitting ? 'submitting…' : 'submit →'}
        </button>
      </>
    )
  }

  return (
    <>
      <div
        style={{
          padding: '8px 4px',
          borderBottom: '3px solid var(--pink-400)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
          }}
          autoFocus
          disabled={submitting}
          placeholder="your guess"
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            fontFamily: 'var(--hand)',
            fontSize: 30,
            color: 'var(--paper)',
            padding: 0,
          }}
        />
      </div>
      <button
        type="button"
        className="btn btn-primary"
        onClick={submit}
        disabled={!draft.trim() || submitting}
        style={{ width: '100%', marginTop: 14 }}
      >
        {submitting ? 'guessing…' : 'guess →'}
      </button>
    </>
  )
}

// ─── Win view (WinA layout) ────────────────────────────────────────────
function WonView({
  game,
  history,
  userId: _userId,
}: {
  game: Game
  history: Round[]
  userId: string
}) {
  return (
    <>
      <BackgroundAura variant="win" />
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 24,
          textAlign: 'center',
          padding: '24px 0',
        }}
      >
        <div className="bounce">
          <Halves size={140} state="merged" />
        </div>
        <div>
          <div
            className="eyebrow"
            style={{ color: 'var(--pink-300)', marginBottom: 10 }}
          >
            you merged!
          </div>
          <h1
            className="display-italic"
            style={{
              fontSize: 80,
              margin: 0,
              lineHeight: 0.95,
              color: 'var(--pink-400)',
            }}
          >
            {(game.winningWord ?? '').toLowerCase() || '?'}!
          </h1>
        </div>
        <div
          style={{
            display: 'flex',
            gap: 18,
            fontFamily: 'var(--mono)',
            fontSize: 13,
            fontWeight: 700,
            color: 'var(--text-dim)',
          }}
        >
          <span>
            {history.length} {history.length === 1 ? 'round' : 'rounds'}
          </span>
          <span>·</span>
          <span>
            {game.player1.displayName.toLowerCase()} &{' '}
            {game.player2.displayName.toLowerCase()}
          </span>
        </div>
      </div>
      <PathView history={history} />
      <Link
        to="/"
        className="btn btn-primary btn-large"
        style={{ marginTop: 14, textDecoration: 'none' }}
      >
        back to lobby
      </Link>
    </>
  )
}

function PathView({ history }: { history: Round[] }) {
  const [open, setOpen] = useState(false)
  if (history.length === 0) return null
  const reversed = [...history].sort((a, b) => a.roundNumber - b.roundNumber)
  return (
    <div className="surf" style={{ padding: 12 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          width: '100%',
          background: 'transparent',
          border: 'none',
          color: 'var(--text-dim)',
          fontFamily: 'var(--sans)',
          fontWeight: 800,
          fontSize: 11,
          letterSpacing: '0.04em',
          textTransform: 'lowercase',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          padding: 4,
        }}
      >
        <span>the path · {history.length}</span>
        <span>{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            marginTop: 8,
          }}
        >
          {reversed.map((r) => {
            const merged =
              !!r.player1Word &&
              !!r.player2Word &&
              norm(r.player1Word) === norm(r.player2Word)
            return (
              <div
                key={r.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 0',
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: 'var(--text-faint)',
                    fontFamily: 'var(--mono)',
                    width: 20,
                  }}
                >
                  {String(r.roundNumber).padStart(2, '0')}
                </span>
                <Word
                  size={20}
                  color={
                    merged ? 'var(--pink-300)' : 'var(--lilac-300)'
                  }
                >
                  {r.player1Word ?? '?'}
                </Word>
                <div
                  style={{
                    flex: 1,
                    height: 0,
                    borderTop: merged
                      ? '3px solid var(--pink-400)'
                      : '1.5px dashed var(--line)',
                  }}
                />
                {merged ? <span style={{ fontSize: 16 }}>✦</span> : null}
                <div
                  style={{
                    flex: 1,
                    height: 0,
                    borderTop: merged
                      ? '3px solid var(--pink-400)'
                      : '1.5px dashed var(--line)',
                  }}
                />
                <Word
                  size={20}
                  color={
                    merged ? 'var(--pink-300)' : 'var(--lilac-300)'
                  }
                >
                  {r.player2Word ?? '?'}
                </Word>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Resolver: leader runs win-or-next-round ───────────────────────────
function useResolution({
  game,
  rounds,
  isLeader,
}: {
  game: Game
  rounds: Round[]
  isLeader: boolean
}) {
  useEffect(() => {
    if (!isLeader) return
    if (game.status === 'won') return

    const ready = rounds.find(
      (r) =>
        r.player1Submitted &&
        r.player2Submitted &&
        r.player1Word &&
        r.player2Word &&
        r.completedAt == null,
    )
    if (!ready) return

    const w1 = ready.player1Word!
    const w2 = ready.player2Word!
    const matched = norm(w1) === norm(w2)
    const now = Date.now()

    if (matched) {
      void db.transact([
        db.tx.rounds[ready.id].update({ completedAt: now }),
        db.tx.games[game.id].update({
          status: 'won',
          winningWord: w1.trim(),
          updatedAt: now,
        }),
      ])
    } else {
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
            .link({ game: game.id }),
          db.tx.games[game.id].update({ updatedAt: now }),
        ])
      }
    }
  }, [game.id, game.status, isLeader, rounds])
}
