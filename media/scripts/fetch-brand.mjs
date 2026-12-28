// Fetches the official Kiro icon from the Kiro repository at a pinned commit and checks its SHA-256.
// The file is NOT committed to our repo (no license file upstream; Kiro is an AWS trademark). Rules: .kiro/steering/brand.md
// Run from media/: node scripts/fetch-brand.mjs   (skips when the file is already there and correct)
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const ASSETS = [
  {
    file: 'public/brand/kiro-icon.png',
    url: 'https://raw.githubusercontent.com/kirodotdev/Kiro/efac9e3a1e15f48b347d83bf6e8d1488e6808520/assets/kiro-icon.png',
    sha256: 'dabfd74376ac150c86875271de07784bdd3c8d201807816a4d74d2b748d617a3',
  },
]

const sha = (buf) => createHash('sha256').update(buf).digest('hex')
mkdirSync('public/brand', { recursive: true })
for (const a of ASSETS) {
  if (existsSync(a.file) && sha(readFileSync(a.file)) === a.sha256) {
    console.log(`ok   ${a.file} (cached)`)
    continue
  }
  const res = await fetch(a.url)
  if (!res.ok) throw new Error(`${a.url} answered ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (sha(buf) !== a.sha256) throw new Error(`${a.file}: checksum changed upstream. Check the source and brand.md before updating the pin.`)
  writeFileSync(a.file, buf)
  console.log(`ok   ${a.file} (downloaded, ${buf.length} bytes)`)
}
