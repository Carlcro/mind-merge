// Generate PWA icons from public/cartoon-brain.png.
// Outputs icons to public/icons/ and public/apple-touch-icon.png + public/favicon.svg.
//
// Run with: node scripts/generate-icons.mjs

import sharp from 'sharp'
import { writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const src = path.join(root, 'public', 'cartoon-brain.png')
const outDir = path.join(root, 'public', 'icons')
const publicDir = path.join(root, 'public')

const NAVY = '#141833'

await mkdir(outDir, { recursive: true })

async function compose({ size, brainScale, outPath, bg = NAVY }) {
  const brainSize = Math.round(size * brainScale)
  const brain = await sharp(src)
    .resize(brainSize, brainSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
  const offset = Math.round((size - brainSize) / 2)
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: bg,
    },
  })
    .composite([{ input: brain, top: offset, left: offset }])
    .png()
    .toFile(outPath)
  console.log('wrote', path.relative(root, outPath))
}

// Standard icons — brain fills most of the canvas (88%).
await compose({ size: 192, brainScale: 0.88, outPath: path.join(outDir, 'icon-192.png') })
await compose({ size: 512, brainScale: 0.88, outPath: path.join(outDir, 'icon-512.png') })

// Maskable icons — brain inset to safe zone (~64%) so it survives circle/squircle masks.
// PWA spec recommends content within central 80%, but Android often crops further.
await compose({ size: 192, brainScale: 0.64, outPath: path.join(outDir, 'icon-maskable-192.png') })
await compose({ size: 512, brainScale: 0.64, outPath: path.join(outDir, 'icon-maskable-512.png') })

// Apple touch icon — 180x180, full bleed brain on navy. Apple ignores transparency.
await compose({ size: 180, brainScale: 0.82, outPath: path.join(publicDir, 'apple-touch-icon.png') })

// Small favicon PNGs (browsers still use these for tabs).
await compose({ size: 32, brainScale: 1.0, outPath: path.join(publicDir, 'favicon-32.png') })
await compose({ size: 16, brainScale: 1.0, outPath: path.join(publicDir, 'favicon-16.png') })

console.log('done')
