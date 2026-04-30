import type { InstantRules } from '@instantdb/react'

// Without auth, permission rules cannot identify "you" vs "the opponent".
// Field rules can only key off `data.x`. So we hide both word fields from
// every client until both players have submitted; the second submission tx
// flips both `player{1,2}Submitted` true, which makes both words readable to
// both clients atomically. See lib/instant.ts and routes/game.$gameId.tsx
// for the matching client-side reveal/resolution flow.
//
// When real auth lands, tighten these rules to:
//   "player1Word": "auth.id != null && (data.ref('game.player1.id') == auth.id || (data.player1Submitted && data.player2Submitted))"
// and drop the localStorage submitted-word cache on the client.
const rules = {
  users: {
    allow: {
      view: 'true',
      create: 'true',
      update: 'true',
      delete: 'false',
    },
  },
  games: {
    allow: {
      view: 'true',
      create: 'true',
      update: 'true',
      delete: 'false',
    },
  },
  rounds: {
    allow: {
      view: 'true',
      create: 'true',
      update: 'true',
      delete: 'false',
    },
    fields: {
      player1Word: 'data.player1Submitted == true && data.player2Submitted == true',
      player2Word: 'data.player1Submitted == true && data.player2Submitted == true',
    },
  },
  reactions: {
    allow: {
      view: 'true',
      create: 'true',
      update: 'false',
      delete: 'true',
    },
  },
  // Push subscriptions are readable by all clients so the sender (player A)
  // can look up the recipient's (player B's) endpoints and pass them to the
  // /api/push server endpoint, which signs and forwards. Endpoints alone
  // aren't enough to send pushes — that requires the VAPID private key,
  // which lives only on the server. When real auth lands, tighten view to
  // `auth.id == data.ref('user.id')` so each user reads only their own.
  pushSubscriptions: {
    allow: {
      view: 'true',
      create: 'true',
      update: 'true',
      delete: 'true',
    },
  },
} satisfies InstantRules

export default rules
