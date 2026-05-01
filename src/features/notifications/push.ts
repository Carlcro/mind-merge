// Web Push subscription lifecycle for Mind Merge.
// Handles SW registration, permission requests, PushManager subscribe/unsubscribe,
// and writing the subscription into InstantDB so the server can target it.
//
// `pushSubscriptions` has view: false (server reads via admin token), so this
// module keeps a localStorage record of the row id we created, to enable a
// clean unsubscribe without needing to query the DB.

import { id } from '@instantdb/react'
import { db } from '../../lib/instant'

const ROW_ID_KEY = 'mindMerge.pushRowId'
const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as
  | string
  | undefined

export type NotifSupport =
  | { kind: 'unsupported'; reason: string }
  | { kind: 'no-vapid-key' }
  | { kind: 'ready' }

export function detectSupport(): NotifSupport {
  if (typeof window === 'undefined') {
    return { kind: 'unsupported', reason: 'server' }
  }
  if (!('serviceWorker' in navigator)) {
    return { kind: 'unsupported', reason: 'service worker' }
  }
  if (!('PushManager' in window)) {
    return { kind: 'unsupported', reason: 'push manager' }
  }
  if (!('Notification' in window)) {
    return { kind: 'unsupported', reason: 'notifications' }
  }
  if (!VAPID_PUBLIC_KEY) return { kind: 'no-vapid-key' }
  return { kind: 'ready' }
}

// VAPID public key arrives as url-safe base64 (RFC 4648 §5). PushManager wants
// a Uint8Array of the raw 65 bytes.
function urlBase64ToUint8Array(b64: string): Uint8Array {
  const padding = '='.repeat((4 - (b64.length % 4)) % 4)
  const base64 = (b64 + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i)
  return out
}

// PushSubscription.toJSON() returns keys as base64url already. We store them
// as-is so the server can feed them into the encrypted-content (RFC 8291) flow.
function serializeSubscription(sub: PushSubscription) {
  const json = sub.toJSON() as {
    endpoint?: string
    keys?: { p256dh?: string; auth?: string }
  }
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error('subscription missing endpoint or keys')
  }
  return {
    endpoint: json.endpoint,
    p256dh: json.keys.p256dh,
    auth: json.keys.auth,
  }
}

async function getOrRegisterSW(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/')
  if (existing) return existing
  return navigator.serviceWorker.register('/sw.js', { scope: '/' })
}

export async function getPermissionState(): Promise<NotificationPermission> {
  if (typeof Notification === 'undefined') return 'denied'
  return Notification.permission
}

// True when this browser already has an active push subscription registered
// in our DB. Cheap check via localStorage, doesn't require DB access.
export function hasLocalSubscriptionRecord(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return !!window.localStorage.getItem(ROW_ID_KEY)
  } catch {
    return false
  }
}

export async function subscribeToPush(userId: string): Promise<{
  ok: boolean
  reason?: string
}> {
  const support = detectSupport()
  if (support.kind !== 'ready') {
    return { ok: false, reason: support.kind }
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    return { ok: false, reason: 'permission-' + permission }
  }

  const reg = await getOrRegisterSW()
  await navigator.serviceWorker.ready

  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY!) as BufferSource,
    })
  }

  const { endpoint, p256dh, auth } = serializeSubscription(sub)

  // Reuse the existing row id if we have one for this browser, so re-subscribing
  // (e.g. after token rotation) updates instead of orphaning rows.
  let rowId = window.localStorage.getItem(ROW_ID_KEY)
  if (!rowId) {
    rowId = id()
    window.localStorage.setItem(ROW_ID_KEY, rowId)
  }

  await db.transact(
    db.tx.pushSubscriptions[rowId]
      .update({
        endpoint,
        p256dh,
        auth,
        userAgent:
          typeof navigator !== 'undefined' ? navigator.userAgent : '',
        createdAt: Date.now(),
      })
      .link({ user: userId }),
  )

  return { ok: true }
}

// Re-points the existing push subscription row at the given user. Called when
// the active user changes (sign-out/sign-in, dev-mode picker) — the row id is
// per-browser, so without this the row keeps pointing at the previous user
// and notifications meant for them keep arriving on this device.
export async function relinkSubscriptionToUser(userId: string): Promise<void> {
  if (typeof window === 'undefined') return
  const rowId = window.localStorage.getItem(ROW_ID_KEY)
  if (!rowId) return
  if (typeof Notification === 'undefined') return
  if (Notification.permission !== 'granted') return
  try {
    await db.transact(
      db.tx.pushSubscriptions[rowId].link({ user: userId }),
    )
  } catch (e) {
    if (typeof console !== 'undefined') {
      console.warn('mind-merge: relink push subscription failed', e)
    }
  }
}

export async function unsubscribeFromPush(): Promise<void> {
  if (typeof window === 'undefined') return

  const reg = await navigator.serviceWorker.getRegistration('/')
  const sub = await reg?.pushManager.getSubscription()
  if (sub) await sub.unsubscribe()

  const rowId = window.localStorage.getItem(ROW_ID_KEY)
  if (rowId) {
    try {
      await db.transact(db.tx.pushSubscriptions[rowId].delete())
    } catch {
      /* row may already be gone */
    }
    window.localStorage.removeItem(ROW_ID_KEY)
  }
}
