// Kiro-style character art as SVG, generated deterministically from the character list (brand.md decision 2).
// Body: GHOST_BODY and GHOST_EYES from app/src/components/kiroGhost.ts, unchanged. Personality comes from props
// and one accent colour on the props only. No text, no mouth, no AWS logo or service icons, no purple rounded square.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const GHOST_SOURCE = new URL('../../app/src/components/kiroGhost.ts', import.meta.url)

/** Reads the traced ghost from the app source so the two never drift. */
export function loadGhost(path = GHOST_SOURCE) {
  const src = readFileSync(path, 'utf8')
  const body = /export const GHOST_BODY = '([^']+)'/.exec(src)?.[1]
  const eyesJson = /export const GHOST_EYES = (\[[^\]]*\])/.exec(src)?.[1]
  if (!body || !eyesJson) throw new Error('Could not read the ghost from kiroGhost.ts')
  return { body, eyes: JSON.parse(eyesJson) }
}

// Warm and cool accents. None is purple (the Kiro logo) or AWS orange.
export const ACCENTS = ['#2a9d8f', '#e76f51', '#e9c46a', '#3a86ff', '#ef476f', '#06a77d', '#f4a261', '#118ab2']
const PROPS = ['straw-hat', 'scarf', 'bow', 'round-glasses', 'lantern', 'bell', 'leaf-crown', 'flower']

// Prop drawings in ghost units (feet at 0,0; head top about y=-90; eyes at y=-58). `a` is the accent.
const DRAW = {
  'straw-hat': (a) => `<ellipse cx="3" cy="-88" rx="30" ry="6" fill="${a}"/><path d="M -12 -88 Q 3 -112 18 -88 Z" fill="${a}"/>`,
  scarf: (a) => `<path d="M -26 -38 Q 3 -28 32 -38 L 32 -30 Q 3 -20 -26 -30 Z" fill="${a}"/><path d="M 22 -32 L 30 -14 L 20 -16 Z" fill="${a}"/>`,
  bow: (a) => `<path d="M 3 -90 L -12 -100 L -12 -82 Z M 3 -90 L 18 -100 L 18 -82 Z" fill="${a}"/><circle cx="3" cy="-90" r="4" fill="${a}"/>`,
  'round-glasses': (a) => `<circle cx="4.4" cy="-58.4" r="10" fill="none" stroke="${a}" stroke-width="2"/><circle cx="19.2" cy="-58.4" r="10" fill="none" stroke="${a}" stroke-width="2"/><path d="M 14.4 -58.4 L 9.2 -58.4" stroke="${a}" stroke-width="2"/>`,
  lantern: (a) => `<path d="M 34 -30 L 34 -42" stroke="#444444" stroke-width="1.5"/><rect x="28" y="-30" width="12" height="16" rx="3" fill="${a}"/>`,
  bell: (a) => `<circle cx="3" cy="-30" r="5" fill="${a}"/><path d="M -12 -36 Q 3 -30 18 -36" fill="none" stroke="${a}" stroke-width="2"/>`,
  'leaf-crown': (a) => `<path d="M -14 -86 Q -8 -100 0 -88 Q 4 -104 10 -88 Q 18 -100 22 -86 Z" fill="${a}"/>`,
  flower: (a) => `<g fill="${a}"><circle cx="-18" cy="-80" r="4"/><circle cx="-12" cy="-80" r="4"/><circle cx="-15" cy="-85" r="4"/><circle cx="-15" cy="-75" r="4"/></g><circle cx="-15" cy="-80" r="2.5" fill="#ffffff"/>`,
}

export const slugify = (name) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)

function pick(name) {
  const h = createHash('sha256').update(name).digest()
  return { accent: ACCENTS[h[0] % ACCENTS.length], props: [PROPS[h[1] % PROPS.length], PROPS[(h[1] + 1 + (h[2] % (PROPS.length - 1))) % PROPS.length]] }
}

/** One character: { slug, name, palette: { body, eyes, accent }, props, svg }. Same name gives the same art. */
export function buildCharacter(name, ghost = loadGhost()) {
  const slug = slugify(name)
  if (!slug) throw new Error('Character name has no usable letters')
  const { accent, props } = pick(name)
  const eyes = ghost.eyes.map((e) => `<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="#000000"/>`).join('')
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -120 100 130" width="400" height="520" role="img">',
    `<title>${slug}</title>`,
    `<path d="${ghost.body}" fill="#ffffff"/>`,
    eyes,
    ...props.map((p) => DRAW[p](accent)),
    '</svg>',
  ].join('')
  return { slug, name, palette: { body: '#ffffff', eyes: '#000000', accent }, props, svg }
}

/** Throws unless the character follows the brand rules. */
export function validateCharacter(c, ghost = loadGhost()) {
  const errors = []
  const { svg } = c
  if (!svg.startsWith('<svg ') || !svg.endsWith('</svg>')) errors.push('not a plain svg')
  if (!svg.includes(`<path d="${ghost.body}" fill="#ffffff"/>`)) errors.push('body path changed or not white')
  for (const e of ghost.eyes) if (!svg.includes(`<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="#000000"/>`)) errors.push('eyes changed')
  if (/<(text|image|script|foreignObject|use|style)\b/i.test(svg)) errors.push('forbidden element')
  if (/(href|on[a-z]+)\s*=|javascript:|https?:/i.test(svg.replace('xmlns="http://www.w3.org/2000/svg"', ''))) errors.push('link or handler')
  if (/aws|amazon|kiro/i.test(svg.replace(/<title>.*?<\/title>/, ''))) errors.push('brand text')
  if (/<rect[^>]*\bwidth="(?:100|9\d)/.test(svg)) errors.push('looks like the logo tile')
  if (!ACCENTS.includes(c.palette?.accent)) errors.push('accent not in palette')
  const colors = new Set(svg.match(/#[0-9a-fA-F]{6}\b/g)?.map((x) => x.toLowerCase()))
  for (const col of colors) if (![c.palette.accent, '#ffffff', '#000000', '#444444'].includes(col)) errors.push(`unexpected colour ${col}`)
  if (errors.length) throw new Error(`Character ${c.slug}: ${errors.join(', ')}`)
  return c
}

/** Builds and validates art for every character. Slugs are made unique. */
export function buildCharacterSet(characters, ghost = loadGhost()) {
  const used = new Set()
  return characters.map((ch) => {
    const built = buildCharacter(ch.name, ghost)
    let slug = built.slug
    for (let i = 2; used.has(slug); i++) slug = `${built.slug}-${i}`.slice(0, 40)
    used.add(slug)
    const c = { ...built, slug, description: ch.description, svg: built.svg.replace(`<title>${built.slug}</title>`, `<title>${slug}</title>`) }
    return validateCharacter(c, ghost)
  })
}
