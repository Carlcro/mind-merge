// Generate a VAPID keypair for Web Push.
// Run once with: node scripts/generate-vapid.mjs
//
// Outputs:
//   • public key  → paste into VITE_VAPID_PUBLIC_KEY in .env
//   • private key → paste into a Cloudflare secret:
//       wrangler secret put VAPID_PRIVATE_KEY
//
// Both keys are url-safe base64 of the raw EC P-256 coordinates / private scalar.

import { generateKeyPairSync, createPublicKey } from 'node:crypto'

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
const publicKey = createPublicKey(privateKey)

// Public key as raw uncompressed EC point: 0x04 || X(32) || Y(32) = 65 bytes.
const pubJwk = publicKey.export({ format: 'jwk' })
const x = Buffer.from(pubJwk.x, 'base64url')
const y = Buffer.from(pubJwk.y, 'base64url')
const rawPub = Buffer.concat([Buffer.from([0x04]), x, y])

const privJwk = privateKey.export({ format: 'jwk' })
const rawPriv = Buffer.from(privJwk.d, 'base64url')

const pubB64 = rawPub.toString('base64url')
const privB64 = rawPriv.toString('base64url')

console.log('')
console.log('VAPID keys generated.')
console.log('')
console.log('Public key (frontend, safe to commit):')
console.log('  VITE_VAPID_PUBLIC_KEY=' + pubB64)
console.log('')
console.log('Private key (KEEP SECRET — never commit):')
console.log('  ' + privB64)
console.log('')
console.log('Set the private key as a Cloudflare secret:')
console.log('  echo "' + privB64 + '" | wrangler secret put VAPID_PRIVATE_KEY')
console.log('')
console.log('And add the public key to your local .env:')
console.log('  echo "VITE_VAPID_PUBLIC_KEY=' + pubB64 + '" >> .env')
console.log('')
