import { useMemo } from 'react'
import { id } from '@instantdb/react'
import { db } from '../../lib/instant'

export type FriendUser = {
  id: string
  displayName: string
  emoji?: string | null
  avatarTone?: string | null
}

export type IncomingRequest = {
  friendshipId: string
  fromUser: FriendUser
  createdAt: number
}

export type OutgoingRequest = {
  friendshipId: string
  toUser: FriendUser
  createdAt: number
}

type SentRow = {
  id: string
  status: string
  createdAt: number
  recipient: FriendUser | null
}

type ReceivedRow = {
  id: string
  status: string
  createdAt: number
  requester: FriendUser | null
}

// Query the user's friendship rows from both sides (requester + recipient)
// and partition them into accepted friends, incoming pending requests, and
// outgoing pending requests. `relatedUserIds` covers everyone in any state
// so the add-friend search can hide them from results.
export function useFriendships(userId: string | null | undefined) {
  const { data, isLoading, error } = db.useQuery(
    userId
      ? {
          users: {
            $: { where: { id: userId } },
            sentFriendRequests: { recipient: {} },
            receivedFriendRequests: { requester: {} },
          },
        }
      : null,
  )

  const result = useMemo(() => {
    const u = data?.users?.[0] as
      | {
          sentFriendRequests?: SentRow[]
          receivedFriendRequests?: ReceivedRow[]
        }
      | undefined
    const sent = u?.sentFriendRequests ?? []
    const received = u?.receivedFriendRequests ?? []

    const friends: FriendUser[] = []
    const friendIds = new Set<string>()
    const incoming: IncomingRequest[] = []
    const outgoing: OutgoingRequest[] = []
    const relatedUserIds = new Set<string>()

    for (const s of sent) {
      if (!s.recipient) continue
      relatedUserIds.add(s.recipient.id)
      if (s.status === 'accepted' && !friendIds.has(s.recipient.id)) {
        friendIds.add(s.recipient.id)
        friends.push(s.recipient)
      } else if (s.status === 'pending') {
        outgoing.push({
          friendshipId: s.id,
          toUser: s.recipient,
          createdAt: s.createdAt,
        })
      }
    }

    for (const r of received) {
      if (!r.requester) continue
      relatedUserIds.add(r.requester.id)
      if (r.status === 'accepted' && !friendIds.has(r.requester.id)) {
        friendIds.add(r.requester.id)
        friends.push(r.requester)
      } else if (r.status === 'pending') {
        incoming.push({
          friendshipId: r.id,
          fromUser: r.requester,
          createdAt: r.createdAt,
        })
      }
    }

    incoming.sort((a, b) => b.createdAt - a.createdAt)
    outgoing.sort((a, b) => b.createdAt - a.createdAt)

    return { friends, incoming, outgoing, relatedUserIds }
  }, [data])

  return { ...result, isLoading, error }
}

export async function sendFriendRequest(
  requesterId: string,
  recipientId: string,
) {
  await db.transact(
    db.tx.friendships[id()]
      .update({ status: 'pending', createdAt: Date.now() })
      .link({ requester: requesterId, recipient: recipientId }),
  )
}

export async function acceptFriendRequest(friendshipId: string) {
  await db.transact(
    db.tx.friendships[friendshipId].update({
      status: 'accepted',
      acceptedAt: Date.now(),
    }),
  )
}

// Decline = delete the row outright. Keeps the schema clean and lets the
// requester send a fresh request later if they want.
export async function declineFriendRequest(friendshipId: string) {
  await db.transact(db.tx.friendships[friendshipId].delete())
}
