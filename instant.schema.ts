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
  },
})

type _AppSchema = typeof _schema
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema

export type { AppSchema }
export default schema
