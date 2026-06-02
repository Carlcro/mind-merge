import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { id } from '@instantdb/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { db } from '../lib/instant'
import { UserPickerChip, useCurrentUserId } from '../features/auth/currentUser'
import { NotificationsBell } from '../features/notifications/NotificationsBell'
import { WinCelebration } from '../features/win/celebration'
import {
  Avatar,
  BackgroundAura,
  Halves,
  Word,
} from '../components/primitives'
import {
  ReactableWord,
  ReactionPills,
  type ReactionData,
  type TargetSlot,
} from '../features/reactions/ReactionBar'
import {
  notifyPartnerAlmost,
  notifyPartnerEnded,
  notifyPartnerReaction,
  notifyPartnerWin,
  notifyPartnerYourTurn,
} from '../features/notifications/triggers'
import { useGameResolution, wordsMatch } from '../features/game/resolver'

export const Route = createFileRoute('/game/$gameId')({
  component: GameView,
  loader: async ({ params }) => {
    if (typeof window === 'undefined') return
    // Pre-warm Instant's local cache so the GameBody's useQuery resolves
    // synchronously when the route mounts. Errors (offline, no connection)
    // are swallowed so the component still mounts and can show its own
    // error / empty state from useQuery.
    try {
      await db.queryOnce({
        games: {
          $: { where: { id: params.gameId } },
          player1: {},
          player2: {},
          rounds: { reactions: { fromUser: {} } },
        },
      })
    } catch {
      /* leave it to useQuery */
    }
  },
  pendingMs: 400,
  pendingComponent: GamePending,
})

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
  reactions?: ReactionData[]
}

type GamePlayer = {
  id: string
  displayName: string
  emoji?: string | null
  avatarTone?: string | null
}

type Game = {
  id: string
  status: string
  winningWord?: string | null
  player1: GamePlayer
  player2: GamePlayer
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <NotificationsBell />
        <UserPickerChip />
      </div>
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
      rounds: {
        reactions: {
          fromUser: {},
        },
      },
    },
  })

  const game = data?.games?.[0]
  // The route loader pre-warms Instant's cache, so on most navigations
  // useQuery resolves synchronously here and isLoading is already false.
  // The empty render covers the rare race where the cache wasn't primed
  // (e.g. the loader threw because we were offline at navigation time).
  if (isLoading) return null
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
        <span className="eyebrow">game not found</span>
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
    player1: {
      id: player1.id,
      displayName: player1.displayName,
      emoji: player1.emoji ?? null,
      avatarTone: player1.avatarTone ?? null,
    },
    player2: {
      id: player2.id,
      displayName: player2.displayName,
      emoji: player2.emoji ?? null,
      avatarTone: player2.avatarTone ?? null,
    },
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

function GamePending() {
  return (
    <div className="stage">
      <div className="stage-content" />
    </div>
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
  const ended = game.status === 'ended'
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

  useGameResolution({
    gameId: game.id,
    status: game.status,
    player1Id: game.player1.id,
    player2Id: game.player2.id,
    rounds,
    userId,
  })

  // Notification fired when the current user adds a reaction. The recipient
  // is always the other player in this game.
  const onReact = useCallback(
    (emoji: string) => {
      void notifyPartnerReaction({
        partnerUserId: opponent.id,
        fromName: me.displayName,
        emoji,
        gameId: game.id,
      })
    },
    [opponent.id, me.displayName, game.id],
  )

  if (won)
    return (
      <WonView
        game={game}
        history={completedRounds}
        userId={userId}
        opponentId={opponent.id}
        onReact={onReact}
      />
    )

  if (ended)
    return (
      <EndedView
        history={completedRounds}
        userId={userId}
        onReact={onReact}
      />
    )

  if (!currentRound) {
    return (
      <CenterMessage>
        <span className="eyebrow">no rounds yet — head back to the lobby</span>
      </CenterMessage>
    )
  }

  // Both players submitted, words are visible, resolution hasn't fired yet:
  // the leader is holding REVEAL_HOLD_MS so the moment can land.
  const revealing =
    currentRound.player1Submitted &&
    currentRound.player2Submitted &&
    !!currentRound.player1Word &&
    !!currentRound.player2Word &&
    currentRound.completedAt == null

  if (revealing) {
    return (
      <RevealView
        round={currentRound}
        opponent={opponent}
        isPlayer1={isPlayer1}
      />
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
      previousRound={previousRound}
      anchors={anchors}
      history={completedRounds}
      me={me}
      opponent={opponent}
      userId={userId}
      isPlayer1={isPlayer1}
      onReact={onReact}
    />
  )
}

// ─── End-game control: subtle chip that opens an inline confirm ─────────
// Sets game.status='ended' so neither player can keep submitting. Either
// player can trigger it; the other gets a notification + sees the EndedView.
function EndGameChip({
  gameId,
  meName,
  opponentId,
}: {
  gameId: string
  meName: string
  opponentId: string
}) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const end = async () => {
    setBusy(true)
    try {
      const now = Date.now()
      await db.transact(
        db.tx.games[gameId].update({ status: 'ended', updatedAt: now }),
      )
      void notifyPartnerEnded({
        partnerUserId: opponentId,
        fromName: meName,
        gameId,
      })
    } finally {
      setBusy(false)
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="chip"
        style={{ cursor: 'pointer' }}
      >
        end game
      </button>
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <span
        style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-dim)' }}
      >
        end game?
      </span>
      <button
        type="button"
        onClick={end}
        disabled={busy}
        className="chip pink"
        style={{ cursor: 'pointer' }}
      >
        {busy ? 'ending…' : 'yes, end'}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        disabled={busy}
        className="chip"
        style={{ cursor: 'pointer' }}
      >
        cancel
      </button>
    </div>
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
  me: GamePlayer
  opponent: GamePlayer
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
          gap: 8,
          marginTop: 6,
          marginBottom: 10,
        }}
      >
        <span className="eyebrow">round 01</span>
        <EndGameChip
          gameId={game.id}
          meName={me.displayName}
          opponentId={opponent.id}
        />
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
        {/* Tones are slot-based here (lilac=opponent, pink=you) — they
            visually mark "who is who", so we don't honor the user's chosen
            tone. Their emoji still rides along. */}
        <Avatar
          name={opponent.displayName}
          tone="lilac"
          size={40}
          emoji={opponent.emoji ?? undefined}
        />
        <span
          className="display-italic"
          style={{ fontSize: 22, color: 'var(--text-dim)' }}
        >
          ×
        </span>
        <Avatar
          name={me.displayName}
          tone="pink"
          size={40}
          emoji={me.emoji ?? undefined}
        />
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
          me={me}
          opponent={opponent}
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
  previousRound,
  anchors,
  history,
  me,
  opponent,
  userId,
  isPlayer1,
  onReact,
}: {
  game: Game
  round: Round
  previousRound: Round | null
  anchors: { a: string; b: string } | null
  history: Round[]
  me: GamePlayer
  opponent: GamePlayer
  userId: string
  isPlayer1: boolean
  onReact: (emoji: string) => void
}) {
  const meSubmitted = isPlayer1 ? round.player1Submitted : round.player2Submitted
  const themSubmitted = isPlayer1 ? round.player2Submitted : round.player1Submitted

  // history excluding the (now-revealed) most recent completed round, since
  // its anchors are already shown prominently in the central sticker.
  const olderHistory = history.slice(0, -1)
  const meAnchor = isPlayer1 ? anchors?.a : anchors?.b
  const themAnchor = isPlayer1 ? anchors?.b : anchors?.a
  // The anchor words live on the previous round, so reactions on them are
  // attached there. Slot follows absolute player slot, not the viewer side.
  const themAnchorSlot: TargetSlot = isPlayer1 ? 'player2' : 'player1'
  const meAnchorSlot: TargetSlot = isPlayer1 ? 'player1' : 'player2'
  const anchorReactions = previousRound?.reactions ?? []

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginTop: 6,
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Avatar
            name={opponent.displayName}
            tone="lilac"
            size={26}
            emoji={opponent.emoji ?? undefined}
          />
          <span style={{ fontSize: 14, fontWeight: 700 }}>
            {opponent.displayName.toLowerCase()} × you
          </span>
        </div>
        <EndGameChip
          gameId={game.id}
          meName={me.displayName}
          opponentId={opponent.id}
        />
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
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          minHeight: 0,
          justifyContent: olderHistory.length > 0 ? 'flex-start' : 'center',
        }}
      >
        {olderHistory.length > 0 && (
          <PathHistory
            rows={olderHistory}
            isPlayer1={isPlayer1}
            userId={userId}
            onReact={onReact}
          />
        )}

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
              {previousRound && themAnchor ? (
                <ReactableWord
                  roundId={previousRound.id}
                  reactions={anchorReactions}
                  currentUserId={userId}
                  targetSlot={themAnchorSlot}
                  popoverAlign="center"
                  onReact={onReact}
                >
                  <Word size={26} color="var(--lilac-300)">
                    {themAnchor}
                  </Word>
                </ReactableWord>
              ) : (
                <Word size={26} color="var(--lilac-300)">
                  {themAnchor ?? '…'}
                </Word>
              )}
              {previousRound && (
                <div style={{ marginTop: 6 }}>
                  <ReactionPills
                    roundId={previousRound.id}
                    reactions={anchorReactions}
                    currentUserId={userId}
                    targetSlot={themAnchorSlot}
                    align="center"
                    onReact={onReact}
                  />
                </div>
              )}
            </div>
            <Halves size={44} state="close" />
            <div style={{ textAlign: 'center', flex: 1 }}>
              <div className="eyebrow" style={{ fontSize: 9, marginBottom: 4 }}>
                you
              </div>
              {previousRound && meAnchor ? (
                <ReactableWord
                  roundId={previousRound.id}
                  reactions={anchorReactions}
                  currentUserId={userId}
                  targetSlot={meAnchorSlot}
                  popoverAlign="center"
                  onReact={onReact}
                >
                  <Word size={26} color="var(--pink-300)">
                    {meAnchor}
                  </Word>
                </ReactableWord>
              ) : (
                <Word size={26} color="var(--pink-300)">
                  {meAnchor ?? '…'}
                </Word>
              )}
              {previousRound && (
                <div style={{ marginTop: 6 }}>
                  <ReactionPills
                    roundId={previousRound.id}
                    reactions={anchorReactions}
                    currentUserId={userId}
                    targetSlot={meAnchorSlot}
                    align="center"
                    onReact={onReact}
                  />
                </div>
              )}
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
          me={me}
          opponent={opponent}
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

function PathHistory({
  rows,
  isPlayer1,
  userId,
  onReact,
}: {
  rows: Round[]
  isPlayer1: boolean
  userId: string
  onReact: (emoji: string) => void
}) {
  const listRef = useRef<HTMLDivElement>(null)
  // Keep the newest row in view when more rounds are added.
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [rows.length])
  if (rows.length === 0) return null

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
      }}
    >
      <div className="eyebrow" style={{ marginBottom: 8 }}>
        the path
      </div>
      <div
        ref={listRef}
        className="scroll-y"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          paddingRight: 4,
        }}
      >
        {rows.map((r, i) => {
          const recency = rows.length === 1 ? 1 : i / (rows.length - 1)
          const opacity = 0.6 + recency * 0.4
          const meWord = isPlayer1 ? r.player1Word : r.player2Word
          const themWord = isPlayer1 ? r.player2Word : r.player1Word
          // The slot a reaction targets is the absolute player slot, so the
          // reaction follows the word across both players' views. The "left"
          // word in the row is the opponent's; the "right" is yours.
          const leftSlot = isPlayer1 ? 'player2' : 'player1'
          const rightSlot = isPlayer1 ? 'player1' : 'player2'
          return (
            <div
              key={r.id}
              style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '4px 0',
                  opacity,
                }}
              >
                <ReactableWord
                  roundId={r.id}
                  reactions={r.reactions ?? []}
                  currentUserId={userId}
                  targetSlot={leftSlot}
                  popoverAlign="left"
                  onReact={onReact}
                >
                  <Word size={22} color="var(--lilac-300)">
                    {themWord ?? '?'}
                  </Word>
                </ReactableWord>
                <div
                  style={{
                    flex: 1,
                    height: 0,
                    borderTop: '1.5px dashed rgba(255,255,255,0.16)',
                  }}
                />
                <span
                  style={{
                    fontSize: 11,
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
                    height: 0,
                    borderTop: '1.5px dashed rgba(255,255,255,0.16)',
                  }}
                />
                <ReactableWord
                  roundId={r.id}
                  reactions={r.reactions ?? []}
                  currentUserId={userId}
                  targetSlot={rightSlot}
                  popoverAlign="right"
                  onReact={onReact}
                >
                  <Word size={22} color="var(--pink-300)">
                    {meWord ?? '?'}
                  </Word>
                </ReactableWord>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <ReactionPills
                  roundId={r.id}
                  reactions={r.reactions ?? []}
                  currentUserId={userId}
                  targetSlot={leftSlot}
                  align="left"
                  onReact={onReact}
                />
                <ReactionPills
                  roundId={r.id}
                  reactions={r.reactions ?? []}
                  currentUserId={userId}
                  targetSlot={rightSlot}
                  align="right"
                  onReact={onReact}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Submission field (shared between FirstWordA and GameA) ────────────
function SubmissionField({
  gameId,
  round,
  userId,
  isPlayer1,
  me,
  opponent,
  large = false,
  waitingLabel = null,
}: {
  gameId: string
  round: Round
  userId: string
  isPlayer1: boolean
  me: GamePlayer
  opponent: GamePlayer
  large?: boolean
  waitingLabel?: string | null
}) {
  const meSubmitted = isPlayer1 ? round.player1Submitted : round.player2Submitted
  const themSubmittedAtSubmit = isPlayer1
    ? round.player2Submitted
    : round.player1Submitted

  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const setDraftFormatted = (value: string) =>
    setDraft(
      value.length === 0
        ? value
        : value.charAt(0).toUpperCase() + value.slice(1).toLowerCase(),
    )
  const [localWord, setLocalWord] = useState(() =>
    readLocalWord(gameId, round.roundNumber, userId),
  )
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setDraft('')
    setIsEditing(false)
    setLocalWord(readLocalWord(gameId, round.roundNumber, userId))
  }, [gameId, round.roundNumber, userId])

  // On mobile, the on-screen keyboard can cover the submit button after the
  // input takes focus. Pull the button back into view once the keyboard has
  // had a moment to animate in.
  const handleInputFocus = () => {
    setTimeout(() => {
      buttonRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
    }, 300)
  }

  const cancelEdit = () => {
    setDraft('')
    setIsEditing(false)
  }

  const submit = async () => {
    const word = draft.trim()
    if (!word || submitting) return

    // Re-saving the same word after entering edit mode is a no-op — drop
    // back to the waiting display without a transaction.
    if (isEditing && word.toLowerCase() === localWord.trim().toLowerCase()) {
      cancelEdit()
      return
    }

    const wasSubmitted = meSubmitted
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
      setIsEditing(false)

      // Skip notifications when this is just an update to an already-
      // submitted word: the "your turn" ping fired on the original submit,
      // and the opponent can't have submitted yet (otherwise the parent
      // would have transitioned to RevealView and this field unmounted).
      if (wasSubmitted) return

      // Notifications follow the action: whoever submits notifies the other
      // player. First submitter → "your turn". Second submitter → "almost" or
      // "win" (we know the outcome because both words exist now). Doing it
      // here, instead of from the leader's resolver, ensures the WAITING
      // player always gets the ping — the resolver targeted the leader's
      // opponent, which silently dropped notifications when the leader
      // happened to submit first.
      if (!themSubmittedAtSubmit) {
        void notifyPartnerYourTurn({
          partnerUserId: opponent.id,
          fromName: me.displayName,
          gameId,
        })
      } else {
        // Re-fetch the round: perms hide both words until both have submitted,
        // so the partner's word only becomes readable to us after our own
        // submit lands.
        void (async () => {
          try {
            const fresh = await db.queryOnce({
              rounds: { $: { where: { id: round.id } } },
            })
            const r = fresh.data?.rounds?.[0]
            const themWord = isPlayer1 ? r?.player2Word : r?.player1Word
            if (themWord && wordsMatch(word, themWord)) {
              await notifyPartnerWin({
                partnerUserId: opponent.id,
                fromName: me.displayName,
                word: word.trim(),
                gameId,
              })
            } else {
              await notifyPartnerAlmost({
                partnerUserId: opponent.id,
                fromName: me.displayName,
                gameId,
                roundNumber: round.roundNumber + 1,
              })
            }
          } catch (e) {
            if (typeof console !== 'undefined') {
              console.warn('mind-merge: post-submit notify failed', e)
            }
          }
        })()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const startEdit = () => {
    setDraft(localWord)
    setIsEditing(true)
  }

  // Submitted but opponent hasn't — let the player change their mind. Once
  // the opponent submits, the parent transitions to RevealView and this
  // field unmounts, ending the editing window.
  if (meSubmitted && !isEditing) {
    if (large) {
      return (
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              width: '100%',
              borderBottom: '3px solid var(--pink-400)',
              paddingBottom: 14,
              textAlign: 'center',
            }}
          >
            <span
              className="display-italic"
              style={{ fontSize: 42, color: 'var(--paper)' }}
            >
              {localWord || '…'}
            </span>
          </div>
          <button
            type="button"
            onClick={startEdit}
            className="chip"
            style={{ cursor: 'pointer' }}
          >
            change my word
          </button>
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
        <button
          type="button"
          onClick={startEdit}
          className="chip"
          style={{ cursor: 'pointer' }}
        >
          edit
        </button>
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') submit()
    else if (e.key === 'Escape' && isEditing) cancelEdit()
  }

  const submitLabel = isEditing
    ? submitting
      ? 'updating…'
      : 'update'
    : large
      ? submitting
        ? 'submitting…'
        : 'submit'
      : submitting
        ? 'guessing…'
        : 'guess'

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
            onChange={(e) => setDraftFormatted(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={handleInputFocus}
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
        </div>
        <button
          ref={buttonRef}
          type="button"
          className="btn btn-primary btn-large"
          onClick={submit}
          disabled={!draft.trim() || submitting}
          style={{ marginTop: 24, alignSelf: 'stretch' }}
        >
          {submitLabel}
        </button>
        {isEditing && (
          <button
            type="button"
            onClick={cancelEdit}
            disabled={submitting}
            className="chip"
            style={{ marginTop: 12, cursor: 'pointer' }}
          >
            cancel
          </button>
        )}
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
          onKeyDown={handleKeyDown}
          onFocus={handleInputFocus}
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
        {isEditing && (
          <button
            type="button"
            onClick={cancelEdit}
            disabled={submitting}
            className="chip"
            style={{ cursor: 'pointer' }}
          >
            cancel
          </button>
        )}
      </div>
      <button
        ref={buttonRef}
        type="button"
        className="btn btn-primary"
        onClick={submit}
        disabled={!draft.trim() || submitting}
        style={{ width: '100%', marginTop: 14 }}
      >
        {submitLabel}
      </button>
    </>
  )
}

// ─── Reveal view: the "almost!" beat between submission and next round ─
// Both players see this for ~REVEAL_HOLD_MS while the leader holds the
// resolver. The moment is layered:
//   • opponent's word fades up first, yours follows ~180ms behind
//   • the brain rushes to almost-merged then bounces back to "close"
//     (echoes the welcome screen vocabulary, but stops short of merging)
//   • a soft pink "spark" pulses through the brain at peak
//   • a hand-painted "almost!" + a one-line hint settle in below
// Copy varies per round (deterministic by round.id) so repeat rounds in
// the same game feel a little different each time.
const REVEAL_HEADLINES = [
  'almost!',
  'so close.',
  'not quite.',
  'keep going!',
  'between these…',
]
const REVEAL_HINTS = [
  'one more round.',
  'closer than before.',
  'the path continues.',
  "let's keep merging.",
  'find what lives between.',
]

function pickStable<T>(seed: string, options: readonly T[], salt: number): T {
  let h = 2166136261 >>> 0
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h = (h ^ Math.imul(salt, 2654435761)) >>> 0
  return options[h % options.length]!
}

function RevealView({
  round,
  opponent,
  isPlayer1,
}: {
  round: Round
  opponent: GamePlayer
  isPlayer1: boolean
}) {
  const meWord = isPlayer1 ? round.player1Word ?? '' : round.player2Word ?? ''
  const themWord = isPlayer1 ? round.player2Word ?? '' : round.player1Word ?? ''

  const headline = useMemo(
    () => pickStable(round.id, REVEAL_HEADLINES, 1),
    [round.id],
  )
  const hint = useMemo(() => pickStable(round.id, REVEAL_HINTS, 7), [round.id])

  const progress = useRevealBrainProgress()

  return (
    <div className="reveal-view">
      <div className="reveal-eyebrow">{headline}</div>
      <div className="reveal-row">
        <div className="reveal-word-cell reveal-word-them">
          <div className="reveal-author">{opponent.displayName.toLowerCase()}</div>
          <Word size={42} color="var(--lilac-300)">
            {themWord}
          </Word>
        </div>
        <div className="reveal-brain">
          <Halves size={140} progress={progress} />
          <span className="reveal-spark" aria-hidden />
        </div>
        <div className="reveal-word-cell reveal-word-me">
          <div className="reveal-author">you</div>
          <Word size={42} color="var(--pink-300)">
            {meWord}
          </Word>
        </div>
      </div>
      <div className="reveal-hint">{hint}</div>
    </div>
  )
}

// rAF-driven brain timeline for the reveal.
//   0 – 250ms: held apart while the words fade in
// 250 – 800ms: rush from apart → almost-merged (0 → 0.92)
// 800 –1000ms: hold at the peak — this is the "spark" moment
//1000 –1300ms: bounce back to "close" (0.92 → 0.70)
// 1300ms+:    settle at close
function useRevealBrainProgress() {
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const easeInOut = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    const tick = (now: number) => {
      const t = now - start
      let v: number
      if (t < 250) v = 0
      else if (t < 800) v = easeInOut((t - 250) / 550) * 0.92
      else if (t < 1000) v = 0.92
      else if (t < 1300) v = 0.92 - easeInOut((t - 1000) / 300) * 0.22
      else v = 0.7
      setP(v)
      if (t < 1400) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return p
}

// ─── Win view: choreographed merge celebration ─────────────────────────
function WonView({
  game,
  history,
  userId,
  opponentId,
  onReact,
}: {
  game: Game
  history: Round[]
  userId: string
  opponentId: string
  onReact: (emoji: string) => void
}) {
  return (
    <>
      <BackgroundAura variant="win" />
      <WinCelebration game={game} history={history} />
      <PlayAgainButton currentUserId={userId} opponentId={opponentId} />
      <PathView history={history} userId={userId} onReact={onReact} />
    </>
  )
}

// Creates a fresh game with the same opponent (current user as player1) and
// navigates straight into it. Both players seeing the win can each tap this —
// they'll end up with two parallel games started by either side, which is
// fine: both show in the lobby's active list.
function PlayAgainButton({
  currentUserId,
  opponentId,
}: {
  currentUserId: string
  opponentId: string
}) {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  const create = async () => {
    if (creating) return
    setCreating(true)
    try {
      const gameId = id()
      const roundId = id()
      const now = Date.now()
      await db.transact([
        db.tx.games[gameId]
          .update({
            status: 'active',
            createdAt: now,
            updatedAt: now,
          })
          .link({ player1: currentUserId, player2: opponentId }),
        db.tx.rounds[roundId]
          .update({
            roundNumber: 1,
            player1Submitted: false,
            player2Submitted: false,
          })
          .link({ game: gameId }),
      ])
      navigate({ to: '/game/$gameId', params: { gameId } })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="win-play-again">
      <button
        type="button"
        className="btn btn-primary btn-large"
        onClick={create}
        disabled={creating}
        style={{ width: '100%' }}
      >
        {creating ? 'starting…' : 'play again'}
      </button>
    </div>
  )
}

// ─── Ended view: a player gave up before the merge happened ─────────────
// Calm, neutral counterpart to WonView — no celebration, just the path
// they walked together and an invitation to start something new.
function EndedView({
  history,
  userId,
  onReact,
}: {
  history: Round[]
  userId: string
  onReact: (emoji: string) => void
}) {
  return (
    <>
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 18,
          padding: '24px 0',
        }}
      >
        <Halves size={120} state="apart" />
        <div>
          <div className="eyebrow" style={{ color: 'var(--lilac-300)' }}>
            game ended
          </div>
          <h1 className="display" style={{ fontSize: 36, margin: '8px 0 0' }}>
            no merge{' '}
            <span
              className="display-italic"
              style={{ color: 'var(--lilac-400)', fontSize: 44 }}
            >
              this time.
            </span>
          </h1>
        </div>
        <p
          style={{
            margin: 0,
            fontSize: 13,
            color: 'var(--text-dim)',
            maxWidth: 240,
            lineHeight: 1.5,
          }}
        >
          {history.length === 0
            ? 'no rounds played.'
            : `${history.length} ${history.length === 1 ? 'round' : 'rounds'} together — start a new one when you're ready.`}
        </p>
      </div>
      {history.length > 0 && (
        <PathView history={history} userId={userId} onReact={onReact} />
      )}
    </>
  )
}

function PathView({
  history,
  userId,
  onReact,
}: {
  history: Round[]
  userId: string
  onReact: (emoji: string) => void
}) {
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
              wordsMatch(r.player1Word, r.player2Word)
            return (
              <div
                key={r.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  padding: '9px 0',
                }}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: 10 }}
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
                  <ReactableWord
                    roundId={r.id}
                    reactions={r.reactions ?? []}
                    currentUserId={userId}
                    targetSlot="player1"
                    popoverAlign="left"
                    onReact={onReact}
                  >
                    <Word
                      size={20}
                      color={merged ? 'var(--pink-300)' : 'var(--lilac-300)'}
                    >
                      {r.player1Word ?? '?'}
                    </Word>
                  </ReactableWord>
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
                  <ReactableWord
                    roundId={r.id}
                    reactions={r.reactions ?? []}
                    currentUserId={userId}
                    targetSlot="player2"
                    popoverAlign="right"
                    onReact={onReact}
                  >
                    <Word
                      size={20}
                      color={merged ? 'var(--pink-300)' : 'var(--lilac-300)'}
                    >
                      {r.player2Word ?? '?'}
                    </Word>
                  </ReactableWord>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10,
                    paddingLeft: 28,
                  }}
                >
                  <ReactionPills
                    roundId={r.id}
                    reactions={r.reactions ?? []}
                    currentUserId={userId}
                    targetSlot="player1"
                    align="left"
                    onReact={onReact}
                  />
                  <ReactionPills
                    roundId={r.id}
                    reactions={r.reactions ?? []}
                    currentUserId={userId}
                    targetSlot="player2"
                    align="right"
                    onReact={onReact}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

