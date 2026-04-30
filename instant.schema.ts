import { i } from '@instantdb/react'

const _schema = i.schema({
  entities: {
    users: i.entity({
      displayName: i.string(),
      createdAt: i.number().indexed(),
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
  },

  links: {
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
  },
})

type _AppSchema = typeof _schema
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema

export type { AppSchema }
export default schema
