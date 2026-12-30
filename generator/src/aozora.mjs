// Aozora Bunko: fixed work allow-list, card parsing, license gate, text fetch and clean-up.
import { inflateRawSync } from 'node:zlib'
import { assertWorkId } from './keys.mjs'

export const AOZORA_HOST = 'www.aozora.gr.jp'
export const MAX_TEXT_BYTES = 2 * 1024 * 1024
export const MAX_CARD_BYTES = 512 * 1024
const LIFE_PLUS_YEARS = 70

/**
 * Works are pinned by ID (R1.5). Only works listed here are ever fetched or sent to a model.
 * Add a work only after reading its card (author, death year, copyright) and recording it in the PR.
 * titleEn is the English program title, chosen by a person, not a model.
 */
export const ALLOWED_WORKS = Object.freeze({
  // Niimi Nankichi, Gon the Fox (ごん狐). Author died 1943.
  '628': Object.freeze({ authorId: '000121', zipName: '628_ruby_649.zip', titleEn: 'Gon the Fox' }),
})

export const isPinnedWork = (workId) => typeof workId === 'string' && Object.hasOwn(ALLOWED_WORKS, workId)

export function cardUrlFor(workId) {
  assertWorkId(workId)
  if (!isPinnedWork(workId)) throw new Error(`Work ${workId} is not in the pinned allow-list`)
  return `https://${AOZORA_HOST}/cards/${ALLOWED_WORKS[workId].authorId}/card${workId}.html`
}

export class LicenseError extends Error {}

const decodeEntities = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ')
const textOf = (html) => decodeEntities(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim()

/** Value of the first `<td class="header">LABEL：</td><td>VALUE</td>` row, or null. Never matches other columns. */
function rowValue(html, labels) {
  for (const label of labels) {
    const m = new RegExp(`<td class="header">\\s*${label}[：:]?\\s*</td>\\s*<td[^>]*>([\\s\\S]*?)</td>`).exec(html)
    if (m) return textOf(m[1])
  }
  return null
}

/**
 * Parses a card page and applies the license gate (R1.2). Throws LicenseError when the work must be excluded.
 * Aozora cards list the copyright state in a row labelled 著作権フラグ or 著作権 when it is not plainly public domain.
 * A card with no such row is recorded as 'not-listed'; the death-year rule still applies.
 */
export function parseCard(html, { workId, currentYear = new Date().getUTCFullYear() } = {}) {
  const cardUrl = cardUrlFor(workId)
  const authorSection = html.slice(html.indexOf('作家データ'))
  const title = rowValue(html, ['作品名'])
  const author = rowValue(authorSection, ['作家名']) ?? rowValue(html, ['著者名'])
  const death = rowValue(authorSection, ['没年'])
  const deathYear = death && /^(\d{4})-\d{2}-\d{2}$/.exec(death)?.[1]
  if (!title || !author) throw new Error('Card page has no title or author')
  if (!deathYear) throw new LicenseError('Author death year is missing: work excluded')
  const authorDeathYear = Number(deathYear)
  const copyrightField = rowValue(html, ['著作権フラグ', '著作権']) ?? 'not-listed'
  if (copyrightField !== 'なし' && copyrightField !== 'not-listed') {
    throw new LicenseError(`Copyright field is "${copyrightField}", not なし: work excluded`)
  }
  // Japan: life plus 70 years. Protection runs to the end of that year, so the work is free from death year + 71.
  if (currentYear < authorDeathYear + LIFE_PLUS_YEARS + 1) {
    throw new LicenseError(`Author died in ${authorDeathYear}: not yet public domain in ${currentYear}`)
  }
  const zipHref = /href="\.\/files\/([A-Za-z0-9_]+\.zip)"/.exec(html)?.[1]
  return { workId, title, author, authorDeathYear, copyrightField, cardUrl, zipName: zipHref ?? null }
}

/** Minimal zip reader (central directory, deflate or stored). Returns the first .txt entry. */
export function readZipTxt(buf) {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  if (eocd < 0) throw new Error('Not a zip file')
  const count = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Corrupt zip directory')
    const method = buf.readUInt16LE(p + 10)
    const size = buf.readUInt32LE(p + 20)
    const rawSize = buf.readUInt32LE(p + 24)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const local = buf.readUInt32LE(p + 42)
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString('latin1')
    p += 46 + nameLen + extraLen + commentLen
    if (!name.toLowerCase().endsWith('.txt')) continue
    if (rawSize > MAX_TEXT_BYTES) throw new Error('Text too large')
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    const data = buf.subarray(start, start + size)
    if (method === 0) return Buffer.from(data)
    if (method === 8) return inflateRawSync(data, { maxOutputLength: MAX_TEXT_BYTES })
    throw new Error('Unsupported zip method')
  }
  throw new Error('No text file in zip')
}

export const decodeShiftJis = (bytes) => new TextDecoder('shift_jis', { fatal: true }).decode(bytes)

/**
 * Removes Aozora notation: header legend, footer (底本 onward), ruby 《》, the ｜ marker, ［＃…］ notes.
 * Gaiji notes with a Unicode code point (※［＃…U+XXXX…］) become that character. Returns paragraphs joined by "\n".
 */
export function stripAozora(raw) {
  let t = raw.replace(/\r\n?/g, '\n')
  const legend = /^-{20,}\n【テキスト中に現れる記号について】[\s\S]*?\n-{20,}\n/m.exec(t)
  if (legend) t = t.slice(0, legend.index) + t.slice(legend.index + legend[0].length)
  const foot = t.search(/^底本：/m)
  if (foot >= 0) t = t.slice(0, foot)
  t = t.replace(/※［＃[^］]*?U\+([0-9A-Fa-f]{4,6})[^］]*］/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  t = t.replace(/※［＃[^］]*］/g, '').replace(/［＃[^］]*］/g, '').replace(/《[^》]*》/g, '').replace(/｜/g, '')
  const lines = t.split('\n').map((l) => l.replace(/^[\s\u3000]+/, '').trimEnd())
  const paragraphs = lines.filter((l) => l.length > 0)
  // The first two lines are the title and the author in every Aozora text file.
  return paragraphs.slice(2).join('\n')
}

async function fetchBytes(fetchImpl, url, limit) {
  const u = new URL(url)
  if (u.protocol !== 'https:' || u.hostname !== AOZORA_HOST) throw new Error('Only https://www.aozora.gr.jp is allowed')
  const res = await fetchImpl(url, { redirect: 'error', headers: { 'user-agent': 'kiro-broadcast-studio-generator' } })
  if (!res.ok) throw new Error(`Aozora responded ${res.status}`)
  const bytes = Buffer.from(await res.arrayBuffer())
  if (bytes.length > limit) throw new Error('Aozora response too large')
  return bytes
}

/** Fetches one pinned work: card, license gate, text. The result is what later stages may send to a model. */
export async function fetchWork({ workId, fetchImpl = fetch, currentYear } = {}) {
  const cardUrl = cardUrlFor(workId)
  const card = parseCard(new TextDecoder('utf-8').decode(await fetchBytes(fetchImpl, cardUrl, MAX_CARD_BYTES)), { workId, currentYear })
  const zipName = ALLOWED_WORKS[workId].zipName
  if (card.zipName && card.zipName !== zipName) throw new Error('Card lists a different text file than the pinned one')
  const zip = await fetchBytes(fetchImpl, new URL(`files/${zipName}`, cardUrl).href, MAX_TEXT_BYTES)
  const rawText = decodeShiftJis(readZipTxt(zip))
  const text = stripAozora(rawText)
  if (text.length < 50) throw new Error('Work text is empty after clean-up')
  return { ...card, text, pinned: true }
}
