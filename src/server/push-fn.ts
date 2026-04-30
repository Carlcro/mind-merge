// Server function: receive a list of subscriptions + a payload, encrypt and
// deliver each push, return per-subscription status. Stateless — the client
// is responsible for looking up the recipient's subscriptions in InstantDB
// and for deleting any that come back as `gone`.

import { createServerFn } from '@tanstack/react-start'
import {
  sendPush,
  type PushSubscriptionInfo,
  type WebPushPayload,
} from './webpush'

type SendInput = {
  subscriptions: Array<{
    id: string // InstantDB row id, returned to the client so it knows which to delete
    endpoint: string
    p256dh: string
    auth: string
  }>
  payload: WebPushPayload
}

type SendResultPerSub =
  | { id: string; ok: true; status: number }
  | { id: string; ok: false; status: number; gone: boolean; error: string }

function readEnv(): {
  publicKey: string
  privateKey: string
  subject: string
} {
  // On Workers, secrets land in process.env when nodejs_compat is on; on
  // the Cloudflare Vite dev server, .dev.vars values flow into process.env
  // for the worker environment. Locally without wrangler, .env values are
  // also injected here by Vite's loadEnv.
  const env = (globalThis as { process?: { env?: Record<string, string> } })
    .process?.env ?? {}
  const publicKey = env.VAPID_PUBLIC_KEY ?? env.VITE_VAPID_PUBLIC_KEY ?? ''
  const privateKey = env.VAPID_PRIVATE_KEY ?? ''
  const subject = env.VAPID_SUBJECT ?? 'mailto:noreply@mind-merge.app'
  if (!publicKey || !privateKey) {
    throw new Error(
      'Web Push not configured: missing VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY in server env',
    )
  }
  return { publicKey, privateKey, subject }
}

export const sendPushFn = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown): SendInput => {
    if (!data || typeof data !== 'object') {
      throw new Error('expected an object')
    }
    const d = data as Partial<SendInput>
    if (!Array.isArray(d.subscriptions)) {
      throw new Error('subscriptions must be an array')
    }
    if (!d.payload || typeof d.payload !== 'object') {
      throw new Error('payload must be an object')
    }
    return {
      subscriptions: d.subscriptions.map((s) => ({
        id: String(s.id),
        endpoint: String(s.endpoint),
        p256dh: String(s.p256dh),
        auth: String(s.auth),
      })),
      payload: d.payload as WebPushPayload,
    }
  })
  .handler(async ({ data }): Promise<{ results: SendResultPerSub[] }> => {
    const vapid = readEnv()
    const results = await Promise.all(
      data.subscriptions.map(async (s): Promise<SendResultPerSub> => {
        const sub: PushSubscriptionInfo = {
          endpoint: s.endpoint,
          p256dh: s.p256dh,
          auth: s.auth,
        }
        try {
          const r = await sendPush(sub, data.payload, vapid)
          if (r.ok) return { id: s.id, ok: true, status: r.status }
          return {
            id: s.id,
            ok: false,
            status: r.status,
            gone: r.gone,
            error: r.error,
          }
        } catch (e) {
          return {
            id: s.id,
            ok: false,
            status: 0,
            gone: false,
            error: e instanceof Error ? e.message : String(e),
          }
        }
      }),
    )
    return { results }
  })
