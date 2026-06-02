import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { id } from '@instantdb/react'
import { useMemo, useState } from 'react'
import { db } from '../lib/instant'
import {
  UserPickerChip,
  useCurrentUser,
} from '../features/auth/currentUser'
import { NotificationsBell } from '../features/notifications/NotificationsBell'
import { NotificationsCoach } from '../features/notifications/NotificationsCoach'
import {
  Avatar,
  Halves,
  Word,
  avatarPropsFor,
} from '../components/primitives'
import {
  acceptFriendRequest,
  declineFriendRequest,
  sendFriendRequest,
  useFriendships,
  type FriendUser,
  type IncomingRequest,
} from '../features/friends/useFriendships'
import { useGameResolution } from '../features/game/resolver'
import { warmCurrentUserGames } from '../features/auth/loaderWarm'

export const Route = createFileRoute('/')({
  component: Lobby,
  loader: async () => {
    await warmCurrentUserGames()
  },
  // Hold the previous page during navigation; only show the pending fallback
  // if the loader genuinely takes a beat. With Instant's local cache this is
  // usually instant on revisits, so the pending UI never appears.
  pendingMs: 400,
  pendingComponent: LobbyPending,
})

function Lobby() {
  const { user, isLoading } = useCurrentUser()

  return (
    <div className="stage">
      <div className="stage-content">
        <Header user={user} />
        {user ? (
          <LobbyForUser userId={user.id} userName={user.displayName} />
        ) : isLoading ? null : (
          <NoUser />
        )}
      </div>
      {user && <NotificationsCoach userId={user.id} />}
    </div>
  )
}

function LobbyPending() {
  return (
    <div className="stage">
      <div className="stage-content" />
    </div>
  )
}

function Header({ user }: { user: { displayName: string } | null }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 18,
      }}
    >
      <div>
        {user ? (
          // Tap your own greeting to open the profile — discoverable
          // entry point for stats, name editing, push, sign-out.
          <Link
            to="/me"
            aria-label="view your profile"
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div className="display" style={{ fontSize: 32, marginTop: 2 }}>
              hi{' '}
              <span
                className="display-italic"
                style={{
                  color: 'var(--pink-400)',
                  fontSize: 42,
                  display: 'inline-block',
                  transform: 'rotate(-4deg)',
                  marginLeft: 6,
                }}
              >
                {user.displayName.toLowerCase()}!
              </span>
            </div>
          </Link>
        ) : (
          <div className="display" style={{ fontSize: 32, marginTop: 2 }}>
            hi{' '}
            <span
              className="display-italic"
              style={{ color: 'var(--lilac-400)', fontSize: 42, marginLeft: 6 }}
            >
              there.
            </span>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Link
          to="/how-to-play"
          aria-label="how to play"
          title="how to play"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 32,
            height: 32,
            borderRadius: '50%',
            border: '1.5px solid var(--line)',
            background: 'rgba(255,255,255,0.05)',
            color: 'var(--text-dim)',
            fontFamily: 'var(--hand)',
            fontSize: 22,
            lineHeight: 1,
            textDecoration: 'none',
          }}
        >
          ?
        </Link>
        <NotificationsBell />
        <UserPickerChip />
      </div>
    </div>
  )
}

function NoUser() {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 18,
        textAlign: 'center',
      }}
    >
      <Halves size={120} state="apart" />
      <div>
        <div className="eyebrow" style={{ color: 'var(--pink-300)' }}>
          who's playing?
        </div>
        <h2 className="display" style={{ fontSize: 28, margin: '6px 0 0' }}>
          pick or create a user{' '}
          <span
            className="display-italic"
            style={{ color: 'var(--pink-400)', fontSize: 32 }}
          >
            up there ↗
          </span>
        </h2>
      </div>
      <p
        style={{
          fontSize: 13,
          color: 'var(--text-dim)',
          maxWidth: 260,
          lineHeight: 1.5,
        }}
      >
        tip: open a second window with{' '}
        <code
          style={{
            fontFamily: 'var(--mono)',
            color: 'var(--pink-300)',
          }}
        >
          ?user=&lt;id&gt;
        </code>{' '}
        to play against yourself.
      </p>
    </div>
  )
}

type LobbyPlayer = {
  id: string
  displayName: string
  emoji?: string | null
  avatarTone?: string | null
}

type LobbyGame = {
  id: string
  status: string
  winningWord?: string | null
  updatedAt?: number
  player1: LobbyPlayer | null
  player2: LobbyPlayer | null
  rounds: Array<{
    id: string
    roundNumber: number
    player1Word?: string | null
    player2Word?: string | null
    player1Submitted: boolean
    player2Submitted: boolean
    completedAt?: number | null
  }>
}

function LobbyForUser({
  userId,
  userName,
}: {
  userId: string
  userName: string
}) {
  // Query through the user's reverse links — InstantDB's type validator
  // currently rejects `or` combined with dotted-path filters in `where`.
  const { data, isLoading, error } = db.useQuery({
    users: {
      $: { where: { id: userId } },
      gamesAsPlayer1: { player1: {}, player2: {}, rounds: {} },
      gamesAsPlayer2: { player1: {}, player2: {}, rounds: {} },
    },
  })
  const { friends, incoming, relatedUserIds } = useFriendships(userId)
  const [addFriendOpen, setAddFriendOpen] = useState(false)

  const games = useMemo<LobbyGame[]>(() => {
    const u = data?.users?.[0]
    if (!u) return []
    const merged = [
      ...(u.gamesAsPlayer1 ?? []),
      ...(u.gamesAsPlayer2 ?? []),
    ] as unknown as LobbyGame[]
    return merged.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
  }, [data])

  const active = games.filter((g) => g.status === 'active')
  const won = games.filter((g) => g.status === 'won')
  const ended = games.filter((g) => g.status === 'ended')

  return (
    <>
      {error && (
        <div
          style={{
            padding: 12,
            border: '1px solid rgba(241,76,76,0.4)',
            background: 'rgba(241,76,76,0.1)',
            borderRadius: 12,
            color: '#f8b6b6',
            fontSize: 13,
            marginBottom: 14,
          }}
        >
          {error.message}
        </div>
      )}

      {/* Scrollable history area — active games, friend requests, friends,
          and the merged archive all live here. The new-game button stays
          pinned below so the primary action is always reachable on small
          screens. */}
      <div className="scroll-y" style={{ marginBottom: 14 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 10,
          }}
        >
          <span className="eyebrow" style={{ color: 'var(--pink-300)' }}>
            minds merging · {active.length}
          </span>
        </div>

        {active.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 18 }}>
            {active.map((g) => (
              <ActiveGameSticker key={g.id} game={g} userId={userId} />
            ))}
          </div>
        )}

        {!isLoading && active.length === 0 && (
          <div
            className="surf"
            style={{
              padding: 18,
              textAlign: 'center',
              color: 'var(--text-dim)',
              fontSize: 13,
              marginBottom: 18,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div>no active games — start one below.</div>
            <Link
              to="/how-to-play"
              style={{
                fontFamily: 'var(--hand)',
                fontSize: 20,
                color: 'var(--pink-300)',
                textDecoration: 'none',
                lineHeight: 1,
              }}
            >
              new here? how to play →
            </Link>
          </div>
        )}

        {incoming.length > 0 && <IncomingRequestsBlock incoming={incoming} />}

        <FriendsRow
          friends={friends}
          onAddFriend={() => setAddFriendOpen(true)}
        />

        {addFriendOpen && (
          <AddFriendPanel
            currentUserId={userId}
            relatedUserIds={relatedUserIds}
            onClose={() => setAddFriendOpen(false)}
          />
        )}

        {won.length > 0 && (
          <div style={{ marginTop: 22 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>
              merged ({won.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {won.map((g, i) => (
                <WonRow key={g.id} game={g} currentUserId={userId} index={i} />
              ))}
            </div>
          </div>
        )}

        {ended.length > 0 && (
          <div style={{ marginTop: 22 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>
              ended ({ended.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {ended.map((g, i) => (
                <EndedRow
                  key={g.id}
                  game={g}
                  currentUserId={userId}
                  index={i}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <NewGameLauncher
        currentUserId={userId}
        currentUserName={userName}
        friends={friends}
        onAddFriend={() => setAddFriendOpen(true)}
      />
    </>
  )
}

function isYourTurn(g: LobbyGame, userId: string): boolean {
  const current = currentRound(g)
  if (!current) return false
  const isP1 = g.player1?.id === userId
  const meSub = isP1 ? current.player1Submitted : current.player2Submitted
  return !meSub
}

function currentRound(g: LobbyGame) {
  if (!g.rounds || g.rounds.length === 0) return null
  return [...g.rounds].sort((a, b) => b.roundNumber - a.roundNumber)[0]
}

function previousAnchors(g: LobbyGame): { a: string; b: string } | null {
  const rs = [...(g.rounds ?? [])].sort((a, b) => b.roundNumber - a.roundNumber)
  for (const r of rs) {
    if (r.completedAt && r.player1Word && r.player2Word) {
      return { a: r.player1Word, b: r.player2Word }
    }
  }
  return null
}

function ActiveGameSticker({
  game,
  userId,
}: {
  game: LobbyGame
  userId: string
}) {
  const isP1 = game.player1?.id === userId
  const opponent = isP1 ? game.player2 : game.player1
  const opponentName = opponent?.displayName ?? 'unknown'
  const round = currentRound(game)
  const yourTurn = isYourTurn(game, userId)
  const anchors = previousAnchors(game)

  // Keep games progressing while the leader sits in the lobby. Without this,
  // a leader who submits and goes home stays stuck on "their turn" until they
  // open the game — because the round-resolver only ran inside GameView.
  useGameResolution({
    gameId: game.id,
    status: game.status,
    player1Id: game.player1?.id ?? '',
    player2Id: game.player2?.id ?? '',
    rounds: game.rounds ?? [],
    userId,
  })

  if (yourTurn) {
    return (
      <Link
        to="/game/$gameId"
        params={{ gameId: game.id }}
        style={{ textDecoration: 'none', color: 'inherit' }}
      >
        <div
          className="sticker sticker-pink sticker-action your-turn-card"
          style={{ padding: 18 }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: anchors ? 14 : 4,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {opponent ? (
                <Avatar {...avatarPropsFor(opponent)} />
              ) : (
                <Avatar name={opponentName} />
              )}
              <div>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 16,
                    color: 'var(--navy-900)',
                  }}
                >
                  {opponentName}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: 'rgba(12,15,36,0.55)',
                  }}
                >
                  round {round?.roundNumber ?? 1}
                </div>
              </div>
            </div>
          </div>
          {anchors ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'center',
                gap: 14,
                padding: '4px 0',
              }}
            >
              <Word size={28} color="var(--navy-900)">
                {anchors.a}
              </Word>
              <span style={{ color: 'var(--navy-900)', fontSize: 20, opacity: 0.4 }}>·</span>
              <Word size={28} color="var(--navy-900)">
                {anchors.b}
              </Word>
            </div>
          ) : (
            <div
              style={{
                textAlign: 'center',
                color: 'var(--navy-900)',
                fontFamily: 'var(--hand)',
                fontSize: 22,
                opacity: 0.7,
              }}
            >
              first word!
            </div>
          )}
        </div>
      </Link>
    )
  }

  return (
    <Link
      to="/game/$gameId"
      params={{ gameId: game.id }}
      style={{ textDecoration: 'none', color: 'inherit' }}
    >
      <div
        className="sticker sticker-action their-turn-card"
        style={{
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          background: 'var(--navy-700)',
          borderColor: 'var(--lilac-400)',
          boxShadow: '3px 3px 0 var(--lilac-400)',
        }}
      >
        {/* Tone is fixed lilac here as the "their turn" visual cue —
            don't honor the user's chosen tone, only their emoji. */}
        <Avatar
          name={opponentName}
          tone="lilac"
          size={36}
          emoji={opponent?.emoji ?? undefined}
        />
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{opponentName}</div>
          <div
            style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-dim)' }}
          >
            their turn · round {round?.roundNumber ?? 1}
          </div>
        </div>
      </div>
    </Link>
  )
}

function FriendsRow({
  friends,
  onAddFriend,
}: {
  friends: FriendUser[]
  onAddFriend: () => void
}) {
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 10 }}>
        friends
      </div>
      <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 4 }}>
        <button
          type="button"
          onClick={onAddFriend}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: 'inherit',
            padding: 0,
          }}
        >
          <span
            aria-hidden
            style={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              border: '2px dashed var(--lilac-400)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--lilac-400)',
              fontSize: 28,
              fontFamily: 'var(--hand)',
              lineHeight: 1,
            }}
          >
            +
          </span>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--lilac-400)',
              maxWidth: 64,
            }}
          >
            add
          </div>
        </button>
        {friends.slice(0, 12).map((u) => (
          <div
            key={u.id}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              flexShrink: 0,
            }}
          >
            <Avatar {...avatarPropsFor(u)} size={50} />
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--text-dim)',
                maxWidth: 64,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {u.displayName}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function IncomingRequestsBlock({
  incoming,
}: {
  incoming: IncomingRequest[]
}) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div
        className="eyebrow"
        style={{ marginBottom: 10, color: 'var(--pink-300)' }}
      >
        wants to merge with you · {incoming.length}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {incoming.map((req) => (
          <IncomingRequestRow key={req.friendshipId} request={req} />
        ))}
      </div>
    </div>
  )
}

function IncomingRequestRow({ request }: { request: IncomingRequest }) {
  const [busy, setBusy] = useState(false)
  const accept = async () => {
    setBusy(true)
    try {
      await acceptFriendRequest(request.friendshipId)
    } finally {
      setBusy(false)
    }
  }
  const decline = async () => {
    setBusy(true)
    try {
      await declineFriendRequest(request.friendshipId)
    } finally {
      setBusy(false)
    }
  }
  const fromUser = request.fromUser
  const name = fromUser.displayName
  return (
    <div
      className="surf"
      style={{
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Avatar {...avatarPropsFor(fromUser)} size={40} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 14 }}>{name}</div>
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--text-dim)',
          }}
        >
          wants to be friends
        </div>
      </div>
      <button
        type="button"
        onClick={decline}
        disabled={busy}
        className="chip"
        style={{ cursor: 'pointer', padding: '6px 10px' }}
        aria-label="decline"
      >
        ✕
      </button>
      <button
        type="button"
        onClick={accept}
        disabled={busy}
        className="btn btn-primary"
        style={{ padding: '8px 14px', fontSize: 13 }}
      >
        accept
      </button>
    </div>
  )
}

function AddFriendPanel({
  currentUserId,
  relatedUserIds,
  onClose,
}: {
  currentUserId: string
  relatedUserIds: Set<string>
  onClose: () => void
}) {
  // Pull each user's linked auth identity so we can show + search by email.
  // Dev-mode users have no `$user` link (and therefore no email) — those
  // rows just fall back to displayName-only.
  const { data } = db.useQuery({ users: { $user: {} } })
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const candidates = useMemo(() => {
    const all = (data?.users ?? []) as Array<{
      id: string
      displayName: string
      emoji?: string | null
      avatarTone?: string | null
      $user?: { email?: string } | null
    }>
    const q = query.trim().toLowerCase()
    return all
      .filter((u) => u.id !== currentUserId && !relatedUserIds.has(u.id))
      .filter((u) => {
        if (!q) return true
        const name = u.displayName.toLowerCase()
        const email = u.$user?.email?.toLowerCase() ?? ''
        return name.includes(q) || email.includes(q)
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName))
  }, [data, query, currentUserId, relatedUserIds])

  const send = async (recipientId: string) => {
    setBusyId(recipientId)
    try {
      await sendFriendRequest(currentUserId, recipientId)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div
      className="surf"
      style={{
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        marginTop: 14,
        marginBottom: 18,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
        }}
      >
        <div className="display" style={{ fontSize: 22 }}>
          add a{' '}
          <span
            className="display-italic"
            style={{ color: 'var(--pink-400)', fontSize: 28 }}
          >
            friend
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
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="search by name or email…"
        autoFocus
        style={{
          padding: '10px 14px',
          borderRadius: 14,
          border: '1.5px solid var(--line)',
          background: 'rgba(255,255,255,0.04)',
          color: 'var(--paper)',
          fontWeight: 700,
          fontSize: 14,
          fontFamily: 'inherit',
        }}
      />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          maxHeight: 240,
          overflowY: 'auto',
        }}
      >
        {candidates.length === 0 ? (
          <div
            style={{
              fontSize: 13,
              color: 'var(--text-dim)',
              padding: '8px 0',
            }}
          >
            {query
              ? 'no matches.'
              : 'nobody new to add — pending and existing friends are hidden.'}
          </div>
        ) : (
          candidates.map((u) => {
            const sending = busyId === u.id
            const email = u.$user?.email
            const subtitle = sending
              ? 'sending…'
              : (email ?? 'tap to send request')
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => send(u.id)}
                disabled={busyId !== null}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '10px 12px',
                  borderRadius: 16,
                  background: 'transparent',
                  border: '2px solid transparent',
                  textAlign: 'left',
                  cursor: busyId ? 'default' : 'pointer',
                  color: 'inherit',
                  opacity: busyId && !sending ? 0.5 : 1,
                }}
              >
                <Avatar {...avatarPropsFor(u)} size={42} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>
                    {u.displayName}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-dim)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {subtitle}
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

function NewGameLauncher({
  currentUserId,
  currentUserName,
  friends,
  onAddFriend,
}: {
  currentUserId: string
  currentUserName: string
  friends: FriendUser[]
  onAddFriend: () => void
}) {
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-primary btn-large"
        onClick={() => setOpen(true)}
        style={{ width: '100%', marginTop: 8 }}
      >
        + start a game
      </button>
    )
  }
  return (
    <NewGamePanel
      currentUserId={currentUserId}
      currentUserName={currentUserName}
      friends={friends}
      onCancel={() => setOpen(false)}
      onAddFriend={() => {
        setOpen(false)
        onAddFriend()
      }}
    />
  )
}

function NewGamePanel({
  currentUserId,
  currentUserName: _currentUserName,
  friends,
  onCancel,
  onAddFriend,
}: {
  currentUserId: string
  currentUserName: string
  friends: FriendUser[]
  onCancel: () => void
  onAddFriend: () => void
}) {
  const [opponentId, setOpponentId] = useState('')
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  const selected = friends.find((u) => u.id === opponentId) ?? null

  const create = async () => {
    if (!opponentId) return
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
    <div
      className="surf"
      style={{
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        marginTop: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div className="display" style={{ fontSize: 24 }}>
          merge{' '}
          <span
            className="display-italic"
            style={{ color: 'var(--pink-400)', fontSize: 30 }}
          >
            with…
          </span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="chip"
          style={{ cursor: 'pointer' }}
        >
          cancel
        </button>
      </div>

      {friends.length === 0 ? (
        <>
          <div
            style={{
              fontSize: 13,
              color: 'var(--text-dim)',
              lineHeight: 1.5,
            }}
          >
            you don't have any friends yet — add one to start a game.
          </div>
          <button
            type="button"
            onClick={onAddFriend}
            className="btn btn-primary btn-large"
            style={{ width: '100%' }}
          >
            + add a friend
          </button>
        </>
      ) : (
        <>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              maxHeight: 240,
              overflowY: 'auto',
            }}
          >
            {friends.map((u) => {
              const isSelected = u.id === opponentId
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setOpponentId(u.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '10px 12px',
                    borderRadius: 16,
                    background: isSelected
                      ? 'rgba(241,197,203,0.14)'
                      : 'transparent',
                    border: isSelected
                      ? '2px solid var(--pink-400)'
                      : '2px solid transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    color: 'inherit',
                  }}
                >
                  <Avatar {...avatarPropsFor(u)} size={42} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>
                      {u.displayName}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--text-dim)',
                      }}
                    >
                      tap to select
                    </div>
                  </div>
                  {isSelected && <span style={{ fontSize: 22 }}>✓</span>}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={onAddFriend}
            className="chip"
            style={{ cursor: 'pointer', alignSelf: 'flex-start' }}
          >
            + add a friend
          </button>
          <button
            type="button"
            className="btn btn-primary btn-large"
            disabled={!opponentId || creating}
            onClick={create}
            style={{ width: '100%' }}
          >
            {creating
              ? 'starting…'
              : selected
                ? `start with ${selected.displayName}`
                : 'pick someone'}
          </button>
        </>
      )}
    </div>
  )
}

function WonRow({
  game,
  currentUserId,
  index,
}: {
  game: LobbyGame
  currentUserId: string
  index: number
}) {
  const isP1 = game.player1?.id === currentUserId
  const opponent = isP1 ? game.player2 : game.player1
  const name = opponent?.displayName ?? 'unknown'
  const rounds = game.rounds?.length ?? 0
  return (
    <Link
      to="/game/$gameId"
      params={{ gameId: game.id }}
      style={{ textDecoration: 'none', color: 'inherit' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 0',
          borderTop: index === 0 ? 'none' : '1px solid var(--line)',
        }}
      >
        {opponent ? (
          <Avatar {...avatarPropsFor(opponent)} size={40} />
        ) : (
          <Avatar name={name} size={40} />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 15 }}>{name}</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--text-faint)',
                fontFamily: 'var(--mono)',
              }}
            >
              {game.updatedAt ? relativeDate(game.updatedAt) : ''}
            </span>
          </div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-dim)',
              marginTop: 2,
            }}
          >
            {rounds} {rounds === 1 ? 'round' : 'rounds'} · merged 🎉
          </div>
        </div>
        {game.winningWord ? (
          <Word size={24} color="var(--pink-300)">
            {game.winningWord}
          </Word>
        ) : (
          <span style={{ fontSize: 14, color: 'var(--text-faint)' }}>—</span>
        )}
      </div>
    </Link>
  )
}

function EndedRow({
  game,
  currentUserId,
  index,
}: {
  game: LobbyGame
  currentUserId: string
  index: number
}) {
  const isP1 = game.player1?.id === currentUserId
  const opponent = isP1 ? game.player2 : game.player1
  const name = opponent?.displayName ?? 'unknown'
  const rounds = game.rounds?.length ?? 0
  return (
    <Link
      to="/game/$gameId"
      params={{ gameId: game.id }}
      style={{ textDecoration: 'none', color: 'inherit' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '12px 0',
          borderTop: index === 0 ? 'none' : '1px solid var(--line)',
          opacity: 0.7,
        }}
      >
        {opponent ? (
          <Avatar {...avatarPropsFor(opponent)} size={40} />
        ) : (
          <Avatar name={name} size={40} />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontWeight: 800, fontSize: 15 }}>{name}</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--text-faint)',
                fontFamily: 'var(--mono)',
              }}
            >
              {game.updatedAt ? relativeDate(game.updatedAt) : ''}
            </span>
          </div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--text-dim)',
              marginTop: 2,
            }}
          >
            {rounds} {rounds === 1 ? 'round' : 'rounds'} · ended
          </div>
        </div>
        <span style={{ fontSize: 14, color: 'var(--text-faint)' }}>—</span>
      </div>
    </Link>
  )
}

function relativeDate(ts: number): string {
  const diff = Date.now() - ts
  const day = 86400000
  if (diff < day) return 'today'
  if (diff < 2 * day) return 'yesterday'
  const days = Math.floor(diff / day)
  if (days < 7) return `${days}d ago`
  const d = new Date(ts)
  return `${d.getDate()}/${d.getMonth() + 1}`
}
