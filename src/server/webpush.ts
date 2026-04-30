// Self-contained Web Push sender using only the Web Crypto API + fetch — no
// Node-only deps, so it runs on Cloudflare Workers (and any V8 isolate).
//
// Implements:
//   • VAPID JWT signing per RFC 8292 (ES256 over P-256)
//   • aes128gcm content encoding per RFC 8291 (single-record HKDF + AES-GCM)
//
// The `web-push` npm library does the same thing, but pulls Node `crypto` and
// has a fragile relationship with edge runtimes — keeping it in-tree is ~150
// lines and removes that dependency entirely.

export type PushSubscriptionInfo = {
  endpoint: string
  p256dh: string // base64url, raw uncompressed P-256 (65 bytes)
  auth: string // base64url, 16 bytes
}

export type WebPushPayload = {
  title?: string
  body?: string
  url?: string
  tag?: string
  icon?: string
  badge?: string
}

export type VapidConfig = {
  publicKey: string // base64url, 65 raw bytes (0x04 || X || Y)
  privateKey: string // base64url, 32 raw bytes (P-256 scalar d)
  subject: string // mailto:... or https://...
}

export type SendResult =
  | { ok: true; status: number }
  | { ok: false; status: number; gone: boolean; error: string }

// ─── Base64url helpers ────────────────────────────────────────────────────
// All helpers return `Uint8Array<ArrayBuffer>` (not the looser ArrayBufferLike
// default) so they can be passed directly to Web Crypto's BufferSource params.
type Bytes = Uint8Array<ArrayBuffer>

function b64uDecode(s: string): Bytes {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const b64 = (s + pad).replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

function b64uEncode(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]!)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function utf8(s: string): Bytes {
  // TextEncoder.encode returns Uint8Array<ArrayBuffer> in modern lib types.
  return new TextEncoder().encode(s) as Bytes
}

function concat(...parts: Uint8Array[]): Bytes {
  let n = 0
  for (const p of parts) n += p.length
  const out = new Uint8Array(n)
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

// ─── HKDF (RFC 5869) using Web Crypto ─────────────────────────────────────
async function hkdf(
  ikm: Bytes,
  salt: Bytes,
  info: Bytes,
  length: number,
): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8,
  )
  return new Uint8Array(bits)
}

// ─── VAPID JWT (ES256) ────────────────────────────────────────────────────
// Web Crypto can't import a P-256 private key from the raw 32-byte scalar `d`
// alone — it needs the full JWK including `x`/`y`. We have those: the VAPID
// public key (already known to the caller) is the matching point. So we
// construct a full JWK from both halves and import it as an ECDSA signing key.
async function importVapidKeypair(
  pubB64u: string,
  privB64u: string,
): Promise<CryptoKey> {
  const pub = b64uDecode(pubB64u)
  if (pub.length !== 65 || pub[0] !== 0x04) {
    throw new Error('VAPID public key must be 65 raw bytes starting with 0x04')
  }
  const x = pub.slice(1, 33)
  const y = pub.slice(33, 65)
  const d = b64uDecode(privB64u)
  const jwk: JsonWebKey = {
    kty: 'EC',
    crv: 'P-256',
    x: b64uEncode(x),
    y: b64uEncode(y),
    d: b64uEncode(d),
    ext: true,
  }
  return crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
}

async function makeVapidJwt(
  vapid: VapidConfig,
  audience: string,
): Promise<string> {
  const header = b64uEncode(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const claims = b64uEncode(
    utf8(
      JSON.stringify({
        aud: audience,
        exp: Math.floor(Date.now() / 1000) + 12 * 3600,
        sub: vapid.subject,
      }),
    ),
  )
  const signingInput = header + '.' + claims
  const key = await importVapidKeypair(vapid.publicKey, vapid.privateKey)
  const sigDer = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    utf8(signingInput),
  )
  return signingInput + '.' + b64uEncode(sigDer)
}

// ─── aes128gcm content encoding (RFC 8291) ────────────────────────────────
async function encryptPayload(
  sub: PushSubscriptionInfo,
  payload: Uint8Array,
): Promise<Uint8Array> {
  // 1. Generate a single-use ECDH keypair.
  const localKp = (await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits'],
  )) as CryptoKeyPair

  // Export local public key as raw uncompressed (65 bytes).
  const localPubRaw = new Uint8Array(
    await crypto.subtle.exportKey('raw', localKp.publicKey),
  )

  // Import recipient's p256dh as ECDH public key.
  const recipientPubRaw = b64uDecode(sub.p256dh)
  const recipientPubKey = await crypto.subtle.importKey(
    'raw',
    recipientPubRaw,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  )

  // 2. ECDH shared secret.
  const ecdhBits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: recipientPubKey },
    localKp.privateKey,
    256,
  )
  const ecdh = new Uint8Array(ecdhBits)

  // 3. Build encryption context (RFC 8291 §3.4):
  //    auth_secret  || "WebPush: info\0" || ua_public || as_public  → IKM via HKDF
  const authSecret = b64uDecode(sub.auth)
  const keyInfo = concat(
    utf8('WebPush: info\0'),
    recipientPubRaw,
    localPubRaw,
  )
  const ikm = await hkdf(ecdh, authSecret, keyInfo, 32)

  // 4. Per-message salt (16 bytes).
  const salt = crypto.getRandomValues(new Uint8Array(16))

  // 5. Derive CEK (16 bytes, AES-128) and nonce (12 bytes).
  const cekBytes = await hkdf(
    ikm,
    salt,
    utf8('Content-Encoding: aes128gcm\0'),
    16,
  )
  const nonce = await hkdf(
    ikm,
    salt,
    utf8('Content-Encoding: nonce\0'),
    12,
  )

  // 6. Single-record padding: payload || 0x02 (single-record terminator).
  const padded = concat(payload, new Uint8Array([0x02]))

  // 7. AES-128-GCM encrypt.
  const cek = await crypto.subtle.importKey(
    'raw',
    cekBytes,
    { name: 'AES-GCM' },
    false,
    ['encrypt'],
  )
  const ctBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce },
    cek,
    padded,
  )
  const ciphertext = new Uint8Array(ctBuf)

  // 8. Assemble header: salt(16) || rs(4 BE)=4096 || idlen(1)=65 || keyid(65)
  //    rs must exceed padded plaintext + 16-byte tag; 4096 is the standard.
  const rs = new Uint8Array([0x00, 0x00, 0x10, 0x00]) // 4096
  const idlen = new Uint8Array([localPubRaw.length]) // 65
  return concat(salt, rs, idlen, localPubRaw, ciphertext)
}

// ─── Public API ───────────────────────────────────────────────────────────
export async function sendPush(
  sub: PushSubscriptionInfo,
  payload: WebPushPayload,
  vapid: VapidConfig,
  options: { ttl?: number; urgency?: 'very-low' | 'low' | 'normal' | 'high' } = {},
): Promise<SendResult> {
  const url = new URL(sub.endpoint)
  const audience = url.origin

  const jwt = await makeVapidJwt(vapid, audience)

  const body = await encryptPayload(sub, utf8(JSON.stringify(payload)))

  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${jwt}, k=${vapid.publicKey}`,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: String(options.ttl ?? 60),
      Urgency: options.urgency ?? 'normal',
    },
    body: body.buffer.slice(
      body.byteOffset,
      body.byteOffset + body.byteLength,
    ) as ArrayBuffer,
  })

  if (res.ok) return { ok: true, status: res.status }

  // 404 / 410 mean the subscription is dead — the caller should delete it.
  const gone = res.status === 404 || res.status === 410
  let errorText = ''
  try {
    errorText = await res.text()
  } catch {
    /* ignore */
  }
  return { ok: false, status: res.status, gone, error: errorText }
}
