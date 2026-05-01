import { i } from '@instantdb/react'

const _schema = i.schema({
  entities: {
    // Built-in auth identity. Declared so we can query it and link a profile.
    // Default columns (email, etc.) are managed by Instant — clients can't
    // write to them.
    $users: i.entity({
      email: i.any().unique().indexed(),
    }),

    users: i.entity({
      displayName: i.string(),
      createdAt: i.number().indexed(),
      // Avatar customization. Both optional so legacy rows still render
      // (Avatar falls back to initials + name-hashed tone). `avatarTone` is
      // a string of the AvTone union — validated client-side.
      emoji: i.string().optional(),
      avatarTone: i.string().optional(),
    }),

    games: i.entity({
      status: i.string().indexed(),
      winningWord: i.string().optional(),
      createdAt: i.number().indexed(),
      updatedAt: i.number(),
    }),

    rounds: i.entity({
      roundNumber: i.number().indexed(),
      player1Word: i.string().optional(),
      player2Word: i.string().optional(),
      player1Submitted: i.boolean(),
      player2Submitted: i.boolean(),
      completedAt: i.number().optional(),
    }),

    reactions: i.entity({
      emoji: i.string(),
      // Which word this reaction is attached to within the round —
      // 'player1' or 'player2'. Stored as the absolute slot so the
      // reaction follows the word, not the viewer's perspective.
      targetSlot: i.string().optional(),
      createdAt: i.number().indexed(),
    }),

    // Web Push subscription, one per browser/device. Looked up by `endpoint`
    // (unique per browser) so re-subscribing on the same device replaces the
    // existing row rather than duplicating it.
    pushSubscriptions: i.entity({
      endpoint: i.string().unique().indexed(),
      p256dh: i.string(),
      auth: i.string(),
      userAgent: i.string().optional(),
      createdAt: i.number().indexed(),
    }),

    // Two-sided friendship. Created in `pending` state by the requester;
    // moves to `accepted` when the recipient confirms. Declines delete the
    // row. Direction (requester/recipient) is preserved so the UI can show
    // "X wants to be friends" with the right framing.
    friendships: i.entity({
      status: i.string().indexed(),
      createdAt: i.number().indexed(),
      acceptedAt: i.number().optional(),
    }),
  },

  links: {
    // One-to-one link from the built-in auth identity ($users) to our custom
    // profile (users). Created on first sign-in. In dev mode, the profile is
    // unlinked — only prod uses real auth.
    userProfile: {
      forward: { on: '$users', has: 'one', label: 'profile' },
      reverse: { on: 'users', has: 'one', label: '$user' },
    },
    gamePlayer1: {
      forward: { on: 'games', has: 'one', label: 'player1' },
      reverse: { on: 'users', has: 'many', label: 'gamesAsPlayer1' },
    },
    gamePlayer2: {
      forward: { on: 'games', has: 'one', label: 'player2' },
      reverse: { on: 'users', has: 'many', label: 'gamesAsPlayer2' },
    },
    roundGame: {
      forward: { on: 'rounds', has: 'one', label: 'game' },
      reverse: { on: 'games', has: 'many', label: 'rounds' },
    },
    reactionRound: {
      forward: { on: 'reactions', has: 'one', label: 'round' },
      reverse: { on: 'rounds', has: 'many', label: 'reactions' },
    },
    reactionFromUser: {
      forward: { on: 'reactions', has: 'one', label: 'fromUser' },
      reverse: { on: 'users', has: 'many', label: 'reactionsGiven' },
    },
    pushSubscriptionUser: {
      forward: { on: 'pushSubscriptions', has: 'one', label: 'user' },
      reverse: { on: 'users', has: 'many', label: 'pushSubscriptions' },
    },
    friendshipRequester: {
      forward: { on: 'friendships', has: 'one', label: 'requester' },
      reverse: { on: 'users', has: 'many', label: 'sentFriendRequests' },
    },
    friendshipRecipient: {
      forward: { on: 'friendships', has: 'one', label: 'recipient' },
      reverse: { on: 'users', has: 'many', label: 'receivedFriendRequests' },
    },
  },
})

type _AppSchema = typeof _schema
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema

export type { AppSchema }
export default schema
